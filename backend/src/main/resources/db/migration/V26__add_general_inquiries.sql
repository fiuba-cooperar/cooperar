-- A visitor can also ask an organization in general, from its profile, without a product: then the inquiry has neither
-- the product nor its name. One about a product keeps the name even after the product is deleted.
ALTER TABLE inquiries
    ALTER COLUMN product_name DROP NOT NULL;

ALTER TABLE inquiries
    ADD CONSTRAINT inquiries_product_name_check CHECK (product_id IS NULL OR product_name IS NOT NULL);

-- The notice of a general inquiry has no product to name, and every notice of an inquiry names the organization it is
-- for, since an account can manage several. The name is kept as it was, like the product's.
ALTER TABLE notifications
    ALTER COLUMN subject DROP NOT NULL;

ALTER TABLE notifications
    ADD COLUMN organization_name text;

-- The notices already sent take the organization's current name; those of a deleted organization stay without it.
UPDATE notifications n
SET organization_name = o.name
FROM organizations o
WHERE o.id = n.organization_id
  AND n.type = 'INQUIRY_RECEIVED';
