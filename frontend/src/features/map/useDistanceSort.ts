import { useEffect } from 'react';
import { useVisitorLocation } from './useVisitorLocation';

/**
 * The visitor's location for a listing sorted by distance. It is asked for as soon as that order is chosen (also when
 * it comes in the address), and the listing waits for the answer: with the location it sorts by distance, and without
 * it, by relevance.
 */
export function useDistanceSort(wanted: boolean) {
  const { location, locate } = useVisitorLocation();
  const { status } = location;

  useEffect(() => {
    if (wanted && status === 'unknown') locate();
  }, [wanted, status, locate]);

  return {
    location,
    locate,
    waiting: wanted && (status === 'unknown' || status === 'locating'),
    origin: wanted && location.status === 'located' ? location.point : null,
  };
}
