package ar.uba.fi.cooperar.service.metrics;

import ar.uba.fi.cooperar.domain.catalog.Product;
import ar.uba.fi.cooperar.domain.organizations.Organization;
import ar.uba.fi.cooperar.repository.metrics.PageViewRepository;
import ar.uba.fi.cooperar.repository.organizations.OrganizationRepository;
import ar.uba.fi.cooperar.service.catalog.ProductNotFoundException;
import ar.uba.fi.cooperar.service.catalog.ProductService;
import ar.uba.fi.cooperar.service.organizations.OrganizationNotFoundException;
import ar.uba.fi.cooperar.shared.ratelimit.TooManyRequestsException;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Counts the views of the public pages, one per day and page: nothing about the visitor is stored or logged (privacy
 * rule 5). `sender` (the visitor's address) is only used in memory to limit abuse. The views of an account that
 * manages the organization are not counted, so it does not inflate its own activity.
 */
@Service
public class PageViewService {

    private final PageViewRepository views;
    private final OrganizationRepository organizations;
    private final ProductService products;
    private final ViewRateLimiter rateLimiter;
    private final Clock clock;

    public PageViewService(
            PageViewRepository views,
            OrganizationRepository organizations,
            ProductService products,
            ViewRateLimiter rateLimiter,
            Clock clock) {
        this.views = views;
        this.organizations = organizations;
        this.products = products;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
    }

    /**
     * A view of the public profile of an organization.
     *
     * @throws OrganizationNotFoundException if no organization has that slug
     * @throws TooManyRequestsException if `sender` already recorded the maximum for the period
     */
    @Transactional
    public void recordOrganizationView(String slug, String sender, UUID accountId) {
        // First, so that probing slugs does not escape the limit either.
        rateLimiter.acquire(sender);
        Organization organization = organizations.findBySlug(slug).orElseThrow(OrganizationNotFoundException::new);
        record(organization.getId(), null, accountId);
    }

    /**
     * A view of the page of a published product.
     *
     * @throws ProductNotFoundException if the product does not exist or is not published
     * @throws TooManyRequestsException if `sender` already recorded the maximum for the period
     */
    @Transactional
    public void recordProductView(UUID productId, String sender, UUID accountId) {
        rateLimiter.acquire(sender);
        Product product = products.getPublic(productId);
        record(product.getOrganization().getId(), product.getId(), accountId);
    }

    private void record(UUID organizationId, UUID productId, UUID accountId) {
        if (accountId != null
                && organizations.findManagedBy(organizationId, accountId).isPresent()) {
            return;
        }
        views.increment(organizationId, productId, ActivityDays.today(clock));
    }
}
