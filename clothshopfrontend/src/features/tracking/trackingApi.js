import { api } from "../../redux/api/api";

export const trackingApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getDeliveryTracking: builder.query({
      query: (deliveryId) => `/deliveries/${encodeURIComponent(deliveryId)}/tracking`,
    }),
    getDeliveryByOrder: builder.query({
      query: (orderId) => `/deliveries/by-order/${encodeURIComponent(orderId)}`,
    }),
    updateDeliveryLocation: builder.mutation({
      query: ({ deliveryId, ...location }) => ({ url: `/deliveries/${encodeURIComponent(deliveryId)}/location`, method: "POST", body: location }),
    }),
  }),
});

export const { useGetDeliveryTrackingQuery, useGetDeliveryByOrderQuery, useUpdateDeliveryLocationMutation } = trackingApi;
