package ar.uba.fi.cooperar.service.metrics;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Limit on the views each address can record: `maxPerWindow` in each `window`. It is high, because a visitor records
 * one for each profile and product they open; it only stops a script from inflating the counters.
 */
@ConfigurationProperties("cooperar.views.rate-limit")
public record ViewProperties(
        @DefaultValue("300") int maxPerWindow,
        @DefaultValue("1h") Duration window) {}
