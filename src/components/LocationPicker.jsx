import {
  MapContainer,
  TileLayer,
  CircleMarker,
  useMapEvents,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";

const TANTA_CENTER = [30.7865, 31.0004];

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}
function MapCenterUpdater({ position, zoom }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, zoom);
  }, [map, position, zoom]);

  return null;
}
function LocationPicker({ latitude, longitude, onChange }) {
  const hasLocation =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const position = hasLocation ? [latitude, longitude] : TANTA_CENTER;

  return (
    <div className="location-picker">
      <p className="location-picker-hint">
        Click on the map to select the exact location. You can zoom in and move
        the map to find the correct place.
      </p>

      <MapContainer
        center={position}
        zoom={hasLocation ? 16 : 13}
        scrollWheelZoom
        style={{
          height: "360px",
          width: "100%",
          borderRadius: "12px",
          zIndex: 0,
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapCenterUpdater position={position} zoom={hasLocation ? 16 : 13} />
        <MapClickHandler onSelect={onChange} />

        {hasLocation && (
          <CircleMarker
            center={position}
            radius={9}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: "#285943",
              fillOpacity: 1,
            }}
          />
        )}
      </MapContainer>

      {hasLocation ? (
        <p className="location-picker-coordinates">
          Selected coordinates: {latitude.toFixed(6)}, {longitude.toFixed(6)}
        </p>
      ) : (
        <p className="location-picker-warning">
          No location selected yet. Click on the map to choose one.
        </p>
      )}
    </div>
  );
}

export default LocationPicker;
