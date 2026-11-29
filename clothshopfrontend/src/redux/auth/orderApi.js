import { api } from "../api/api";
import { handleOrderCacheUpdate } from "./order.dispacher";

export const orderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query({
      query: (params = {}) => ({ url: "/orders/my-orders", params }),
    }),
    getOrderById: builder.query({
      query: (orderId) => `/orders/${encodeURIComponent(orderId)}`,
    }),
    cancelMyOrder: builder.mutation({
      query: (orderId) => ({ url: `/orders/${encodeURIComponent(orderId)}/cancel`, method: "PATCH" }),
      onQueryStarted: (arg, lifecycleApi) => handleOrderCacheUpdate("cancel", arg, lifecycleApi),
    }),
    createCartOrder: builder.mutation({
      query: (body) => ({ url: "/orders", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleOrderCacheUpdate("create", arg, lifecycleApi),
    }),
  }),
});

export const { useGetMyOrdersQuery, useGetOrderByIdQuery, useCancelMyOrderMutation, useCreateCartOrderMutation } = orderApi;
