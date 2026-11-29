import {
  Alert,
  Anchor,
  Avatar,
  Badge,
  Button,
  CopyButton,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { IconCheck, IconLink } from '@tabler/icons-react';
import { Fragment, useState } from 'react';
import { useParams } from 'react-router';
import type { OrganizationProfileResponse } from '@/api/generated/model';
import { LoadingState } from '@/components/loading/LoadingState';
import { InquiryForm } from '@/features/catalog/components/InquiryForm';
import {
  PublicProducts,
  PublicProductsSkeleton,
} from '@/features/catalog/components/PublicProducts';
import { useManagesOrganization } from '@/features/catalog/useManagesOrganization';
import { useRecordView } from '@/features/metrics/api/useRecordView';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { mainAddress, otherAddresses } from './addresses';
import { PhotoViewer } from '@/components/PhotoViewer';
import { ProfileLocations } from './components/ProfileLocations';
import { initials } from './initials';
import { formatOpeningHours } from './openingHours';
import { useOrganizationProfile } from './api/useOrganizationProfile';
import {
  ACTIVITY_TYPE_LABELS,
  otherAddressTitle,
  ORGANIZATION_TYPE_LABELS,
  PROVINCE_LABELS,
  RESPONSE_TIME_LABELS,
  SECTOR_LABELS,
} from './labels';
import styles from './OrganizationProfilePage.module.css';

export function OrganizationProfilePage() {
  const { slug = '' } = useParams();
  const { data: profile, isPending, isError } = useOrganizationProfile(slug);

  if (isPending) return <ProfileSkeleton />;
  if (isError) {
    return (
      <Alert color="red" title="No pudimos cargar la ficha">
        Probá de nuevo en unos minutos.
      </Alert>
    );
  }
  if (!profile) return <NotFoundPage />;
  return <Profile profile={profile} />;
}

/**
 * The shape of the profile while it loads: the cover, the logo with the name and the buttons, and the two columns with
 * the about card and the products on the left and the contact data and the map on the right.
 */
function ProfileSkeleton() {
  return (
    <LoadingState label="Cargando la ficha">
      <Stack gap="lg">
        <Paper withBorder radius="lg" className={styles.summary}>
          <Skeleton radius={0} className={styles.cover} />
          <Group justify="space-between" gap="md" p="lg">
            <Group gap="md" wrap="nowrap" miw={0}>
              <Skeleton circle height={80} />
              <Stack gap="xs">
                <Skeleton height={34} width={260} maw="100%" />
                <Group gap="sm">
                  <Skeleton height={22} width={90} radius="xl" />
                  <Skeleton height={22} width={80} radius="xl" />
                  <Skeleton height={16} width={140} />
                </Group>
              </Stack>
            </Group>
            <Group gap="sm">
              <Skeleton height={36} width={110} />
              <Skeleton height={36} width={150} />
            </Group>
          </Group>
        </Paper>
        <Grid gap="lg">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Stack gap="lg">
              <Paper withBorder radius="lg" p="lg">
                <Stack gap={10}>
                  <Skeleton height={26} width={200} mb={4} />
                  <Skeleton height={14} />
                  <Skeleton height={14} />
                  <Skeleton height={14} width="65%" />
                </Stack>
              </Paper>
              <Stack gap="xs">
                <Skeleton height={34} width={240} />
                <PublicProductsSkeleton columns={null} />
              </Stack>
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Stack gap="lg">
              <Paper withBorder radius="lg" p="lg">
                <Stack gap={10}>
                  <Skeleton height={22} width={170} mb={6} />
                  {[0, 1, 2, 3].map((row) => (
                    <Stack key={row} gap={6} mb={6}>
                      <Skeleton height={12} width="40%" />
                      <Skeleton height={16} width="85%" />
                    </Stack>
                  ))}
                </Stack>
              </Paper>
              <Paper withBorder radius="lg" p="lg">
                <Skeleton height={22} width={110} mb="sm" />
                <Skeleton height={220} radius="md" />
              </Paper>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </LoadingState>
  );
}

function phoneHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

function Profile({ profile }: { profile: OrganizationProfileResponse }) {
  useRecordView({ kind: 'organization', slug: profile.slug });
  const main = mainAddress(profile.addresses);
  const others = otherAddresses(profile.addresses);
  const place = main ? `${main.locality}, ${PROVINCE_LABELS[main.province]}` : '';
  const address = main
    ? [main.street, main.locality, main.district].filter(Boolean).join(', ')
    : '';
  const isOwn = useManagesOrganization(profile.slug);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const photoAlt = (index: number) => `Foto ${String(index + 1)} de ${profile.name}`;
  // Empty or private values leave no entry: a label with nothing under it says nothing.
  const hasFacts =
    Boolean(profile.legalName) ||
    profile.startYear != null ||
    profile.workerCount != null ||
    profile.activityTypes.length > 0;

  return (
    <Stack gap="lg">
      <title>{`${profile.name} · CooperAR`}</title>
      <InquiryForm
        organization={{ slug: profile.slug, name: profile.name }}
        opened={inquiryOpen && !isOwn}
        onClose={() => {
          setInquiryOpen(false);
        }}
      />
      <Paper withBorder radius="lg" className={styles.summary}>
        {/* Without a cover there is no empty strip: the card starts with the logo and the name. */}
        {profile.photos.coverUrl && (
          // Decorative: it shows the place, and the name right below says whose it is.
          <img src={profile.photos.coverUrl} alt="" className={styles.cover} />
        )}
        <Group justify="space-between" gap="md" p="lg">
          <Group gap="md" wrap="nowrap" miw={0}>
            {/* Without a logo, the initials of the name, as in the catalog. */}
            <Avatar
              src={profile.photos.logoUrl ?? null}
              alt={profile.photos.logoUrl ? `Logo de ${profile.name}` : ''}
              size={80}
              radius="50%"
              color="brand"
              aria-hidden={profile.photos.logoUrl ? undefined : true}
            >
              {initials(profile.name)}
            </Avatar>
            <Stack gap="xs" miw={0}>
              <Title order={1}>{profile.name}</Title>
              <Group gap="sm">
                <Badge variant="light">{ORGANIZATION_TYPE_LABELS[profile.type]}</Badge>
                {profile.sectors.map((sector) => (
                  <Badge key={sector} variant="light" color="gray">
                    {SECTOR_LABELS[sector]}
                  </Badge>
                ))}
                <Text c="dimmed">{place}</Text>
              </Group>
            </Stack>
          </Group>
          <Group gap="sm">
            <Tooltip label="Esta es una de tus entidades" disabled={!isOwn} withArrow>
              <Button
                type="button"
                // Kept focusable and not `disabled`, so the tooltip also shows with the keyboard.
                {...(isOwn && { 'data-disabled': true, 'aria-disabled': true })}
                onClick={() => {
                  if (!isOwn) setInquiryOpen(true);
                }}
              >
                Contactar
              </Button>
            </Tooltip>
            <CopyButton value={window.location.href}>
              {({ copied, copy }) => (
                <Button
                  type="button"
                  variant="outline"
                  leftSection={copied ? <IconCheck size={18} /> : <IconLink size={18} />}
                  onClick={copy}
                >
                  {copied ? 'Enlace copiado' : 'Copiar enlace'}
                </Button>
              )}
            </CopyButton>
          </Group>
        </Group>
      </Paper>

      <Grid gap="lg">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="lg">
            {(Boolean(profile.description) || hasFacts) && (
              <Paper component="section" withBorder radius="lg" p="lg" aria-labelledby="about">
                <Title order={2} size="h3" id="about" mb="xs">
                  Sobre la entidad
                </Title>
                {profile.description && (
                  <Text className={styles.description}>{profile.description}</Text>
                )}
                {hasFacts && (
                  <dl className={styles.facts}>
                    {profile.legalName && (
                      <div>
                        <dt>Razón social</dt>
                        <dd>{profile.legalName}</dd>
                      </div>
                    )}
                    {profile.startYear != null && (
                      <div>
                        <dt>Año de inicio</dt>
                        <dd>{profile.startYear}</dd>
                      </div>
                    )}
                    {profile.workerCount != null && (
                      <div>
                        <dt>Trabajadores</dt>
                        <dd>{profile.workerCount}</dd>
                      </div>
                    )}
                    {profile.activityTypes.length > 0 && (
                      <div>
                        <dt>Qué ofrecen</dt>
                        <dd>
                          <Group gap={6}>
                            {profile.activityTypes.map((type) => (
                              <Badge key={type} variant="light">
                                {ACTIVITY_TYPE_LABELS[type]}
                              </Badge>
                            ))}
                          </Group>
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
              </Paper>
            )}
            {profile.photos.gallery.length > 0 && (
              <section aria-labelledby="photos">
                <Title order={2} size="h3" id="photos" mb="xs">
                  Fotos
                </Title>
                <SimpleGrid
                  component="ul"
                  cols={{ base: 2, sm: 3 }}
                  spacing="sm"
                  className={styles.gallery}
                >
                  {profile.photos.gallery.map((photo, index) => (
                    <li key={photo.id}>
                      <UnstyledButton
                        className={styles.galleryButton}
                        aria-label={`Ver ${photoAlt(index)}`}
                        onClick={() => {
                          setOpenPhoto(index);
                        }}
                      >
                        <img
                          src={photo.url}
                          alt={photoAlt(index)}
                          loading="lazy"
                          className={styles.galleryPhoto}
                        />
                      </UnstyledButton>
                    </li>
                  ))}
                </SimpleGrid>
                <PhotoViewer
                  photos={profile.photos.gallery}
                  index={openPhoto}
                  alt={photoAlt}
                  onChange={setOpenPhoto}
                  onClose={() => {
                    setOpenPhoto(null);
                  }}
                />
              </section>
            )}
            <section aria-labelledby="products">
              <PublicProducts slug={profile.slug} />
            </section>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Stack gap="lg">
            <Paper component="section" withBorder radius="lg" p="lg" aria-labelledby="contact">
              <Title order={2} size="h4" id="contact" mb="sm">
                Datos de contacto
              </Title>
              <dl className={styles.contact}>
                {main && (
                  <>
                    <dt>{main.name ?? 'Dirección'}</dt>
                    <dd>{address}</dd>
                  </>
                )}
                {main?.additionalReferences && (
                  <>
                    <dt>Cómo llegar</dt>
                    <dd>{main.additionalReferences}</dd>
                  </>
                )}
                {others.map((other, index) => (
                  // The API sends no id for them, and their order only changes when the organization saves.
                  <Fragment key={index}>
                    <dt>{otherAddressTitle(other.name, other.type, other.district)}</dt>
                    <dd>
                      {[
                        other.street,
                        other.locality,
                        other.district,
                        PROVINCE_LABELS[other.province],
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      {other.additionalReferences && (
                        <Text size="sm" c="dimmed" component="span" display="block">
                          {other.additionalReferences}
                        </Text>
                      )}
                    </dd>
                  </Fragment>
                ))}
                {profile.phone && (
                  <>
                    <dt>Teléfono</dt>
                    <dd>
                      <Anchor href={phoneHref(profile.phone)}>{profile.phone}</Anchor>
                    </dd>
                  </>
                )}
                {profile.whatsapp && (
                  <>
                    <dt>WhatsApp</dt>
                    <dd>
                      <Anchor href={phoneHref(profile.whatsapp)}>{profile.whatsapp}</Anchor>
                    </dd>
                  </>
                )}
                {profile.email && (
                  <>
                    <dt>Email</dt>
                    <dd>
                      <Anchor href={`mailto:${profile.email}`}>{profile.email}</Anchor>
                    </dd>
                  </>
                )}
                {profile.website && (
                  <>
                    <dt>Sitio web</dt>
                    <dd>
                      <Anchor href={profile.website} target="_blank" rel="noopener noreferrer">
                        {profile.website.replace(/^https?:\/\//, '')}
                      </Anchor>
                    </dd>
                  </>
                )}
                {profile.socialMedia && (
                  <>
                    <dt>Redes sociales</dt>
                    <dd>{profile.socialMedia}</dd>
                  </>
                )}
                {profile.openingHours.length > 0 && (
                  <>
                    <dt>Horarios de atención</dt>
                    <dd>
                      {formatOpeningHours(profile.openingHours).map(({ days, hours }) => (
                        <div key={days}>
                          {days}: {hours}
                        </div>
                      ))}
                    </dd>
                  </>
                )}
                {profile.responseTime && (
                  <>
                    <dt>Tiempo estimado de respuesta</dt>
                    <dd>{RESPONSE_TIME_LABELS[profile.responseTime]}</dd>
                  </>
                )}
              </dl>
            </Paper>
            <ProfileLocations profile={profile} />
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
