import { api } from "../api/api";
import { handleAiHistoryUpdate } from "./ai.dispacher";

export const aiApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // `conversationId` (from the previous reply) makes the message continue the same saved conversation.
    chatWithAssistant: builder.mutation({
      query: (body) => ({ url: "/ai/shopping-assistant", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAiHistoryUpdate({ assistant: "shopping" }, lifecycleApi),
    }),
    // How the store's admin assistant has been used in the last 30 days (graphs on the AI pages).
    getAssistantAnalytics: builder.query({
      query: (workspaceId) => `/ai/analytics/${encodeURIComponent(workspaceId)}`,
    }),
    // Drafts a product description for the Add product form. Nothing is saved until the admin saves the product.
    writeProductDescription: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/ai/product-description/${encodeURIComponent(workspaceId)}`, method: "POST", body }),
    }),
    chatWithAdminAssistant: builder.mutation({
      query: ({ workspaceId, ...body }) => ({
        url: `/ai/admin-assistant/${encodeURIComponent(workspaceId)}`,
        method: "POST",
        body,
      }),
      onQueryStarted: (arg, lifecycleApi) => handleAiHistoryUpdate({ assistant: "admin", workspaceId: arg.workspaceId }, lifecycleApi),
    }),
    // Saved conversations of the signed-in user: list, open one, delete one.
    getAiConversations: builder.query({
      query: ({ assistant, workspaceId } = {}) => ({ url: "/ai/conversations", params: { ...(assistant ? { assistant } : {}), ...(workspaceId ? { workspaceId } : {}) } }),
      keepUnusedDataFor: 0,
    }),
    getAiConversation: builder.query({ query: (conversationId) => `/ai/conversations/${encodeURIComponent(conversationId)}`, keepUnusedDataFor: 0 }),
    deleteAiConversation: builder.mutation({
      query: ({ conversationId }) => ({ url: `/ai/conversations/${encodeURIComponent(conversationId)}`, method: "DELETE" }),
      onQueryStarted: ({ assistant, workspaceId }, lifecycleApi) => handleAiHistoryUpdate({ assistant, workspaceId }, lifecycleApi),
    }),
  }),
});

export const { useWriteProductDescriptionMutation, useGetAssistantAnalyticsQuery, useChatWithAssistantMutation, useChatWithAdminAssistantMutation, useGetAiConversationsQuery, useLazyGetAiConversationQuery, useDeleteAiConversationMutation } = aiApi;
