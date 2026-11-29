import { useEffect } from 'react';
import { recordOrganizationView, recordProductView } from '@/api/generated/views/views';
import { useAuth } from '@/features/auth/useAuth';

/** A public page whose views the organization sees in its panel. */
export type ViewedPage =
  | { kind: 'organization'; slug: string }
  | { kind: 'product'; id: string; organizationSlug: string };

const STORAGE_PREFIX = 'cooperar.viewed.';

function storageKey(page: ViewedPage): string {
  return (
    STORAGE_PREFIX +
    (page.kind === 'organization' ? `organization:${page.slug}` : `product:${page.id}`)
  );
}

/** Marks the page as seen in this browser session; false when it already was. Without storage, it always counts. */
function markSeen(key: string): boolean {
  try {
    if (sessionStorage.getItem(key) !== null) return false;
    sessionStorage.setItem(key, '1');
  } catch {
    // Storage blocked (private mode, disabled site data): counting more than once is better than not counting.
  }
  return true;
}

/**
 * Tells the server that the page was seen, once per browser session, so the organization sees its visits. It never
 * waits nor fails: a view that does not arrive is only one less in the count. The pages of the account's own
 * organizations are not counted (the server ignores them too), so it waits until the session is known.
 */
export function useRecordView(page: ViewedPage) {
  const { status, user } = useAuth();
  const slug = page.kind === 'organization' ? page.slug : page.organizationSlug;
  const own = user?.organizations.some((organization) => organization.slug === slug) ?? false;
  const key = storageKey(page);
  const productId = page.kind === 'product' ? page.id : null;

  useEffect(() => {
    if (status === 'loading' || own || !markSeen(key)) return;
    const sent = productId === null ? recordOrganizationView(slug) : recordProductView(productId);
    sent.catch(() => undefined);
  }, [status, own, key, slug, productId]);
}
