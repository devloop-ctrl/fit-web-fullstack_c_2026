// ============================================================
// useLiveLocation: follow the device's real location while isOn is true
// Returns { location, accuracy, error }. location is null until the first reading.
// ============================================================
import { useEffect, useState } from 'react';
import { locationErrorMessage, toReading, FOLLOW_OPTIONS, NO_GEOLOCATION } from './location';

const NO_READING = { location: null, accuracy: null, error: '' };

const useLiveLocation = (isOn) => {
  const [reading, setReading] = useState(NO_READING);
  const canLocate = Boolean(navigator.geolocation);

  useEffect(() => {
    if (!isOn || !canLocate) return undefined;

    // watchPosition calls us again every time the device moves
    const watchId = navigator.geolocation.watchPosition(
      (position) => setReading({ ...toReading(position), error: '' }),
      // keep the last real reading (if any) and show the problem
      (err) => setReading((old) => ({ ...old, error: locationErrorMessage(err) })),
      FOLLOW_OPTIONS
    );

    // Stop following when switched off or when the component closes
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
