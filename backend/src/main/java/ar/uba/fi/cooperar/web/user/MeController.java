package ar.uba.fi.cooperar.web.user;

import ar.uba.fi.cooperar.service.user.AuthService;
import ar.uba.fi.cooperar.service.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
@Tag(name = "auth")
public class MeController {

    private final CurrentUserService currentUserService;
    private final AuthService authService;

    public MeController(CurrentUserService currentUserService, AuthService authService) {
        this.currentUserService = currentUserService;
        this.authService = authService;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(operationId = "getCurrentUser", summary = "The signed-in account, its role and its organizations")
    public CurrentUserResponse getCurrentUser(@AuthenticationPrincipal Jwt jwt) {
        return CurrentUserResponse.from(currentUserService.get(UUID.fromString(jwt.getSubject())));
    }

    @PutMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(operationId = "updateCurrentUser", summary = "Change the name of the signed-in account")
    public CurrentUserResponse updateCurrentUser(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateAccountRequest request) {
        return CurrentUserResponse.from(
                currentUserService.rename(UUID.fromString(jwt.getSubject()), request.firstName(), request.lastName()));
    }

    @PostMapping(value = "/password", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            operationId = "changePassword",
            summary = "Change the password of the signed-in account",
            description = "Signs the account out everywhere else and returns a new token pair for this session. Answers"
                    + " 400 when the current password is wrong; wrong attempts count toward the login limit, past"
                    + " which the answer is 429 with `Retry-After`.")
    public TokenResponse changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest http) {
        return TokenResponse.from(authService.changePassword(
                UUID.fromString(jwt.getSubject()),
                request.currentPassword(),
                request.newPassword(),
                http.getRemoteAddr()));
    }
}
