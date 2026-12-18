import { mapUrl } from '../utils/location';

// Renders an embedded Google Map iframe pinned to the given coordinates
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

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR MapEmbed.jsx
  =============================================================================
  - client/src/components/Profile.jsx : Embeds this map component when showLocation is enabled.
  - client/src/utils/location.js      : Provides mapUrl(location) to build the Google Maps iframe URL.
*/
