import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Text } from "@mantine/core";
import "leaflet/dist/leaflet.css";

const riderIcon = L.divIcon({
  className: "",
  html: '<div style="background:#4f46e5;color:#fff;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)">🏍️</div>',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

function Follow({ position }) {
  const map = useMap();
  useEffect(() => { map.flyTo(position, Math.max(map.getZoom(), 15), { duration: 1 }); }, [map, position]);
  return null;
}

export default function LiveDeliveryMap({ location }) {
  if (location?.latitude == null || location?.longitude == null) return <Text c="dimmed" size="sm" ta="center" py="xl">Waiting for the rider's location…</Text>;
  const position = [location.latitude, location.longitude];
  return <MapContainer center={position} zoom={15} style={{ height: 380, width: "100%", borderRadius: 12, zIndex: 0 }} scrollWheelZoom={false}>
    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <Follow position={position} />
    <Marker position={position} icon={riderIcon}><Popup>Your delivery partner</Popup></Marker>
  </MapContainer>;
}
