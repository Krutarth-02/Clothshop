import { api } from "../api/api";
import { handleSupportCacheUpdate } from "./support.dispacher";

export const supportApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMySupportTickets: builder.query({ query: () => "/support/tickets", keepUnusedDataFor: 0 }),
    // body is a FormData (category, subject, details, pageUrl, screenshots[])
    createSupportTicket: builder.mutation({
      query: (body) => ({ url: "/support/tickets", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleSupportCacheUpdate("create", arg, lifecycleApi),
    }),
  }),
});

export const { useGetMySupportTicketsQuery, useCreateSupportTicketMutation } = supportApi;
