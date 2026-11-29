import { ActionIcon, Group, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import styles from './PhotoViewer.module.css';

interface Photo {
  id: string;
  url: string;
}

/**
 * A photo of the gallery at full size, over the page, with the arrows (on screen and on the keyboard) to go through the
 * rest without leaving it. The frame has a fixed size, so photos of different shapes do not resize the dialog.
 * `index` is the photo shown, or `null` while it is closed.
 */
export function PhotoViewer({
  photos,
  index,
  alt,
  onChange,
  onClose,
}: {
  photos: Photo[];
  index: number | null;
  alt: (index: number) => string;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const phone = useMediaQuery('(max-width: 48em)');
  const photo = index === null ? undefined : photos[index];
  const many = photos.length > 1;

  function go(step: number) {
    if (index === null) return;
    onChange((index + step + photos.length) % photos.length);
  }

  return (
    <Modal
      opened={photo !== undefined}
      onClose={onClose}
      centered
      size="min(1100px, 94vw)"
      fullScreen={phone}
      radius="lg"
      padding="md"
      title={
        index !== null && many ? (
          <Text size="sm" c="dimmed" role="status">
            Foto {index + 1} de {photos.length}
          </Text>
        ) : (
          ''
        )
      }
      closeButtonProps={{ 'aria-label': 'Cerrar' }}
      classNames={{ body: styles.body }}
      onKeyDown={(event) => {
        if (!many) return;
        if (event.key === 'ArrowLeft') go(-1);
        if (event.key === 'ArrowRight') go(1);
      }}
    >
      {photo && index !== null && (
        <Group gap="xs" wrap="nowrap" justify="center" className={styles.stage}>
          {many && (
            <ActionIcon
              variant="default"
              radius="xl"
              size="lg"
              aria-label="Foto anterior"
              onClick={() => {
                go(-1);
              }}
            >
              <IconChevronLeft size={20} />
            </ActionIcon>
          )}
          <div className={styles.frame}>
            <img src={photo.url} alt={alt(index)} className={styles.photo} />
          </div>
          {many && (
            <ActionIcon
              variant="default"
              radius="xl"
              size="lg"
              aria-label="Foto siguiente"
              onClick={() => {
                go(1);
              }}
            >
              <IconChevronRight size={20} />
            </ActionIcon>
          )}
        </Group>
      )}
    </Modal>
  );
}
