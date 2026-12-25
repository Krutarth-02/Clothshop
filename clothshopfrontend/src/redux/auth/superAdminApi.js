import { api } from "../api/api";
import { handleSuperAdminCacheUpdate } from "./superAdmin.dispacher";

const queryParams = (values) => new URLSearchParams(
  Object.entries(values).filter(([, value]) => value !== "" && value !== undefined && value !== null).map(([key, value]) => [key, String(value)]),
);

export const superAdminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSuperAdminDashboard: builder.query({
      query: () => "/superadmin/dashboard",
    }),
    getSuperAdminSystemHealth: builder.query({
      query: () => "/superadmin/system-health",
      pollingInterval: 30000,
    }),
    getPlatformUsers: builder.query({
      query: ({ page = 1, limit = 50, search = "", role = "", status = "" } = {}) => ({
        url: "/user",
        params: queryParams({ page, limit, search, role, status }),
      }),
    }),
    createPlatformAdmin: builder.mutation({
      query: ({ cacheArgs, ...body }) => ({ url: "/user/admins", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("user", arg, lifecycleApi),
    }),
    updatePlatformUserStatus: builder.mutation({
      query: ({ userId, isActive }) => ({ url: `/user/${encodeURIComponent(userId)}/status`, method: "PATCH", body: { isActive } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("user", arg, lifecycleApi),
    }),
    updatePlatformUserRole: builder.mutation({
      query: ({ userId, role }) => ({ url: `/user/${encodeURIComponent(userId)}/role`, method: "PATCH", body: { role } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("user", arg, lifecycleApi),
    }),
    getPlatformWorkspaces: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/superadmin/workspaces", params: queryParams({ page, limit, status }) }),
    }),
    updatePlatformWorkspaceStatus: builder.mutation({
      query: ({ workspaceId, status }) => ({ url: `/superadmin/workspaces/${encodeURIComponent(workspaceId)}/status`, method: "PATCH", body: { status } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("workspace", arg, lifecycleApi),
    }),
    updatePlatformWorkspaceSubscription: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/superadmin/workspaces/${encodeURIComponent(workspaceId)}/subscription`, method: "PATCH", body }),
    }),
    getPlatformProducts: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/superadmin/products", params: queryParams({ page, limit, status }) }),
    }),
    updatePlatformProductStatus: builder.mutation({
      query: ({ productId, isActive }) => ({ url: `/superadmin/products/${encodeURIComponent(productId)}/status`, method: "PATCH", body: { isActive } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("product", arg, lifecycleApi),
    }),
    getPlatformOrders: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/orders/admin/all", params: queryParams({ page, limit, status }) }),
    }),
    updatePlatformOrderStatus: builder.mutation({
      query: ({ orderId, status, trackingNumber }) => ({ url: `/orders/${encodeURIComponent(orderId)}/status`, method: "PATCH", body: { status, trackingNumber } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("order", arg, lifecycleApi),
    }),
    getPlatformPayments: builder.query({
      query: ({ status = "" } = {}) => ({ url: "/payments/admin/all", params: queryParams({ status }) }),
    }),
    getPlatformReviews: builder.query({
      query: ({ status = "" } = {}) => ({ url: "/reviews/admin/all", params: queryParams({ status }) }),
    }),
    updatePlatformReviewStatus: builder.mutation({
      query: ({ reviewId, isApproved }) => ({ url: `/reviews/admin/${encodeURIComponent(reviewId)}/status`, method: "PATCH", body: { isApproved } }),
      onQueryStarted: (arg, lifecycleApi) => handleSuperAdminCacheUpdate("review", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetSuperAdminDashboardQuery,
  useGetSuperAdminSystemHealthQuery,
  useGetPlatformUsersQuery,
  useCreatePlatformAdminMutation,
  useUpdatePlatformUserStatusMutation,
  useUpdatePlatformUserRoleMutation,
  useGetPlatformWorkspacesQuery,
  useUpdatePlatformWorkspaceStatusMutation,
  useUpdatePlatformWorkspaceSubscriptionMutation,
  useGetPlatformProductsQuery,
  useUpdatePlatformProductStatusMutation,
  useGetPlatformOrdersQuery,
  useUpdatePlatformOrderStatusMutation,
  useGetPlatformPaymentsQuery,
  useGetPlatformReviewsQuery,
  useUpdatePlatformReviewStatusMutation,
} = superAdminApi;
