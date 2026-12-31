import { api } from "../api/api";

// After a chat message is answered (or a conversation deleted), reload that assistant's history list.
export async function handleAiHistoryUpdate(args, { dispatch, queryFulfilled }) {
  try {
    await queryFulfilled;
    dispatch(api.endpoints.getAiConversations.initiate(args, { subscribe: false, forceRefetch: true }));
  } catch { /* the chat shows its own error; history stays as it was */ }
}
