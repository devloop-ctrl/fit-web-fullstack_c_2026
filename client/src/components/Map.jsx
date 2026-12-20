import { useState } from 'react';

// Real location map and nearby gyms finder (no hard-coded or fallback coordinates)
const Map = () => {
  const [location, setLocation] = useState(null);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '7px 14px', cursor: 'pointer', borderRadius: '3px' };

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
      (err) => {
        setLocation(null);
        if (err.code === 1) {
          setError('Location permission denied. Click the icon next to the URL bar, set Location to Allow, and refresh.');
        } else if (err.code === 2) {
          setError('Location unavailable. Make sure Windows Location Services and "Let desktop apps access your location" are turned ON.');
        } else if (err.code === 3) {
          setError('Location request timed out. Please try clicking My Location again.');
        } else {
          setError('Could not retrieve your location.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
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
        `https://nominatim.openstreetmap.org/search?format=json&q=gym&limit=10&viewbox=${location.lng - 0.25},${location.lat + 0.25},${location.lng + 0.25},${location.lat - 0.25}&bounded=1`;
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
      <div style={boxStyle}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>Nearby Gyms</h2>
        <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Click My Location to load your real position on the map.</p>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <button id="my-location-btn" type="button" onClick={handleMyLocation} style={btnStyle}>
            My Location
          </button>
          <button id="show-gyms-btn" type="button" onClick={handleShowGyms} disabled={loading} style={btnStyle}>
            {loading ? 'Searching...' : 'Show Gyms'}
          </button>
        </div>

        {error && <p style={{ color: 'red', fontSize: '13px', marginBottom: '10px' }}>{error}</p>}

        {location && (
          <iframe
            title="Location Map"
            width="100%"
            height="350"
            style={{ border: '1px solid #ccc', display: 'block' }}
            src={`https://maps.google.com/maps?q=${location.lat},${location.lng}&output=embed`}
          />
        )}
      </div>

      {gyms.length > 0 && (
        <div style={boxStyle}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '8px' }}>Nearest Gyms</h3>
          {gyms.map((gym) => (
            <div key={gym.place_id} style={{ border: '1px solid #ddd', padding: '10px', marginBottom: '6px' }}>
              <b>{gym.name || gym.display_name.split(',')[0]}</b>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default Map;
