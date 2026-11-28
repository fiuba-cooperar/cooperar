import { useEffect, useState, type ReactNode } from 'react';

/** Quick loads show no indicator at all: below this, a skeleton would only flash before the content. */
export const LOADING_DELAY_MS = 300;

/** Renders its children only once `delay` milliseconds have passed since it was mounted. */
export function Delayed({
  delay = LOADING_DELAY_MS,
  children,
}: {
  delay?: number;
  children: ReactNode;
}) {
  const [visible, setVisible] = useState(delay <= 0);

  useEffect(() => {
    if (delay <= 0) return;
    const timer = setTimeout(() => {
      setVisible(true);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [delay]);

  return visible ? children : null;
}
