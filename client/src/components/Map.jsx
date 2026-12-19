import { useState } from 'react';

// Fallback location used only when geolocation is unavailable or permission is denied
const UTAS_MUSCAT = { lat: 23.58024, lng: 58.424993 };

// Straight-line distance (km) to sort nearby gyms by proximity
const distanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Dedicated client-side Google Maps page for finding the 2 nearest real gyms
const Map = () => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [showGymsOnMap, setShowGymsOnMap] = useState(false);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Fetch the 2 nearest real gym names around (lat, lng)
  const fetchNearestGyms = async (lat, lng) => {
    setLoading(true);
    setError('');
    setShowGymsOnMap(true);

    try {
      // Search roughly 6 km around the user's coordinates
      const delta = 0.06;
      const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=gym&viewbox=${viewbox}&bounded=1&limit=10`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Could not load nearby gyms.');

      const data = await res.json();
      const nearestTwo = (Array.isArray(data) ? data : [])
        .map((item) => {
          const gymLat = Number(item.lat);
          const gymLng = Number(item.lon);
          const name = (item.name || item.display_name?.split(',')[0] || '').trim();
          if (!name || !Number.isFinite(gymLat) || !Number.isFinite(gymLng)) return null;
          return {
            id: String(item.place_id),
            name,
            distance: distanceKm(lat, lng, gymLat, gymLng)
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2);

      setGyms(nearestTwo);
    } catch (err) {
      setError(err.message || 'Could not load nearby gyms.');
      setGyms([]);
    } finally {
      setLoading(false);
    }
  };

  // Fallback to UTAS - Muscat only if geolocation is unsupported or denied
  const loadFallbackLocation = (reason) => {
    setNotice(`${reason} Centered on University of Technology and Applied Sciences - Muscat.`);
    setCurrentLocation(UTAS_MUSCAT);
    fetchNearestGyms(UTAS_MUSCAT.lat, UTAS_MUSCAT.lng);
  };

  // Button 1: Get real geolocation via browser API, show on Google Maps, and load 2 nearest gyms
  const handleLocateAndShowGyms = () => {
    setError('');
    setNotice('');

    if (!navigator.geolocation) {
      loadFallbackLocation('Geolocation is not supported by this browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setCurrentLocation(coords);
        fetchNearestGyms(coords.lat, coords.lng);
      },
      () => {
        loadFallbackLocation('Location permission was denied or unavailable.');
      }
    );
  };

  // Button 2: Show the 2 nearest gyms for the current active location
  const handleShowGyms = () => {
    if (currentLocation) {
      fetchNearestGyms(currentLocation.lat, currentLocation.lng);
      return;
    }
    handleLocateAndShowGyms();
  };

  const active = currentLocation || UTAS_MUSCAT;
  const mapSrc = showGymsOnMap
    ? `https://maps.google.com/maps?q=gym+near+${active.lat},${active.lng}&z=14&output=embed`
    : `https://maps.google.com/maps?q=${active.lat},${active.lng}&z=14&output=embed`;

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Nearby Gyms Map</h2>
        <p className="text-xs text-slate-500">Find the 2 nearest gyms using Google Maps.</p>
      </div>

      {notice && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">{notice}</div>
      )}
      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
      )}

      {/* Google Maps + 2 action buttons beside the map */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        <div className="md:col-span-3 flat-box p-3">
          <iframe
            title="Nearby Gyms Google Map"
            src={mapSrc}
            width="100%"
            height="360"
            className="block w-full rounded border border-slate-200"
            loading="lazy"
          />
        </div>

        <div className="flat-box p-4 space-y-3">
          <h3 className="font-bold text-xs text-slate-800">Map Actions</h3>

          <button
            id="locate-and-show-gyms"
            type="button"
            onClick={handleLocateAndShowGyms}
            disabled={loading}
            className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer disabled:bg-slate-400"
          >
            {loading ? 'Loading...' : 'Locate Me & Show Gyms'}
          </button>

          <button
            id="show-gyms"
            type="button"
            onClick={handleShowGyms}
            disabled={loading}
            className="w-full py-2 px-3 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn cursor-pointer disabled:text-slate-400"
          >
            Show Gyms
          </button>
        </div>
      </div>

      {/* Results directly below the map: 2 nearest gyms (gym name only) */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">
          Nearest Gyms ({gyms.length})
        </div>

        <div className="p-4 text-xs">
          {loading && <p className="text-slate-400">Searching nearby gyms...</p>}
          {!loading && gyms.length === 0 && (
            <p className="text-slate-400">Click "Locate Me & Show Gyms" or "Show Gyms" to view the 2 nearest gyms.</p>
          )}
          {!loading && gyms.length > 0 && (
            <ul className="space-y-2">
              {gyms.map((gym) => (
                <li key={gym.id} className="p-3 bg-slate-50 border border-slate-200 rounded font-semibold text-slate-900">
                  {gym.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default Map;
