import { api } from "../api/api";

export const stripeApi = api.injectEndpoints({
  endpoints: (builder) => ({
    createStripeSession: builder.mutation({
      query: (body) => ({ url: "/payments/stripe/checkout-session", method: "POST", body }),
    }),
    verifyStripeSession: builder.query({
      query: (sessionId) => `/payments/stripe/session/${encodeURIComponent(sessionId)}`,
    }),
  }),
});

export const { useCreateStripeSessionMutation, useVerifyStripeSessionQuery } = stripeApi;
