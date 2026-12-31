import { api } from "../api/api";
import { handleWhatsAppCacheUpdate } from "./whatsapp.dispacher";

export const whatsappApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWhatsAppStatus: builder.query({ query: () => "/whatsapp/status", keepUnusedDataFor: 0 }),
    getWhatsAppMessages: builder.query({ query: () => "/whatsapp/messages", keepUnusedDataFor: 0 }),
    sendWhatsAppTest: builder.mutation({
      query: (body) => ({ url: "/whatsapp/test", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleWhatsAppCacheUpdate("test", arg, lifecycleApi),
    }),
  }),
});

export const { useGetWhatsAppStatusQuery, useGetWhatsAppMessagesQuery, useSendWhatsAppTestMutation } = whatsappApi;
