package ar.uba.fi.cooperar.repository.metrics;

import ar.uba.fi.cooperar.domain.metrics.ProductViews;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * The daily view counters of the public pages: the profile of an organization (no product) and the page of each
 * product. Only counts are kept, never anything about the visitor (privacy rule 5).
 */
@Repository
public class PageViewRepository {

    private final JdbcClient jdbcClient;

    public PageViewRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    /** Adds one view of the page on `day`; `productId` is null for the profile of the organization. */
    public void increment(UUID organizationId, UUID productId, LocalDate day) {
        jdbcClient
                .sql("""
                        INSERT INTO page_views (organization_id, product_id, day, count)
                        VALUES (:organizationId, :productId, :day, 1)
                        ON CONFLICT (organization_id, product_id, day) DO UPDATE SET count = page_views.count + 1
                        """)
                .param("organizationId", organizationId)
                .param("productId", productId)
                .param("day", day)
                .update();
    }

    /** The views of the profile and of all the products of the organization from `from` to `to`, both included. */
    public ViewTotals totals(UUID organizationId, LocalDate from, LocalDate to) {
        return jdbcClient
                .sql("""
                        SELECT coalesce(sum(count) FILTER (WHERE product_id IS NULL), 0) AS profile_views,
                               coalesce(sum(count) FILTER (WHERE product_id IS NOT NULL), 0) AS product_views
                        FROM page_views
                        WHERE organization_id = :organizationId AND day BETWEEN :from AND :to
                        """)
                .param("organizationId", organizationId)
                .param("from", from)
                .param("to", to)
                .query((row, number) -> new ViewTotals(row.getLong("profile_views"), row.getLong("product_views")))
                .single();
    }

    /**
     * The `limit` most seen products of the organization from `from` to `to`, the most seen first, then by name, each
     * with its cover photo if it has one.
     */
    public List<ProductViews> topProducts(UUID organizationId, LocalDate from, LocalDate to, int limit) {
        return jdbcClient
                .sql("""
                        SELECT p.id, p.name, sum(v.count) AS views,
                            (SELECT ph.url FROM product_photos ph
                             WHERE ph.product_id = p.id
                             ORDER BY ph.position
                             LIMIT 1) AS photo_url
                        FROM page_views v
                            JOIN products p ON p.id = v.product_id
                        WHERE v.organization_id = :organizationId AND v.day BETWEEN :from AND :to
                        GROUP BY p.id, p.name
                        ORDER BY views DESC, lower(p.name), p.id
                        LIMIT :limit
                        """)
                .param("organizationId", organizationId)
                .param("from", from)
                .param("to", to)
                .param("limit", limit)
                .query((row, number) -> new ProductViews(
                        row.getObject("id", UUID.class),
                        row.getString("name"),
                        row.getString("photo_url"),
                        row.getLong("views")))
                .list();
    }

    public record ViewTotals(long profileViews, long productViews) {}
}
