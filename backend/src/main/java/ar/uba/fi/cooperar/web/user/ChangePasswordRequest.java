package ar.uba.fi.cooperar.web.user;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The new password follows the same rules as the one chosen when signing up. */
public record ChangePasswordRequest(
        @NotNull @Size(max = 72) @Schema(format = "password")
        String currentPassword,

        @NotNull @Size(min = 8, max = 72) @Schema(format = "password")
        String newPassword) {}
