import { api } from "../api/api";

export const orderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query({
      query: (params = {}) => ({ url: "/orders/my-orders", params }),
      providesTags: ["Orders"],
    }),
    getOrderById: builder.query({
      query: (orderId) => `/orders/${encodeURIComponent(orderId)}`,
      providesTags: (_result, _error, orderId) => [{ type: "Orders", id: orderId }],
    }),
    cancelMyOrder: builder.mutation({
      query: (orderId) => ({ url: `/orders/${encodeURIComponent(orderId)}/cancel`, method: "PATCH" }),
      invalidatesTags: (_result, _error, orderId) => ["Orders", "Products", "Notifications", { type: "Orders", id: orderId }],
    }),
    createCartOrder: builder.mutation({
      query: (body) => ({ url: "/orders", method: "POST", body }),
      invalidatesTags: ["Cart", "Orders", "Payments", "Products"],
    }),
  }),
});

export const { useGetMyOrdersQuery, useGetOrderByIdQuery, useCancelMyOrderMutation, useCreateCartOrderMutation } = orderApi;
