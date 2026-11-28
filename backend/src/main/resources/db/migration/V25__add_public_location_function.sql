-- The point of an address that anyone may see: the exact one if its street is public, otherwise rounded to about a
-- kilometer. It is the same rule as OrganizationAddress.publicPoint, so sorting the public searches by distance tells
-- no more than the public map.
CREATE FUNCTION public_location(location geometry, street_visibility text) RETURNS geometry
    LANGUAGE sql
    IMMUTABLE
    PARALLEL SAFE
    RETURN CASE
               WHEN location IS NULL OR street_visibility = 'PUBLIC' THEN location
               -- floor(x + 0.5) rounds halves up, as Java's Math.round does, also for negative coordinates.
               ELSE ST_SetSRID(ST_MakePoint(floor(ST_X(location) * 100 + 0.5) / 100,
                                            floor(ST_Y(location) * 100 + 0.5) / 100), 4326)
           END;
