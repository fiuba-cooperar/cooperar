import {
  Anchor,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconPackage } from '@tabler/icons-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { OrganizationActivityResponse, OrganizationSummary } from '@/api/generated/model';
import { LoadingState } from '@/components/loading/LoadingState';
import { ACTIVITY_PERIODS, type ActivityPeriod, useActivity } from '../api/useActivity';
import { cooperativePanel } from '../cooperativeSections';
import styles from './ActivitySummary.module.css';

function count(value: number): string {
  return value.toLocaleString('es-AR');
}

function visits(value: number): string {
  return value === 1 ? '1 visita' : `${count(value)} visitas`;
}

function ActivitySkeleton() {
  return (
    <LoadingState label="Cargando la actividad">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        {[0, 1, 2].map((card) => (
          <div key={card} className={styles.stat}>
            <Skeleton height={14} width="70%" mb={10} />
            <Skeleton height={30} width={60} />
          </div>
        ))}
      </SimpleGrid>
      <Skeleton height={16} width={180} mt="lg" mb="sm" />
      <Stack gap="xs">
        <Skeleton height={14} />
        <Skeleton height={14} width="80%" />
      </Stack>
    </LoadingState>
  );
}

function Stat({
  label,
  value,
  link,
}: {
  label: string;
  value: number;
  link?: { label: string; to: string };
}) {
  return (
    <div className={styles.stat}>
      <Text component="dt" size="sm" c="dimmed">
        {label}
      </Text>
      <Text component="dd" fz={28} fw={700} m={0}>
        {count(value)}
      </Text>
      {link && (
        <Text component="dd" size="sm" m={0}>
          <Anchor component={Link} to={link.to}>
            {link.label}
          </Anchor>
        </Text>
      )}
    </div>
  );
}

function Activity({
  activity,
  days,
  slug,
}: {
  activity: OrganizationActivityResponse;
  days: ActivityPeriod;
  slug: string;
}) {
  const panel = cooperativePanel(slug);
  const { profileViews, inquiries, productViews, topProducts } = activity;
  const topViews = topProducts[0]?.views ?? 1;
  if (profileViews + inquiries + productViews === 0) {
    return (
      <Text size="sm" c="dimmed">
        Todavía no hubo visitas ni consultas en los últimos {days} días. Cuando el público vea tu
        ficha o tus productos, vas a verlo acá.
      </Text>
    );
  }
  return (
    <>
      <SimpleGrid component="dl" cols={{ base: 1, sm: 3 }} spacing="md" m={0}>
        <Stat label="Visitas a tu ficha" value={profileViews} />
        <Stat
          label="Consultas recibidas"
          value={inquiries}
          link={{ label: 'Ver consultas', to: panel.inquiries }}
        />
        <Stat label="Visitas a tus productos" value={productViews} />
      </SimpleGrid>
      <section aria-labelledby="top-products" className={styles.top}>
        <Title order={3} id="top-products" fz={16} mb="xs" style={{ letterSpacing: 'normal' }}>
          Productos más vistos
        </Title>
        {topProducts.length === 0 ? (
          <Text size="sm" c="dimmed">
            Tus productos todavía no tuvieron visitas en este período.
          </Text>
        ) : (
          <ol className={styles.products}>
            {topProducts.map((product, index) => (
              <li key={product.id}>
                <Link to={panel.product(product.id)} className={styles.product}>
                  <span className={styles.rank} aria-hidden>
                    {index + 1}
                  </span>
                  <span className={styles.thumb} aria-hidden>
                    {product.photoUrl ? (
                      <img src={product.photoUrl} alt="" />
                    ) : (
                      <IconPackage size={18} stroke={1.6} />
                    )}
                  </span>
                  <span className={styles.body}>
                    <span className={styles.line}>
                      <Text component="span" fw={600} size="sm" truncate>
                        {product.name}
                      </Text>
                      <Text component="span" size="sm" c="dimmed" className={styles.views}>
                        {visits(product.views)}
                      </Text>
                    </span>
                    {/* Compared with the most seen, so the gap between them reads at a glance. */}
                    <span className={styles.track} aria-hidden>
                      <span
                        className={styles.bar}
                        style={{
                          width: `${String(Math.max(4, (product.views / topViews) * 100))}%`,
                        }}
                      />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

/** How many people saw the profile and the products of the organization, and asked it something, lately. */
export function ActivitySummary({ organization }: { organization: OrganizationSummary }) {
  const [days, setDays] = useState<ActivityPeriod>(7);
  const { data, isPending, isError } = useActivity(organization.id, days);

  return (
    <Paper component="section" withBorder radius="lg" px={28} py={24} aria-labelledby="activity">
      <Group justify="space-between" align="center" gap="xs" mb="md">
        <Title order={2} id="activity" fz={18} style={{ letterSpacing: 'normal' }}>
          Actividad
        </Title>
        <SegmentedControl
          aria-label="Período"
          size="xs"
          value={String(days)}
          onChange={(value) => {
            setDays(ACTIVITY_PERIODS.find((period) => String(period) === value) ?? 7);
          }}
          data={ACTIVITY_PERIODS.map((period) => ({
            value: String(period),
            label: `Últimos ${String(period)} días`,
          }))}
        />
      </Group>
      {isPending ? (
        <ActivitySkeleton />
      ) : isError ? (
        <Text size="sm" role="alert">
          No pudimos cargar la actividad. Probá de nuevo en unos minutos.
        </Text>
      ) : (
        <Activity activity={data} days={days} slug={organization.slug} />
      )}
    </Paper>
  );
}
