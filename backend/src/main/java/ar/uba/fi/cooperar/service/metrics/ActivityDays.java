package ar.uba.fi.cooperar.service.metrics;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * The days of the activity of an organization are the days in Argentina, where the sector is, so a view at 22:00 is
 * counted on that day and not on the next one, as it would be in UTC.
 */
final class ActivityDays {

    static final ZoneId ZONE = ZoneId.of("America/Argentina/Buenos_Aires");

    private ActivityDays() {}

    static LocalDate today(Clock clock) {
        return LocalDate.now(clock.withZone(ZONE));
    }

    static Instant startOf(LocalDate day) {
        return day.atStartOfDay(ZONE).toInstant();
    }
}
