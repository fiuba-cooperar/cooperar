package ar.uba.fi.cooperar.service.metrics;

import ar.uba.fi.cooperar.repository.inquiries.InquiryRepository;
import ar.uba.fi.cooperar.repository.metrics.PageViewRepository;
import ar.uba.fi.cooperar.repository.organizations.OrganizationRepository;
import ar.uba.fi.cooperar.service.organizations.OrganizationNotFoundException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The activity of an organization, only for the accounts that manage it; for any other, it does not exist. */
@Service
public class OrganizationActivityService {

    public static final int TOP_PRODUCTS = 5;

    private final PageViewRepository views;
    private final InquiryRepository inquiries;
    private final OrganizationRepository organizations;
    private final Clock clock;

    public OrganizationActivityService(
            PageViewRepository views, InquiryRepository inquiries, OrganizationRepository organizations, Clock clock) {
        this.views = views;
        this.inquiries = inquiries;
        this.organizations = organizations;
        this.clock = clock;
    }

    /**
     * The activity of the last `days` days, today included.
     *
     * @throws OrganizationNotFoundException if the organization does not exist or the account does not manage it
     */
    @Transactional(readOnly = true)
    public OrganizationActivity get(UUID organizationId, UUID accountId, int days) {
        organizations.findManagedBy(organizationId, accountId).orElseThrow(OrganizationNotFoundException::new);
        LocalDate to = ActivityDays.today(clock);
        LocalDate from = to.minusDays(days - 1L);
        PageViewRepository.ViewTotals totals = views.totals(organizationId, from, to);
        return new OrganizationActivity(
                from,
                to,
                totals.profileViews(),
                totals.productViews(),
                inquiries.countByOrganizationIdAndCreatedAtGreaterThanEqual(organizationId, ActivityDays.startOf(from)),
                views.topProducts(organizationId, from, to, TOP_PRODUCTS));
    }
}
