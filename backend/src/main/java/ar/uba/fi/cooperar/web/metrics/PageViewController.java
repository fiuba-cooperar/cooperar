package ar.uba.fi.cooperar.web.metrics;

import ar.uba.fi.cooperar.service.metrics.PageViewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The public pages tell when they are seen, once per visit, instead of counting the reads of their data, which the
 * browser repeats (on focus, when prefetching) and bots make.
 */
@RestController
@RequestMapping(produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "views")
public class PageViewController {

    private static final String DESCRIPTION = "Only a daily count is stored, nothing about the visitor. The views of an"
            + " account that manages the organization are not counted. Each address can record a limited number per"
            + " hour; past it the answer is 429 with `Retry-After`.";

    private final PageViewService viewService;

    public PageViewController(PageViewService viewService) {
        this.viewService = viewService;
    }

    @PostMapping("/api/organizations/{slug}/views")
    @Operation(
            operationId = "recordOrganizationView",
            summary = "Count a view of the public profile of an organization",
            description = DESCRIPTION + " 404 if no organization has that slug.")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recordOrganizationView(
            @PathVariable String slug, HttpServletRequest http, @AuthenticationPrincipal Jwt jwt) {
        viewService.recordOrganizationView(slug, http.getRemoteAddr(), accountId(jwt));
    }

    @PostMapping("/api/products/{productId}/views")
    @Operation(
            operationId = "recordProductView",
            summary = "Count a view of the page of a published product",
            description = DESCRIPTION + " 404 if the product does not exist or is not published.")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recordProductView(
            @PathVariable UUID productId, HttpServletRequest http, @AuthenticationPrincipal Jwt jwt) {
        viewService.recordProductView(productId, http.getRemoteAddr(), accountId(jwt));
    }

    private static UUID accountId(Jwt jwt) {
        return jwt == null ? null : UUID.fromString(jwt.getSubject());
    }
}
