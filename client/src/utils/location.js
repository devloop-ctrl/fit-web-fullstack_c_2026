// ============================================================
// location.js: the device's real location and Google Maps links
// No coordinates are written in the code: they always come from the device.
// (Browsers only share location on https:// pages or on localhost.)
// ============================================================

export const NO_GEOLOCATION = 'This browser cannot share its location';

// A browser location error as a sentence people understand
export const locationErrorMessage = (err) => {
  if (err.code === 1) return 'Location permission was denied. Allow it in your browser to use delivery';
  if (err.code === 3) return 'Finding your location took too long. Try again';
  return 'Your location is not available right now'; // code 2 and anything else
};

// One reading: { location: { lat, lng }, accuracy in metres }
export const toReading = (position) => ({
  location: { lat: position.coords.latitude, lng: position.coords.longitude },
  accuracy: Math.round(position.coords.accuracy)
});

// Settings: use GPS when the device has one; accept a reading up to 10 seconds old.
// One reading waits at most 15 seconds. Following never times out (it just waits for movement).
export const ONE_READING_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 };
export const FOLLOW_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000 };

// Ask the device once where it is -> Promise of a reading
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

// Round a coordinate to 4 decimals (about 11 m), so tiny GPS jumps do not reload the map
export const roundCoord = (value) => Number(value.toFixed(4));

// Google Map with a pin, for an <iframe> (keyless embed, like the lecturer's project)
export const mapUrl = ({ lat, lng }) =>
  `https://maps.google.com/maps?q=${roundCoord(lat)},${roundCoord(lng)}&z=15&output=embed`;

// Google Maps directions from one place to another (opens in a new tab)
export const directionsUrl = (from, to) =>
  `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}`;
