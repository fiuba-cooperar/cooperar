package ar.uba.fi.cooperar.service.metrics;

import ar.uba.fi.cooperar.shared.ratelimit.SlidingWindowRateLimiter;
import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

/** Limits the views each address can record; see {@link ViewProperties}. */
@Component
@EnableConfigurationProperties(ViewProperties.class)
public class ViewRateLimiter extends SlidingWindowRateLimiter {

    public ViewRateLimiter(ViewProperties properties, Clock clock) {
        super(properties.maxPerWindow(), properties.window(), clock);
    }
}
