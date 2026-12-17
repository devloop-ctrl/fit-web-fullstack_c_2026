import { useEffect, useState } from 'react';
import { locationErrorMessage, toReading, FOLLOW_OPTIONS, NO_GEOLOCATION } from './location';

const NO_READING = { location: null, accuracy: null, error: '' };

const useLiveLocation = (isOn) => {
  const [reading, setReading] = useState(NO_READING);
  const canLocate = Boolean(navigator.geolocation);

  useEffect(() => {
    if (!isOn || !canLocate) return undefined;

    const watchId = navigator.geolocation.watchPosition(
      (position) => setReading({ ...toReading(position), error: '' }),
      (err) => setReading((old) => ({ ...old, error: locationErrorMessage(err) })),
      FOLLOW_OPTIONS
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      setReading(NO_READING);
    };
  }, [isOn, canLocate]);

  if (!isOn) return NO_READING;
  if (!canLocate) return { ...NO_READING, error: NO_GEOLOCATION };
  return reading;
};

export default useLiveLocation;
