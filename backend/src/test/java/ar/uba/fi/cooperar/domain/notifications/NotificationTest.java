package ar.uba.fi.cooperar.domain.notifications;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NotificationTest {

    private static final Instant CREATED = Instant.parse("2026-11-23T12:00:00Z");

    private final Notification notification = Notification.registrationReviewed(
            UUID.randomUUID(),
            NotificationType.REGISTRATION_CHANGES_REQUESTED,
            "La Litoraleña",
            "Check the CUIT",
            UUID.randomUUID(),
            null,
            CREATED);

    @Test
    void anInquiryNoticeNamesTheOrganizationAndTheProductIfAny() {
        UUID organization = UUID.randomUUID();
        UUID inquiry = UUID.randomUUID();

        Notification aboutProduct =
                Notification.inquiryReceived(UUID.randomUUID(), organization, "La Textil", inquiry, "Remera", CREATED);
        Notification general =
                Notification.inquiryReceived(UUID.randomUUID(), organization, "La Textil", inquiry, null, CREATED);

        assertThat(aboutProduct.getType()).isEqualTo(NotificationType.INQUIRY_RECEIVED);
        assertThat(aboutProduct.getSubject()).isEqualTo("Remera");
        assertThat(aboutProduct.getOrganizationName()).isEqualTo("La Textil");
        assertThat(aboutProduct.getOrganizationId()).isEqualTo(organization);
        assertThat(aboutProduct.getInquiryId()).isEqualTo(inquiry);
        assertThat(general.getSubject()).isNull();
        assertThat(general.getOrganizationName()).isEqualTo("La Textil");
    }

    @Test
    void startsUnread() {
        assertThat(notification.getReadAt()).isNull();
    }

    @Test
    void keepsTheFirstTimeItWasRead() {
        notification.markRead(CREATED.plusSeconds(60));
        notification.markRead(CREATED.plusSeconds(120));

        assertThat(notification.getReadAt()).isEqualTo(CREATED.plusSeconds(60));
    }
}
