import { useEffect, useRef } from "react";
import { useUpdateDeliveryLocationMutation } from "../tracking/trackingApi";

const MIN_INTERVAL_MS = 5000;
const MIN_MOVE_DEGREES = 0.00005; // ~5 m

// Sends the rider's GPS position while a delivery is active (throttled; needs HTTPS outside localhost).
export function useDeliveryGPS(deliveryId, active) {
  const [updateLocation] = useUpdateDeliveryLocationMutation();
  const last = useRef({ time: 0, lat: null, lng: null });

  useEffect(() => {
    if (!deliveryId || !active || !navigator.geolocation) return undefined;
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const { latitude, longitude, accuracy, heading, speed } = coords;
        const now = Date.now(), prev = last.current;
        const moved = prev.lat == null || Math.abs(latitude - prev.lat) > MIN_MOVE_DEGREES || Math.abs(longitude - prev.lng) > MIN_MOVE_DEGREES;
        if (now - prev.time < MIN_INTERVAL_MS || !moved) return;
        last.current = { time: now, lat: latitude, lng: longitude };
        updateLocation({ deliveryId, latitude, longitude, accuracy, heading, speed }).unwrap().catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [deliveryId, active, updateLocation]);
}
