import { Alert, Button, Text } from '@mantine/core';
import type { VisitorLocation } from '../useVisitorLocation';

/**
 * Under the order of a listing sorted by distance: that the location is being asked for, or why the listing is not
 * sorted by distance. Once the visitor is located there is nothing to say.
 */
export function DistanceSortNote({
  location,
  onRetry,
}: {
  location: VisitorLocation;
  onRetry: () => void;
}) {
  switch (location.status) {
    case 'located':
      return null;
    case 'denied':
      return (
        <Alert color="yellow" role="status">
          No nos diste permiso para ver tu ubicación, así que no podemos ordenar los resultados por
          cercanía. Podés darlo desde la configuración del navegador.
        </Alert>
      );
    case 'unavailable':
      return (
        <Alert color="yellow" role="status">
          No pudimos saber dónde estás, así que no podemos ordenar los resultados por cercanía.{' '}
          <Button variant="subtle" size="compact-sm" onClick={onRetry}>
            Probar de nuevo
          </Button>
        </Alert>
      );
    default:
      return (
        <Text size="xs" c="dimmed" role="status">
          Buscando tu ubicación para ordenar por cercanía…
        </Text>
      );
  }
}
