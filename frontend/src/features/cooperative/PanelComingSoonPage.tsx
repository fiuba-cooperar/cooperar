import { ComingSoonPage } from '@/features/home/ComingSoonPage';
import { useActiveOrganization } from './useActiveOrganization';

/** A section of the cooperative panel that does not exist yet, with the organization in the tab title. */
export function PanelComingSoonPage({ title }: { title: string }) {
  const organization = useActiveOrganization();
  return <ComingSoonPage title={title} homePath=".." context={organization.name} />;
}
