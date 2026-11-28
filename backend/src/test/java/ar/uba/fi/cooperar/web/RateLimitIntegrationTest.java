package ar.uba.fi.cooperar.web;

import static org.assertj.core.api.Assertions.assertThat;

import ar.uba.fi.cooperar.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** The limits of the sign-in, of the change of password and of the public searches, with low values so the tests can reach them. */
@IntegrationTest
@Transactional
@TestPropertySource(
        properties = {
            "cooperar.login.rate-limit.max-per-address=4",
            "cooperar.login.rate-limit.max-per-email=2",
            "cooperar.search.rate-limit.max-per-window=3"
        })
class RateLimitIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void blocksFailingTheSameEmailEvenFromDifferentAddresses() {
        assertThat(login("victim@coop.local", "10.2.0.1")).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(login("VICTIM@coop.local", "10.2.0.2")).hasStatus(HttpStatus.UNAUTHORIZED);

        MvcTestResult blocked = login("victim@coop.local", "10.2.0.3");

        assertThat(blocked).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(blocked.getResponse().getHeader(HttpHeaders.RETRY_AFTER)).isNotNull();
        assertThat(login("other@coop.local", "10.2.0.3")).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void doesNotCountTheSignInsThatSucceed() {
        for (int i = 0; i < 6; i++) {
            assertThat(login("admin@test.local", "test-admin-password", "10.5.0.1"))
                    .hasStatusOk();
        }
    }

    @Test
    void blocksAnAddressThatFailsWithManyEmailsButNotOtherAddresses() {
        for (int i = 0; i < 4; i++) {
            assertThat(login("many" + i + "@coop.local", "10.3.0.1")).hasStatus(HttpStatus.UNAUTHORIZED);
        }

        assertThat(login("many4@coop.local", "10.3.0.1")).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(login("many5@coop.local", "10.3.0.2")).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void blocksAnAddressThatSearchesTooOftenButNotTheDetailOfAProduct() {
        for (int i = 0; i < 2; i++) {
            assertThat(get("/api/products", "10.4.0.1")).hasStatusOk();
        }
        assertThat(get("/api/organizations", "10.4.0.1")).hasStatusOk();

        MvcTestResult blocked = get("/api/products", "10.4.0.1");

        assertThat(blocked).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(blocked.getResponse().getHeader(HttpHeaders.RETRY_AFTER)).isNotNull();
        assertThat(get("/api/organizations", "10.4.0.1")).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(get("/api/products/" + UUID.randomUUID(), "10.4.0.1")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(get("/api/products", "10.4.0.2")).hasStatusOk();
    }

    @Test
    void countsTheWrongCurrentPasswordsTowardTheLoginLimit() {
        String email = "changer-" + UUID.randomUUID() + "@coop.local";
        assertThat(mvc.post()
                        .uri("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName": "Ana", "lastName": "Pérez", "email": "%s", "password": "secret-password"}
                                """.formatted(email)))
                .hasStatus(HttpStatus.CREATED);
        MvcTestResult signedIn = login(email, "secret-password", "10.6.0.1");
        String accessToken = JsonPath.read(
                new String(signedIn.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8), "$.accessToken");

        assertThat(changePassword(accessToken, "wrong-password", "10.6.0.1")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(changePassword(accessToken, "wrong-password", "10.6.0.2")).hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult blocked = changePassword(accessToken, "secret-password", "10.6.0.3");
        assertThat(blocked).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(blocked.getResponse().getHeader(HttpHeaders.RETRY_AFTER)).isNotNull();
        assertThat(login(email, "secret-password", "10.6.0.3")).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
    }

    private MvcTestResult changePassword(String accessToken, String currentPassword, String remoteAddress) {
        return mvc.post()
                .uri("/api/me/password")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .with(request -> {
                    request.setRemoteAddr(remoteAddress);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"currentPassword": "%s", "newPassword": "new-password"}
                        """.formatted(currentPassword))
                .exchange();
    }

    private MvcTestResult login(String email, String remoteAddress) {
        return login(email, "wrong-password", remoteAddress);
    }

    private MvcTestResult login(String email, String password, String remoteAddress) {
        return mvc.post()
                .uri("/api/auth/login")
                .with(request -> {
                    request.setRemoteAddr(remoteAddress);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password))
                .exchange();
    }

    private MvcTestResult get(String uri, String remoteAddress) {
        return mvc.get()
                .uri(uri)
                .with(request -> {
                    request.setRemoteAddr(remoteAddress);
                    return request;
                })
                .exchange();
    }
}
