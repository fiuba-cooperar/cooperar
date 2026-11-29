package ar.uba.fi.cooperar.web.metrics;

import static org.assertj.core.api.Assertions.assertThat;

import ar.uba.fi.cooperar.IntegrationTest;
import ar.uba.fi.cooperar.domain.catalog.Product;
import ar.uba.fi.cooperar.domain.catalog.ProductCategory;
import ar.uba.fi.cooperar.domain.catalog.ProductDetails;
import ar.uba.fi.cooperar.domain.catalog.ProductType;
import ar.uba.fi.cooperar.domain.catalog.SaleMode;
import ar.uba.fi.cooperar.domain.organizations.ActivityType;
import ar.uba.fi.cooperar.domain.organizations.Address;
import ar.uba.fi.cooperar.domain.organizations.Organization;
import ar.uba.fi.cooperar.domain.organizations.OrganizationDetails;
import ar.uba.fi.cooperar.domain.organizations.OrganizationType;
import ar.uba.fi.cooperar.domain.organizations.Province;
import ar.uba.fi.cooperar.domain.organizations.Sector;
import ar.uba.fi.cooperar.domain.user.Role;
import ar.uba.fi.cooperar.domain.user.UserAccount;
import ar.uba.fi.cooperar.repository.catalog.ProductCategoryRepository;
import ar.uba.fi.cooperar.repository.catalog.ProductRepository;
import ar.uba.fi.cooperar.repository.organizations.OrganizationRepository;
import ar.uba.fi.cooperar.repository.user.UserAccountRepository;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

/** The views of the public pages, counted only as daily totals, and the activity that the organization reads. */
@IntegrationTest
@Transactional
class PageViewIntegrationTest {

    private static final ZoneId ARGENTINA = ZoneId.of("America/Argentina/Buenos_Aires");

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private ProductCategoryRepository categories;

    @Autowired
    private ProductRepository products;

    @Autowired
    private UserAccountRepository users;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private ProductCategory category;
    private Organization organization;
    private Organization other;
    private Product shirt;
    private LocalDate today;

    @BeforeEach
    void createOrganizationsWithProducts() {
        category = categories.save(new ProductCategory("Indumentaria de visitas", Instant.now()));
        organization = organization("coop@test.local", "la-cacerola", "La Cacerola", "30-71234567-1");
        other = organization("otra@test.local", "la-otra", "La Otra", "30-70000000-8");
        shirt = product(organization, "Remera de algodón", true);
        today = LocalDate.now(ARGENTINA);
    }

