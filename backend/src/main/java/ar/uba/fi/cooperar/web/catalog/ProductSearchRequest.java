package ar.uba.fi.cooperar.web.catalog;

import ar.uba.fi.cooperar.domain.catalog.ProductSearchCriteria;
import ar.uba.fi.cooperar.domain.catalog.ProductSearchSort;
import ar.uba.fi.cooperar.domain.catalog.ProductType;
import ar.uba.fi.cooperar.domain.catalog.SaleMode;
import ar.uba.fi.cooperar.domain.organizations.Province;
import ar.uba.fi.cooperar.domain.organizations.SearchOrigin;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.Set;
import java.util.UUID;

/** The query string of the public catalog. The sale mode, the type and the organization repeat their parameter to take more than one value. */
public record ProductSearchRequest(
        @Schema(
                description =
                        "Words to look for in the name, the category, the organization, where it is and the description")
        @Size(max = 200)
        String q,

        @Schema(description = "Only this category") UUID category,
        @Schema(description = "Any of these sale modes") Set<SaleMode> saleMode,

        @Schema(description = "Only organizations of this province")
        Province province,

        @Schema(description = "Only products of any of the organizations with these slugs")
        Set<@Size(max = 200) String> organization,

        @Schema(description = "Only products, or only services")
        Set<ProductType> type,

        @Schema(description = "RELEVANCE by default; DISTANCE needs lat and lng")
        ProductSearchSort sort,

        @Schema(description = "Latitude of the visitor, only to sort by distance; rounded to about a kilometer")
        @DecimalMin("-90")
        @DecimalMax("90")
        Double lat,

        @Schema(description = "Longitude of the visitor, only to sort by distance; rounded to about a kilometer")
        @DecimalMin("-180")
        @DecimalMax("180")
        Double lng,

        @Schema(description = "From 0; 0 by default") @Min(0)
        Integer page,

        @Schema(description = "20 by default") @Min(1) @Max(MAX_SIZE)
        Integer size) {

    static final int MAX_SIZE = 50;
    private static final int DEFAULT_SIZE = 20;

    ProductSearchCriteria criteria() {
        return new ProductSearchCriteria(q, category, saleMode, province, organization, type);
    }

    ProductSearchSort sortOrDefault() {
        return sort == null ? ProductSearchSort.RELEVANCE : sort;
    }

    SearchOrigin origin() {
        return SearchOrigin.of(lat, lng);
    }

    int pageOrDefault() {
        return page == null ? 0 : page;
    }

    int sizeOrDefault() {
        return size == null ? DEFAULT_SIZE : size;
    }
}
