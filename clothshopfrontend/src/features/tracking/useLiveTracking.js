import { useEffect, useState } from "react";
import { getTrackingSocket } from "./trackingSocket";

// Joins the delivery's room and returns the latest pushed rider location.
export function useLiveTracking(deliveryId, enabled = true) {
  const [location, setLocation] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!deliveryId || !enabled) return undefined;
    const socket = getTrackingSocket();
    const subscribe = () => socket.emit("delivery:subscribe", { deliveryId }, (response) => setConnected(Boolean(response?.success)));
    const onDisconnect = () => setConnected(false);
    const onLocation = (data) => { if (data?.deliveryId === deliveryId) setLocation(data.location); };
    socket.on("connect", subscribe);
    socket.on("disconnect", onDisconnect);
    socket.on("delivery:location", onLocation);
    if (socket.connected) subscribe();
    return () => {
      socket.off("connect", subscribe);
      socket.off("disconnect", onDisconnect);
      socket.off("delivery:location", onLocation);
      socket.emit("delivery:unsubscribe", { deliveryId });
    };
  }, [deliveryId, enabled]);

  return { location, connected };
}
