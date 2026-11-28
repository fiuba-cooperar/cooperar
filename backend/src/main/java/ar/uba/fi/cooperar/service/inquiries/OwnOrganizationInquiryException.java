package ar.uba.fi.cooperar.service.inquiries;

/** An account that manages an organization tried to send it an inquiry, about one of its products or in general. */
public class OwnOrganizationInquiryException extends RuntimeException {

    public OwnOrganizationInquiryException() {
        super("An account cannot send an inquiry to an organization it manages");
    }
}
