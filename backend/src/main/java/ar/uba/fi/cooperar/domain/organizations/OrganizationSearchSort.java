package ar.uba.fi.cooperar.domain.organizations;

/** How the public directory orders what it finds. */
public enum OrganizationSearchSort {
    /** Best matches first, then by name. Without a query every match ranks the same, so it is by name. */
    RELEVANCE,
    /**
     * Nearest to the visitor first, by the closest of the public points of each organization's addresses; those with
     * no located address come last. It needs a {@link SearchOrigin}.
     */
    DISTANCE
}
