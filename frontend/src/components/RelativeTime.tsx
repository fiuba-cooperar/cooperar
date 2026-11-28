import { Text, type TextProps } from '@mantine/core';
import { shortWhen } from './shortWhen';

const fullDate = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'long',
  timeStyle: 'short',
  hourCycle: 'h23',
});

/**
 * When something happened, short as in the notifications bell («hace 5 min», «ayer, 19:49», «10 nov»), with the full
 * date on hover. Small and dimmed unless told otherwise.
 */
export function RelativeTime({ at, ...props }: { at: string } & TextProps) {
  const date = new Date(at);
  return (
    <Text
      component="time"
      dateTime={at}
      title={fullDate.format(date)}
      size="xs"
      c="dimmed"
      {...props}
    >
      {shortWhen(date)}
    </Text>
  );
}
