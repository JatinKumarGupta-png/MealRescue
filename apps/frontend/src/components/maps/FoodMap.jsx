import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';

// Clean inline SVG marker icons so Vite bundling never hits missing relative PNG paths
function createPinIcon(color = '#059669', label = '') {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
      <path d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.3 21.7 0 14 0z" fill="${color}"/>
      <circle cx="14" cy="14" r="6" fill="#ffffff"/>
      ${label ? `<text x="14" y="17" text-anchor="middle" font-size="9" font-weight="bold" fill="${color}">${label}</text>` : ''}
    </svg>
  `.trim();

  return L.divIcon({
    html: svg,
    className: 'mealrescue-map-pin',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34],
  });
}

const DEFAULT_CENTER = [23.226, 77.418]; // Bhopal center

export function FoodMap({ markers = [], center = null, height = '360px' }) {
  const validMarkers = markers.filter(
    (m) => typeof m.latitude === 'number' && typeof m.longitude === 'number'
  );
  const mapCenter =
    center ||
    (validMarkers[0] ? [validMarkers[0].latitude, validMarkers[0].longitude] : DEFAULT_CENTER);

  return (
    <div
      className="overflow-hidden rounded-xl border border-slate-200 shadow-sm"
      style={{ height }}
    >
      <MapContainer center={mapCenter} zoom={12} className="h-full w-full" scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validMarkers.map((m) => (
          <Marker
            key={m.id}
            position={[m.latitude, m.longitude]}
            icon={createPinIcon(m.color || '#059669', m.badge || '')}
          >
            <Popup>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-slate-900">{m.title}</p>
                {m.subtitle && <p className="text-slate-600">{m.subtitle}</p>}
                {m.meta && <p className="font-medium text-emerald-700">{m.meta}</p>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(
        Math.round(e.latlng.lat * 100000) / 100000,
        Math.round(e.latlng.lng * 100000) / 100000
      );
    },
  });
  return null;
}

export function LocationPickerMap({ latitude, longitude, onChange, height = '240px' }) {
  const lat = Number(latitude) || DEFAULT_CENTER[0];
  const lng = Number(longitude) || DEFAULT_CENTER[1];

  return (
    <div className="space-y-1">
      <div
        className="overflow-hidden rounded-lg border border-slate-300"
        style={{ height }}
      >
        <MapContainer center={[lat, lng]} zoom={13} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={onChange} />
          <Marker position={[lat, lng]} icon={createPinIcon('#0284c7')} />
        </MapContainer>
      </div>
      <p className="text-[11px] text-slate-500">
        Click anywhere on the map to drop pin ({lat.toFixed(4)}, {lng.toFixed(4)})
      </p>
    </div>
  );
}
