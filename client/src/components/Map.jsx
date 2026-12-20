import { useState } from 'react';

// Real location map and nearby gyms finder (no hard-coded or fallback coordinates)
const Map = () => {
  const [location, setLocation] = useState(null);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Retrieve real user coordinates using browser Geolocation inside a click handler
  const handleMyLocation = () => {
    setError('');
    setGyms([]);

    if (!navigator.geolocation) {
      setError('Location is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      () => {
        setLocation(null);
        setError('Location permission was denied or unavailable. Please allow location access.');
      }
    );
  };

  // Search for 2 nearby real gyms around the user's real location
  const handleShowGyms = async () => {
    setError('');
    setGyms([]);

    if (!location) {
      setError('Please click My Location first to get your real coordinates.');
      return;
    }

    setLoading(true);
    try {
      const searchUrl =
        `https://nominatim.openstreetmap.org/search?format=json&q=gym&limit=10&viewbox=${location.lng - 0.06},${location.lat + 0.06},${location.lng + 0.06},${location.lat - 0.06}&bounded=1`;
      const response = await fetch(searchUrl);

      if (!response.ok) {
        throw new Error('Unable to search for gyms.');
      }

      const data = await response.json();
      setGyms(data.slice(0, 2));

      if (data.length === 0) {
        setError('No gyms found nearby.');
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <section className="space-y-4">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Nearby Gyms</h2>
        <p className="text-xs text-slate-500">Click My Location to load your real position on the map.</p>
      </div>

      {/* Buttons */}
      <div className="flex flex-wrap gap-3">
        <button
          id="my-location-btn"
          type="button"
          onClick={handleMyLocation}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
        >
          My Location
        </button>

        <button
          id="show-gyms-btn"
          type="button"
          onClick={handleShowGyms}
          disabled={loading}
          className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn cursor-pointer disabled:text-slate-400"
        >
          {loading ? 'Searching...' : 'Show Gyms'}
        </button>
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Embedded Google Map using real coordinates only */}
      {location && (
        <iframe
          title="Location Map"
          width="100%"
          height="350"
          className="block rounded border border-slate-200"
          src={`https://maps.google.com/maps?q=${location.lat},${location.lng}&output=embed`}
        />
      )}

      {/* Gym Results */}
      {gyms.length > 0 && (
        <div className="space-y-2">
          {gyms.map((gym) => (
            <div key={gym.place_id} className="flat-box p-3 text-xs">
              <p className="font-bold text-slate-900">
                {gym.name || gym.display_name.split(',')[0]}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default Map;
