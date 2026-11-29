package ar.uba.fi.cooperar.service.metrics;

import ar.uba.fi.cooperar.domain.metrics.ProductViews;
import java.time.LocalDate;
import java.util.List;

/**
 * What happened on the public pages of an organization from `from` to `to` (both included, days in Argentina): the
 * views of its profile and of its products, the inquiries it received and its most seen products.
 */
public record OrganizationActivity(
        LocalDate from,
        LocalDate to,
        long profileViews,
        long productViews,
        long inquiries,
        List<ProductViews> topProducts) {}
