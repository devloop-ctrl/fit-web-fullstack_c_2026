export const NO_GEOLOCATION = 'This browser cannot share its location';

export const locationErrorMessage = (err) => {
  if (err.code === 1) return 'Location permission was denied. Allow it in your browser to use location features.';
  if (err.code === 3) return 'Finding your location took too long. Try again.';
  return 'Your location is not available right now.';
};

export const toReading = (position) => ({
  location: { lat: position.coords.latitude, lng: position.coords.longitude },
  accuracy: Math.round(position.coords.accuracy)
});

export const ONE_READING_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 };
export const FOLLOW_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000 };

export const getCurrentLocation = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error(NO_GEOLOCATION));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toReading(position)),
      (err) => reject(new Error(locationErrorMessage(err))),
      ONE_READING_OPTIONS
    );
  });

export const roundCoord = (value) => Number(value.toFixed(4));

export const mapUrl = ({ lat, lng }) =>
  `https://maps.google.com/maps?q=${roundCoord(lat)},${roundCoord(lng)}&z=15&output=embed`;

export const directionsUrl = (from, to) =>
  `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}`;

export const detectCountry = async ({ lat, lng }) => {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
    if (!res.ok) return '';
    const data = await res.json();
    return data.address?.country || '';
  } catch {
    return '';
  }
};
