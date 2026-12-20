import { io } from "socket.io-client";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";

let socket = null;

// One shared, lazily created connection that authenticates with the session cookie.
export function getTrackingSocket() {
  if (!socket) {
    const origin = import.meta.env.DEV ? window.location.origin : new URL(apiBaseUrl, window.location.href).origin;
    socket = io(origin, { withCredentials: true, ...(import.meta.env.DEV ? { path: "/socket.io", transports: ["websocket"] } : {}) });
  }
  return socket;
}

export function closeTrackingSocket() {
  socket?.disconnect();
  socket = null;
}