    @Test
    void eachViewOfTheProfileAddsOneToTheCounterOfTheDay() {
        assertThat(view("/api/organizations/la-cacerola/views", null)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(view("/api/organizations/la-cacerola/views", null)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(rows()).containsExactly(Map.of("organization_id", organization.getId(), "day", today, "count", 2));
    }

    @Test
    void theViewsOfAProductAreCountedApartFromTheProfile() {
        view("/api/organizations/la-cacerola/views", null);
        assertThat(view("/api/products/" + shirt.getId() + "/views", null)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(jdbc.sql("SELECT product_id, count FROM page_views ORDER BY product_id NULLS FIRST")
                        .query((row, number) -> row.getObject("product_id") + ":" + row.getInt("count"))
                        .list())
                .containsExactly("null:1", shirt.getId() + ":1");
    }

    @Test
    void nothingAboutTheVisitorIsStored() {
        mvc.post()
                .uri("/api/products/{id}/views", shirt.getId())
                .with(request -> {
                    request.setRemoteAddr("203.0.113.7");
                    return request;
                })
                .header(HttpHeaders.USER_AGENT, "Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0")
                .header(HttpHeaders.REFERER, "https://example.com/somewhere")
                .exchange();

        assertThat(jdbc.sql("""
                        SELECT column_name FROM information_schema.columns
                        WHERE table_name = 'page_views' ORDER BY ordinal_position
                        """).query(String.class).list())
                .containsExactly("organization_id", "product_id", "day", "count");
        assertThat(jdbc.sql("SELECT count(*) FROM page_views WHERE row(page_views)::text LIKE '%203.0.113%'"
                                + " OR row(page_views)::text LIKE '%Mozilla%' OR row(page_views)::text LIKE"
                                + " '%example.com%'")
                        .query(Long.class)
                        .single())
                .isZero();
    }

    @Test
    void anUnknownOrUnpublishedPageAnswersNotFoundAndCountsNothing() {
        Product hidden = product(organization, "Buzo", false);

        assertThat(view("/api/organizations/no-existe/views", null)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(view("/api/products/" + UUID.randomUUID() + "/views", null)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(view("/api/products/" + hidden.getId() + "/views", null)).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(rows()).isEmpty();
    }

    @Test
    void theViewsOfAnAccountThatManagesTheOrganizationAreNotCounted() {
        String own = accessToken("coop@test.local");
        String stranger = accessToken("otra@test.local");

        assertThat(view("/api/organizations/la-cacerola/views", own)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(view("/api/products/" + shirt.getId() + "/views", own)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(rows()).isEmpty();

        view("/api/organizations/la-cacerola/views", stranger);
        assertThat(rows())
                .singleElement()
                .satisfies(row -> assertThat(row.get("count")).isEqualTo(1));
    }

    @Test
    void theActivityAddsTheViewsAndTheInquiriesOfThePeriod() {
        Product apron = product(organization, "Delantal", true);
        count(null, today, 3);
        count(null, today.minusDays(6), 2);
        count(null, today.minusDays(7), 10);
        count(null, today.minusDays(29), 100);
        count(null, today.minusDays(30), 1000);
        count(shirt, today, 4);
        count(apron, today.minusDays(20), 5);
        countFor(other, null, today, 50);
        inquiry(organization, today.atStartOfDay(ARGENTINA).toInstant());
        inquiry(organization, today.minusDays(10).atStartOfDay(ARGENTINA).toInstant());
        inquiry(organization, today.minusDays(30).atStartOfDay(ARGENTINA).toInstant());
        inquiry(other, Instant.now());
        String token = accessToken("coop@test.local");

        assertThat(activity(token, "?days=7")).hasStatusOk().bodyJson().isLenientlyEqualTo("""
                        {"from": "%s", "to": "%s", "profileViews": 5, "productViews": 4, "inquiries": 1,
                         "topProducts": [{"id": "%s", "name": "Remera de algodón", "views": 4}]}
                        """.formatted(
                        today.minusDays(6), today, shirt.getId()));
        assertThat(activity(token, "?days=30")).hasStatusOk().bodyJson().isLenientlyEqualTo("""
                        {"from": "%s", "profileViews": 115, "productViews": 9, "inquiries": 2,
                         "topProducts": [{"name": "Delantal", "views": 5}, {"name": "Remera de algodón", "views": 4}]}
                        """.formatted(
                        today.minusDays(29)));
        assertThat(activity(token, ""))
                .bodyJson()
                .extractingPath("$.from")
                .isEqualTo(today.minusDays(6).toString());
    }

    @Test
    void theTopProductsAreTheFiveMostSeenThenByName() {
        for (String name : List.of("F", "E", "D", "C", "B", "A")) {
            count(product(organization, name, true), today, name.equals("F") ? 9 : 1);
        }

        assertThat(activity(accessToken("coop@test.local"), "?days=7"))
                .bodyJson()
                .extractingPath("$.topProducts[*].name")
                .isEqualTo(List.of("F", "A", "B", "C", "D"));
    }

    @Test
    void eachTopProductCarriesItsCoverPhoto() {
        Product apron = product(organization, "Delantal", true);
        photo(shirt, "https://img.test/back.jpg", 1);
        photo(shirt, "https://img.test/cover.jpg", 0);
        count(shirt, today, 2);
        count(apron, today, 1);

        assertThat(activity(accessToken("coop@test.local"), "?days=7"))
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"topProducts": [{"name": "Remera de algodón", "photoUrl": "https://img.test/cover.jpg"},
                                         {"name": "Delantal", "photoUrl": null}]}
                        """);
    }

    @Test
    void withoutActivityEverythingIsZero() {
        assertThat(activity(accessToken("coop@test.local"), "?days=30"))
                .bodyJson()
                .isLenientlyEqualTo("""
                        {"profileViews": 0, "productViews": 0, "inquiries": 0, "topProducts": []}
                        """);
    }

    @Test
    void onlyTheAccountsOfTheOrganizationReadItsActivity() {
        assertThat(activity(accessToken("otra@test.local"), "")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(activity(null, "")).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(mvc.get()
                        .uri("/api/cooperative/organizations/{id}/activity", organization.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token("admin@test.local", "test-admin-password"))
                        .exchange())
                .hasStatus(HttpStatus.FORBIDDEN);
    }

    @Test
    void thePeriodGoesFromOneToThirtyDays() {
        String token = accessToken("coop@test.local");

        assertThat(activity(token, "?days=0")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(activity(token, "?days=31")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult view(String uri, String token) {
        var request = mvc.post().uri(uri);
        if (token != null) {
            request = request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        return request.exchange();
    }

    private MvcTestResult activity(String token, String query) {
        var request = mvc.get().uri("/api/cooperative/organizations/" + organization.getId() + "/activity" + query);
        if (token != null) {
            request = request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        return request.exchange();
    }

    private List<Map<String, Object>> rows() {
        return jdbc.sql("SELECT organization_id, day, count FROM page_views WHERE product_id IS NULL")
                .query((row, number) -> Map.<String, Object>of(
                        "organization_id",
                        row.getObject("organization_id", UUID.class),
                        "day",
                        row.getObject("day", LocalDate.class),
                        "count",
                        row.getInt("count")))
                .list();
    }

    private void count(Product product, LocalDate day, int count) {
        countFor(organization, product, day, count);
    }

    private void countFor(Organization owner, Product product, LocalDate day, int count) {
        jdbc.sql("INSERT INTO page_views (organization_id, product_id, day, count) VALUES (?, ?, ?, ?)")
                .params(owner.getId(), product == null ? null : product.getId(), day, count)
                .update();
    }

    private void photo(Product product, String url, int position) {
        jdbc.sql("""
                        INSERT INTO product_photos (id, product_id, storage_ref, url, position, created_at)
                        VALUES (?, ?, ?, ?, ?, now())
                        """)
                .params(UUID.randomUUID(), product.getId(), "ref-" + position, url, position)
                .update();
    }

    private void inquiry(Organization recipient, Instant sentAt) {
        jdbc.sql("""
                        INSERT INTO inquiries (id, organization_id, product_name, sender_name, sender_email, message,
                                               status, created_at)
                        VALUES (?, ?, NULL, 'Ana', 'ana@example.com', 'Hola', 'NEW', ?)
                        """)
                .params(UUID.randomUUID(), recipient.getId(), java.sql.Timestamp.from(sentAt))
                .update();
    }

    private Organization organization(String email, String slug, String name, String cuit) {
        UserAccount account =
                users.save(new UserAccount(email, passwordEncoder.encode("secret-password"), Role.COOPERATIVE));
        Organization saved = organizations.save(new Organization(
                slug,
                new OrganizationDetails(
                        name,
                        name + " Ltda.",
                        OrganizationType.COOPERATIVE,
                        cuit,
                        Set.of(Sector.TEXTILE),
                        Set.of(ActivityType.PRODUCT),
                        new Address(Province.CITY_OF_BUENOS_AIRES, "Comuna 5", "Almagro", "Gascón 1234", null),
                        "Tesorera"),
                account,
                Instant.now()));
        account.getOrganizations().add(saved);
        users.saveAndFlush(account);
        return saved;
    }

    private Product product(Organization owner, String name, boolean published) {
        Product product = new Product(
                owner,
                new ProductDetails(name, ProductType.PRODUCT, category, Set.of(SaleMode.RETAIL), "Descripción", null),
                Instant.now());
        if (published) {
            product.publish(Instant.now());
        }
        return products.saveAndFlush(product);
    }

    private String accessToken(String email) {
        return token(email, "secret-password");
    }

    private String token(String email, String password) {
        try {
            return JsonPath.read(
                    mvc.post()
                            .uri("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}")
                            .exchange()
                            .getResponse()
                            .getContentAsString(),
                    "$.accessToken");
        } catch (java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
