import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fallback location used only when geolocation is unavailable or permission is denied
const UTAS_MUSCAT = { lat: 23.58024, lng: 58.424993 };

// Calculates straight-line distance (km) between two coordinates to find the 2 nearest gyms
const distanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Dedicated client-side OpenStreetMap page for finding the 2 nearest real gyms
const Map = () => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [currentLocation, setCurrentLocation] = useState(null);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Initialize OpenStreetMap once on mount
  useEffect(() => {
    if (!mapContainerRef.current) return undefined;

    const map = L.map(mapContainerRef.current).setView([UTAS_MUSCAT.lat, UTAS_MUSCAT.lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: 'OpenStreetMap'
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update map markers whenever currentLocation or gyms change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (currentLocation) {
      L.circleMarker([currentLocation.lat, currentLocation.lng], {
        radius: 8,
        color: '#0f172a',
        fillColor: '#2563eb',
        fillOpacity: 0.9
      })
        .bindPopup('Your Location')
        .addTo(group);

      map.setView([currentLocation.lat, currentLocation.lng], 14);
    }

    gyms.forEach((gym) => {
      L.circleMarker([gym.lat, gym.lng], {
        radius: 8,
        color: '#0f172a',
        fillColor: '#ef4444',
        fillOpacity: 0.9
      })
        .bindPopup(gym.name)
        .addTo(group);
    });
  }, [currentLocation, gyms]);

  // Fetch real nearby gyms from Overpass API (OpenStreetMap) and keep only the 2 nearest
  const fetchNearestGyms = async (lat, lng) => {
    setLoading(true);
    setError('');
    try {
      const query = `[out:json][timeout:15];(node["leisure"="fitness_centre"](around:5000,${lat},${lng});way["leisure"="fitness_centre"](around:5000,${lat},${lng});node["amenity"="gym"](around:5000,${lat},${lng});way["amenity"="gym"](around:5000,${lat},${lng}););out center;`;
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`
      });
      if (!res.ok) throw new Error('Could not load nearby gyms from OpenStreetMap.');

      const data = await res.json();
      const nearestTwo = (data.elements || [])
        .map((el) => {
          const gymLat = el.lat ?? el.center?.lat;
          const gymLng = el.lon ?? el.center?.lon;
          const name = el.tags?.name?.trim();
          if (!name || typeof gymLat !== 'number' || typeof gymLng !== 'number') return null;
          return {
            id: `${el.type}-${el.id}`,
            name,
            lat: gymLat,
            lng: gymLng,
            distance: distanceKm(lat, lng, gymLat, gymLng)
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2);

      setGyms(nearestTwo);
      if (nearestTwo.length === 0) {
        setError('No named gyms were found within 5 km on OpenStreetMap.');
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch nearby gyms.');
      setGyms([]);
    } finally {
      setLoading(false);
    }
  };

  // Fallback to University of Technology and Applied Sciences - Muscat if geolocation is denied/unavailable
  const loadFallbackLocation = (reason) => {
    setNotice(`${reason} Centered on University of Technology and Applied Sciences - Muscat.`);
    setCurrentLocation(UTAS_MUSCAT);
    fetchNearestGyms(UTAS_MUSCAT.lat, UTAS_MUSCAT.lng);
  };

  // Button 1: Get real geolocation via browser API, pin it, and fetch the 2 nearest gyms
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

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Nearby Gyms Map</h2>
        <p className="text-xs text-slate-500">Find the 2 nearest gyms using OpenStreetMap.</p>
      </div>

      {notice && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">{notice}</div>
      )}
      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{error}</div>
      )}

      {/* Map + 2 action buttons beside the map */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        <div className="md:col-span-3 flat-box p-3">
          <div
            ref={mapContainerRef}
            style={{ height: '360px' }}
            className="relative z-0 w-full rounded border border-slate-200"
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
