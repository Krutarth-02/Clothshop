import { api } from "../api/api";

// After a ticket is raised, reload "My tickets" so the new one shows up straight away.
export async function handleSupportCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    await queryFulfilled;
    if (operation === "create") dispatch(api.endpoints.getMySupportTickets.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* the form shows the error; nothing to refresh */ }
}
