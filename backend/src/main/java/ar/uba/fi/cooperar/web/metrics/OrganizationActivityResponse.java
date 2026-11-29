package ar.uba.fi.cooperar.web.metrics;

import ar.uba.fi.cooperar.domain.metrics.ProductViews;
import ar.uba.fi.cooperar.service.metrics.OrganizationActivity;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Only counts: nothing about who visited (privacy rule 5). */
public record OrganizationActivityResponse(
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "First day of the period, in Argentina")
        LocalDate from,

        @Schema(
                requiredMode = Schema.RequiredMode.REQUIRED,
                description = "Last day of the period (today), in Argentina")
        LocalDate to,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Views of the public profile")
        long profileViews,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Views of the pages of all its products")
        long productViews,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Inquiries received")
        long inquiries,

        @Schema(
                requiredMode = Schema.RequiredMode.REQUIRED,
                description = "The most seen products in the period, the most seen first; at most 5")
        List<MostViewedProduct> topProducts) {

    public record MostViewedProduct(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            UUID id,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            String name,

            @Schema(description = "Its cover photo; missing if it has none")
            String photoUrl,

            @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
            long views) {

        static MostViewedProduct from(ProductViews product) {
            return new MostViewedProduct(product.productId(), product.name(), product.photoUrl(), product.views());
        }
    }

    public static OrganizationActivityResponse from(OrganizationActivity activity) {
        return new OrganizationActivityResponse(
                activity.from(),
                activity.to(),
                activity.profileViews(),
                activity.productViews(),
                activity.inquiries(),
                activity.topProducts().stream().map(MostViewedProduct::from).toList());
    }
}
