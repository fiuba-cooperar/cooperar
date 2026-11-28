package ar.uba.fi.cooperar.domain.organizations;

/**
 * Where a visitor searches from, to put the nearest results first. The browser already sends it rounded to about a
 * kilometer, and it is rounded here again so a precise point never gets further. It only orders the results: it is
 * not stored, logged nor part of the search log (privacy rule 5).
 */
public record SearchOrigin(double latitude, double longitude) {

    public SearchOrigin {
        latitude = OrganizationAddress.roundToArea(latitude);
        longitude = OrganizationAddress.roundToArea(longitude);
    }

    /** The origin, or null when either coordinate is missing. */
    public static SearchOrigin of(Double latitude, Double longitude) {
        return latitude == null || longitude == null ? null : new SearchOrigin(latitude, longitude);
    }
}
