import { Anchor, Badge, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';
import { PageTitle } from '@/components/PageTitle';

/**
 * Placeholder for a section that does not exist yet; `homePath` is where "Volver al inicio" goes and `context` is what
 * the section belongs to in the tab title, such as the organization of the panel.
 */
export function ComingSoonPage({
  title,
  homePath = '/',
  context,
}: {
  title: string;
  homePath?: string;
  context?: string;
}) {
  return (
    <Stack gap="sm" align="flex-start">
      <PageTitle title={title} context={context} />
      <Badge variant="light" size="lg">
        Próximamente
      </Badge>
      <Title order={1}>{title}</Title>
      <Text>
        Estamos armando esta sección y muy pronto vas a poder usarla.{' '}
        <Anchor component={Link} to={homePath}>
          Volver al inicio
        </Anchor>
      </Text>
    </Stack>
  );
}
