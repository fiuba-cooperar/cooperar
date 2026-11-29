-- How many times the public profile of an organization (product_id null) or the page of one of its products was seen
-- each day. Only daily counters: nothing about the visitor is stored (privacy rule 5), not even the time of each view.
CREATE TABLE page_views
(
    organization_id uuid    NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    product_id      uuid REFERENCES products (id) ON DELETE CASCADE,
    day             date    NOT NULL,
    count           integer NOT NULL CHECK (count > 0),
    -- One row per page and day, also for the profile, whose product_id is null: each view adds 1 to it.
    CONSTRAINT page_views_page_day_key UNIQUE NULLS NOT DISTINCT (organization_id, product_id, day)
);

CREATE INDEX page_views_organization_day_idx ON page_views (organization_id, day);
