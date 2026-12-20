import { useState } from 'react';

// Real location map and nearby gyms finder (no hard-coded or fallback coordinates)
const Map = () => {
  const [location, setLocation] = useState(null);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <section>
      <div className="section">
        <h2 className="page-title">Nearby Gyms</h2>
        <p className="muted-text mb-md">Click My Location to load your real position on the map.</p>

        <div className="row mb-md">
          <button id="my-location-btn" type="button" onClick={handleMyLocation} className="btn btn-primary">
            My Location
          </button>
          <button id="show-gyms-btn" type="button" onClick={handleShowGyms} disabled={loading} className="btn">
            {loading ? 'Searching...' : 'Show Gyms'}
          </button>
        </div>

        {error && <p className="error-msg">{error}</p>}

        {location && (
          <iframe
            title="Location Map"
            className="map-frame"
            src={`https://maps.google.com/maps?q=${location.lat},${location.lng}&output=embed`}
          />
        )}
      </div>

      {gyms.length > 0 && (
        <div className="section">
          <h3 className="section-title">Nearest Gyms</h3>
          {gyms.map((gym) => (
            <div key={gym.place_id} className="card-soft mb-sm">
              <b>{gym.name || gym.display_name.split(',')[0]}</b>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default Map;
