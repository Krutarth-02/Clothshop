import { api } from "../api/api";

const notifications = (draft) => Array.isArray(draft?.data) ? draft.data : Array.isArray(draft?.notifications) ? draft.notifications : null;

export function handleIncomingNotifications({ dispatch }) {
  dispatch(api.endpoints.getNotifications.initiate(undefined, { subscribe: false, forceRefetch: true }));
}

export async function handleNotificationCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const notificationId = typeof arg === "string" ? arg : arg?.notificationId;
    const updated = response?.data?.notification || response?.data;
    dispatch(api.util.updateQueryData("getNotifications", undefined, (draft) => {
      const rows = notifications(draft);
      if (!rows) return;
      if (operation === "readAll") rows.forEach((item) => { item.isRead = true; item.read = true; });
      else if (operation === "removeAll") rows.splice(0, rows.length);
      else if (operation === "remove") {
        const index = rows.findIndex((item) => String(item._id) === String(notificationId));
        if (index >= 0) rows.splice(index, 1);
      } else if (operation === "read") {
        const item = rows.find((entry) => String(entry._id) === String(notificationId));
        if (item) { item.isRead = true; item.read = true; }
      } else if (operation === "delivery" && updated?._id) {
        const index = rows.findIndex((entry) => String(entry._id) === String(updated._id));
        if (index >= 0) rows[index] = updated;
      }
    }));
  } catch { /* Keep notification cache unchanged on mutation failure. */ }
}
