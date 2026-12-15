// ============================================================
// MapEmbed: a Google Map with a pin on one place (no API key needed)
// The map only reloads when the rounded place changes (see mapUrl).
// ============================================================
import { mapUrl } from '../utils/location';

const MapEmbed = ({ location, height = 180, title = 'Map' }) => (
  <iframe
    title={title}
    src={mapUrl(location)}
    width="100%"
    height={height}
    loading="lazy"
    referrerPolicy="no-referrer-when-downgrade"
    className="block border border-slate-200 rounded"
  />
);

export default MapEmbed;
