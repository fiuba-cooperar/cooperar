package ar.uba.fi.cooperar.web.user;

import static org.assertj.core.api.Assertions.assertThat;

import ar.uba.fi.cooperar.IntegrationTest;
import ar.uba.fi.cooperar.RecordingEmailSender;
import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * Not transactional: the email about the new password goes out once the transaction commits, so these tests commit and
 * clean up after themselves. Each one signs in from its own address, so the login limit of one does not reach others.
 */
@IntegrationTest
class AccountSettingsIntegrationTest {

    private static final String PASSWORD = "secret-password";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private RecordingEmailSender emails;

    @Autowired
    private JdbcClient jdbc;

    private final String address = "10.125." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
    private String email;
    private String accessToken;
    private String refreshToken;

    @BeforeEach
    void signUpAndSignIn() {
        email = "ana-" + UUID.randomUUID() + "@settings.test";
        assertThat(post("/api/auth/register", null, """
                        {"firstName": "Ana", "lastName": "Pérez", "email": "%s", "password": "%s"}
                        """.formatted(email, PASSWORD)))
                .hasStatus(HttpStatus.CREATED);
        String tokens = body(login(PASSWORD));
        accessToken = JsonPath.read(tokens, "$.accessToken");
        refreshToken = JsonPath.read(tokens, "$.refreshToken");
    }

    @AfterEach
    void cleanUp() {
        jdbc.sql("DELETE FROM users WHERE email LIKE '%@settings.test'").update();
        emails.clear();
    }

    @Test
    void changesTheNameAndKeepsTheEmail() {
        assertThat(rename("""
                        {"firstName": "  Ana María ", "lastName": "Gómez"}
                        """)).hasStatusOk().bodyJson().isLenientlyEqualTo("""
                        {"firstName": "Ana María", "lastName": "Gómez", "email": "%s"}
                        """.formatted(email));
        assertThat(mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"firstName": "Ana María", "lastName": "Gómez"}
                        """);
    }

    @Test
    void rejectsABlankOrTooLongName() {
        assertThat(rename("""
                        {"firstName": " ", "lastName": "Gómez"}
                        """)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(rename("""
                        {"firstName": "Ana", "lastName": "%s"}
                        """.formatted("a".repeat(101)))).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void requiresASession() {
        assertThat(mvc.put()
                        .uri("/api/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName": "Ana", "lastName": "Gómez"}
                                """))
                .hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(post("/api/me/password", null, passwordBody(PASSWORD, "new-password")))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void changesThePasswordKeepsThisSessionAndClosesTheOthers() {
        MvcTestResult changed = changePassword(PASSWORD, "new-password");

        assertThat(changed).hasStatusOk();
        String newRefreshToken = JsonPath.read(body(changed), "$.refreshToken");
        assertThat(refresh(refreshToken)).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(refresh(newRefreshToken)).hasStatusOk();
        assertThat(login(PASSWORD)).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(login("new-password")).hasStatusOk();
        assertThat(emails.sentTo(email).getLast().subject()).isEqualTo("Cambió la contraseña de tu cuenta de CooperAR");
    }

    @Test
    void keepsThePasswordWhenTheCurrentOneIsWrong() {
        assertThat(changePassword("wrong-password", "new-password"))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"detail": "The current password is incorrect"}
                        """);
        assertThat(refresh(refreshToken)).hasStatusOk();
        assertThat(login(PASSWORD)).hasStatusOk();
    }

    @Test
    void rejectsAnInvalidNewPassword() {
        assertThat(changePassword(PASSWORD, "short")).hasStatus(HttpStatus.BAD_REQUEST);
        // 72 characters, but 73 bytes in UTF-8.
        assertThat(changePassword(PASSWORD, "ñ" + "a".repeat(71))).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(login(PASSWORD)).hasStatusOk();
    }

    private MvcTestResult rename(String content) {
        return mvc.put()
                .uri("/api/me")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(content)
                .exchange();
    }

    private MvcTestResult changePassword(String current, String next) {
        return post("/api/me/password", accessToken, passwordBody(current, next));
    }

    private static String passwordBody(String current, String next) {
        return """
                {"currentPassword": "%s", "newPassword": "%s"}
                """.formatted(current, next);
    }

    private MvcTestResult login(String password) {
        return post("/api/auth/login", null, """
                {"email": "%s", "password": "%s"}
                """.formatted(email, password));
    }

    private MvcTestResult refresh(String token) {
        return post("/api/auth/refresh", null, """
                {"refreshToken": "%s"}
                """.formatted(token));
    }

    private MvcTestResult post(String uri, String bearer, String content) {
        var request = mvc.post().uri(uri).with(mock -> {
            mock.setRemoteAddr(address);
            return mock;
        });
        if (bearer != null) {
            request = request.header(HttpHeaders.AUTHORIZATION, "Bearer " + bearer);
        }
        return request.contentType(MediaType.APPLICATION_JSON).content(content).exchange();
    }

    private static String body(MvcTestResult result) {
        return new String(result.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
    }
}
