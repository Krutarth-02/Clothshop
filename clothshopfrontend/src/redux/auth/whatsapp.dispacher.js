import { api } from "../api/api";

// After a test message is sent (or fails), reload the status counters and the message log so the page shows it at once.
export async function handleWhatsAppCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  const refresh = () => {
    dispatch(api.endpoints.getWhatsAppStatus.initiate(undefined, { subscribe: false, forceRefetch: true }));
    dispatch(api.endpoints.getWhatsAppMessages.initiate(undefined, { subscribe: false, forceRefetch: true }));
  };
  try {
    await queryFulfilled;
    if (operation === "test") refresh();
  } catch {
    if (operation === "test") refresh(); // a failed attempt is logged too
  }
}
