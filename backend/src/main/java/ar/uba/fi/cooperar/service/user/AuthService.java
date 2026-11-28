package ar.uba.fi.cooperar.service.user;

import ar.uba.fi.cooperar.domain.user.RefreshToken;
import ar.uba.fi.cooperar.domain.user.UserAccount;
import ar.uba.fi.cooperar.repository.user.RefreshTokenRepository;
import ar.uba.fi.cooperar.repository.user.UserAccountRepository;
import ar.uba.fi.cooperar.shared.ratelimit.TooManyRequestsException;
import ar.uba.fi.cooperar.shared.security.SecurityConfig;
import ar.uba.fi.cooperar.shared.security.SessionProperties;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Login, refresh-token rotation, logout and the change of password from a signed-in session. Access tokens are JWTs; refresh tokens are opaque and stored hashed. */
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final SessionProperties sessionProperties;
    private final LoginRateLimiter loginRateLimiter;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    // Verified against when the email is unknown, so both failures cost the same time.
    private final String decoyHash;

    public AuthService(
            UserAccountRepository users,
            RefreshTokenRepository refreshTokens,
            PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder,
            SessionProperties sessionProperties,
            LoginRateLimiter loginRateLimiter,
            ApplicationEventPublisher events,
            Clock clock) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.sessionProperties = sessionProperties;
        this.loginRateLimiter = loginRateLimiter;
        this.events = events;
        this.clock = clock;
        this.decoyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    /**
     * @param sender the address the request came from, which only counts toward the limit and is never kept
     * @throws TooManyRequestsException if `sender` or `email` already failed too many times in the period
     */
    @Transactional
    public AuthTokens login(String email, String password, String sender) {
        loginRateLimiter.check(sender, email);
        UserAccount user = users.findByEmail(UserAccount.normalizeEmail(email)).orElse(null);
        String hash = user != null ? user.getPasswordHash() : decoyHash;
        boolean matches = passwordEncoder.matches(password, hash);
        if (user == null || !matches) {
            loginRateLimiter.recordFailure(sender, email);
            throw new InvalidCredentialsException();
        }
        log.info("User {} logged in", user.getId());
        return issueTokens(user);
    }

    /** Rotates the refresh token: the presented one is revoked and a new pair is issued. */
    @Transactional
    public AuthTokens refresh(String refreshToken) {
        Instant now = clock.instant();
        RefreshToken stored = refreshTokens
                .findByTokenHash(OpaqueTokens.hash(refreshToken))
                .filter(token -> token.isActive(now))
                .orElseThrow(InvalidRefreshTokenException::new);
        UserAccount user = users.findById(stored.getUserId()).orElseThrow(InvalidRefreshTokenException::new);
        stored.revoke(now);
        return issueTokens(user);
    }

    /** Revokes the refresh token. Unknown or already revoked tokens are ignored, so logout is idempotent. */
    @Transactional
    public void logout(String refreshToken) {
        refreshTokens
                .findByTokenHash(OpaqueTokens.hash(refreshToken))
                .ifPresent(token -> token.revoke(clock.instant()));
    }

    /**
     * Sets a new password after checking the current one, signs the account out everywhere else and returns a new
     * token pair, so the session that asked stays open. Wrong current passwords count toward the login limit, so a
     * stolen session cannot be used to guess it.
     *
     * @param sender the address the request came from, which only counts toward the limit and is never kept
     * @throws WrongCurrentPasswordException if `currentPassword` is not the account's password
     * @throws TooManyRequestsException if `sender` or the account's email already failed too many times in the period
     */
    @Transactional
    public AuthTokens changePassword(UUID userId, String currentPassword, String newPassword, String sender) {
        if (newPassword.getBytes(StandardCharsets.UTF_8).length > RegistrationService.MAX_PASSWORD_BYTES) {
            throw new PasswordTooLongException();
        }
        UserAccount user = users.findById(userId).orElseThrow(AccountNotFoundException::new);
        loginRateLimiter.check(sender, user.getEmail());
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            loginRateLimiter.recordFailure(sender, user.getEmail());
            throw new WrongCurrentPasswordException();
        }
        user.changePassword(passwordEncoder.encode(newPassword));
        refreshTokens.revokeAllByUserId(user.getId(), clock.instant());
        events.publishEvent(new PasswordChanged(user.getId(), user.getEmail(), user.getFirstName()));
        log.info("Account {} changed its password", user.getId());
        return issueTokens(user);
    }

    private AuthTokens issueTokens(UserAccount user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(sessionProperties.accessTokenTtl()))
                .claim(SecurityConfig.ROLES_CLAIM, List.of(user.getRole().name()))
                .build();
        String accessToken = jwtEncoder
                .encode(JwtEncoderParameters.from(
                        JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();

        String refreshToken = OpaqueTokens.generate();
        refreshTokens.save(new RefreshToken(
                user.getId(), OpaqueTokens.hash(refreshToken), now.plus(sessionProperties.refreshTokenTtl())));

        return new AuthTokens(accessToken, refreshToken, sessionProperties.accessTokenTtl());
    }
}
