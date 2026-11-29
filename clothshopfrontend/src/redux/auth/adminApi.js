import { api } from "../api/api";
import { handleAdminOrderCacheUpdate, handleAdminProductCacheUpdate } from "./admin.dispacher";

export const adminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    createWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/products/workspace/${encodeURIComponent(workspaceId)}`, method: "POST", body: { ...body, workspace: workspaceId } }),
      onQueryStarted: (arg, lifecycleApi) => handleAdminProductCacheUpdate("create", arg, lifecycleApi),
    }),
    updateWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, productId, ...body }) => ({ url: `/products/${encodeURIComponent(productId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "PUT", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAdminProductCacheUpdate("update", arg, lifecycleApi),
    }),
    deleteWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, productId }) => ({ url: `/products/${encodeURIComponent(productId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleAdminProductCacheUpdate("delete", arg, lifecycleApi),
    }),
    getWorkspaceOrders: builder.query({
      query: ({ workspaceId, ...params }) => ({ url: `/orders/workspace/${encodeURIComponent(workspaceId)}`, params }),
    }),
    updateOrderStatus: builder.mutation({
      query: ({ orderId, ...body }) => ({ url: `/orders/${encodeURIComponent(orderId)}/status`, method: "PATCH", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAdminOrderCacheUpdate(arg, lifecycleApi),
    }),
    getWorkspaceReviews: builder.query({
      query: (workspaceId) => `/reviews/workspace/${encodeURIComponent(workspaceId)}`,
    }),
    getWorkspacePayments: builder.query({
      query: (workspaceId) => `/payments/workspace/${encodeURIComponent(workspaceId)}`,
    }),
    getPaymentStats: builder.query({
      query: () => "/payments/stats",
    }),
  }),
});

export const {
  useCreateWorkspaceProductMutation,
  useUpdateWorkspaceProductMutation,
  useDeleteWorkspaceProductMutation,
  useGetWorkspaceOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetWorkspaceReviewsQuery,
  useGetWorkspacePaymentsQuery,
  useGetPaymentStatsQuery,
} = adminApi;
