package ar.uba.fi.cooperar.web.metrics;

import ar.uba.fi.cooperar.service.metrics.OrganizationActivityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "cooperative-activity")
public class CooperativeActivityController {

    private final OrganizationActivityService activityService;

    public CooperativeActivityController(OrganizationActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping(
            value = "/api/cooperative/organizations/{organizationId}/activity",
            produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
            operationId = "getOrganizationActivity",
            summary = "The views of the profile and the products of an organization, the inquiries it received and its"
                    + " most seen products in the last days",
            description = "404 if the organization does not exist or the account does not manage it.")
    public OrganizationActivityResponse get(
            @PathVariable UUID organizationId,
            @Parameter(description = "How many days, today included; 7 by default")
                    @RequestParam(defaultValue = "7")
                    @Min(1)
                    @Max(30)
                    int days,
            @AuthenticationPrincipal Jwt jwt) {
        return OrganizationActivityResponse.from(
                activityService.get(organizationId, UUID.fromString(jwt.getSubject()), days));
    }
}
