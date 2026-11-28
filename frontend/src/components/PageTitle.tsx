/**
 * The browser tab title of a page: «Ficha · La Litoraleña · CooperAR». `context` is what the page belongs to, such as
 * the organization of the panel. React moves the element into the document head.
 */
export function PageTitle({ title, context }: { title: string; context?: string | undefined }) {
  return <title>{[title, context, 'CooperAR'].filter(Boolean).join(' · ')}</title>;
}
