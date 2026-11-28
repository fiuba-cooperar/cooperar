package ar.uba.fi.cooperar.service.organizations;

/** Sorting by distance without saying where from. */
public class SearchOriginRequiredException extends RuntimeException {

    public SearchOriginRequiredException() {
        super("Sorting by distance requires lat and lng");
    }
}
