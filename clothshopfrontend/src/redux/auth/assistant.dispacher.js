import { api } from "../api/api";

// After settings are saved or reset, put the server's answer straight into the cache so the assistant
// (name, wake phrase, voice) changes everywhere at once without another request.
export async function handleAssistantSettingsUpdate(workspaceId, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    dispatch(api.util.updateQueryData("getAssistantSettings", workspaceId, () => response));
  } catch { /* the page shows the error; the cache stays as it was */ }
}
