import { api } from "../api/api";

export const aiApi = api.injectEndpoints({
  endpoints: (builder) => ({
    chatWithAssistant: builder.mutation({
      query: (body) => ({ url: "/ai/shopping-assistant", method: "POST", body }),
    }),
    chatWithAdminAssistant: builder.mutation({
      query: ({ workspaceId, ...body }) => ({
        url: `/ai/admin-assistant/${encodeURIComponent(workspaceId)}`,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useChatWithAssistantMutation, useChatWithAdminAssistantMutation } = aiApi;
