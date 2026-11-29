package ar.uba.fi.cooperar.domain.metrics;

import java.util.UUID;

/** How many times the page of a product was seen in a period; `photoUrl` is its cover, or null without photos. */
public record ProductViews(UUID productId, String name, String photoUrl, long views) {}
