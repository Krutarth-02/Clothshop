import { api } from "../api/api";

export const adminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    createWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/products/workspace/${encodeURIComponent(workspaceId)}`, method: "POST", body: { ...body, workspace: workspaceId } }),
      invalidatesTags: ["Products", "Payments"],
    }),
    updateWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, productId, ...body }) => ({ url: `/products/${encodeURIComponent(productId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "PUT", body }),
      invalidatesTags: ["Products"],
    }),
    deleteWorkspaceProduct: builder.mutation({
      query: ({ workspaceId, productId }) => ({ url: `/products/${encodeURIComponent(productId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "DELETE" }),
      invalidatesTags: ["Products"],
    }),
    getWorkspaceOrders: builder.query({
      query: ({ workspaceId, ...params }) => ({ url: `/orders/workspace/${encodeURIComponent(workspaceId)}`, params }),
      providesTags: ["Orders"],
    }),
    updateOrderStatus: builder.mutation({
      query: ({ orderId, ...body }) => ({ url: `/orders/${encodeURIComponent(orderId)}/status`, method: "PATCH", body }),
      invalidatesTags: ["Orders", "Payments", "Products"],
    }),
    getWorkspaceReviews: builder.query({
      query: (workspaceId) => `/reviews/workspace/${encodeURIComponent(workspaceId)}`,
      providesTags: ["Reviews"],
    }),
    getWorkspacePayments: builder.query({
      query: (workspaceId) => `/payments/workspace/${encodeURIComponent(workspaceId)}`,
      providesTags: ["Payments"],
    }),
    getPaymentStats: builder.query({
      query: () => "/payments/stats",
      providesTags: ["Payments"],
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
