package ar.uba.fi.cooperar.service.metrics;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import ar.uba.fi.cooperar.domain.organizations.Organization;
import ar.uba.fi.cooperar.repository.metrics.PageViewRepository;
import ar.uba.fi.cooperar.repository.organizations.OrganizationRepository;
import ar.uba.fi.cooperar.service.catalog.ProductService;
import ar.uba.fi.cooperar.shared.ratelimit.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PageViewServiceTest {

    // 01:30 in UTC is still the day before in Argentina (UTC-3).
    private final Clock clock = Clock.fixed(Instant.parse("2026-11-28T01:30:00Z"), ZoneOffset.UTC);
    private final PageViewRepository views = mock(PageViewRepository.class);
    private final OrganizationRepository organizations = mock(OrganizationRepository.class);
    private final ProductService products = mock(ProductService.class);
    private final Organization organization = mock(Organization.class);
    private final UUID organizationId = UUID.randomUUID();
    private PageViewService service;

    @BeforeEach
    void setUp() {
        when(organization.getId()).thenReturn(organizationId);
        when(organizations.findBySlug("la-cacerola")).thenReturn(Optional.of(organization));
        service = new PageViewService(
                views,
                organizations,
                products,
                new ViewRateLimiter(new ViewProperties(2, Duration.ofHours(1)), clock),
                clock);
    }

    @Test
    void theViewIsCountedOnTheDayInArgentina() {
        service.recordOrganizationView("la-cacerola", "10.0.0.1", null);

        verify(views).increment(organizationId, null, LocalDate.parse("2026-11-27"));
    }

    @Test
    void pastTheLimitOfTheAddressNothingIsCountedOrLookedUp() {
        service.recordOrganizationView("la-cacerola", "10.0.0.1", null);
        service.recordOrganizationView("la-cacerola", "10.0.0.1", null);

        assertThatThrownBy(() -> service.recordProductView(UUID.randomUUID(), "10.0.0.1", null))
                .isInstanceOf(TooManyRequestsException.class);
        verifyNoInteractions(products);
        service.recordOrganizationView("la-cacerola", "10.0.0.2", null);
    }

    @Test
    void theViewOfAnAccountThatManagesTheOrganizationIsNotCounted() {
        UUID accountId = UUID.randomUUID();
        when(organizations.findManagedBy(organizationId, accountId)).thenReturn(Optional.of(organization));

        service.recordOrganizationView("la-cacerola", "10.0.0.1", accountId);

        verify(views, never()).increment(any(), any(), any());
    }
}
