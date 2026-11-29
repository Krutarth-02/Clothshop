import { api } from "../api/api";

export const superAdminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSuperAdminDashboard: builder.query({
      query: () => "/superadmin/dashboard",
      providesTags: ["SuperAdminDashboard"],
    }),
    getSuperAdminSystemHealth: builder.query({
      query: () => "/superadmin/system-health",
      pollingInterval: 30000,
    }),
    getPlatformUsers: builder.query({
      query: ({ page = 1, limit = 50, search = "", role = "", status = "" } = {}) => ({
        url: "/user",
        params: { page, limit, ...(search ? { search } : {}), ...(role ? { role } : {}), ...(status ? { status } : {}) },
      }),
      providesTags: ["Users"],
    }),
    createPlatformAdmin: builder.mutation({
      query: (body) => ({ url: "/user/admins", method: "POST", body }),
      invalidatesTags: ["Users"],
    }),
    updatePlatformUserStatus: builder.mutation({
      query: ({ userId, isActive }) => ({ url: `/user/${encodeURIComponent(userId)}/status`, method: "PATCH", body: { isActive } }),
      invalidatesTags: ["Users"],
    }),
    updatePlatformUserRole: builder.mutation({
      query: ({ userId, role }) => ({ url: `/user/${encodeURIComponent(userId)}/role`, method: "PATCH", body: { role } }),
      invalidatesTags: ["Users"],
    }),
    getPlatformWorkspaces: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/superadmin/workspaces", params: { page, limit, ...(status ? { status } : {}) } }),
      providesTags: ["Workspaces"],
    }),
    updatePlatformWorkspaceStatus: builder.mutation({
      query: ({ workspaceId, status }) => ({ url: `/superadmin/workspaces/${encodeURIComponent(workspaceId)}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Workspaces", "SuperAdminDashboard"],
    }),
    getPlatformProducts: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/superadmin/products", params: { page, limit, ...(status ? { status } : {}) } }),
      providesTags: ["Products"],
    }),
    updatePlatformProductStatus: builder.mutation({
      query: ({ productId, isActive }) => ({ url: `/superadmin/products/${encodeURIComponent(productId)}/status`, method: "PATCH", body: { isActive } }),
      invalidatesTags: ["Products", "SuperAdminDashboard"],
    }),
    getPlatformOrders: builder.query({
      query: ({ page = 1, limit = 20, status = "" } = {}) => ({ url: "/orders/admin/all", params: { page, limit, ...(status ? { status } : {}) } }),
      providesTags: ["Orders"],
    }),
    updatePlatformOrderStatus: builder.mutation({
      query: ({ orderId, status, trackingNumber }) => ({ url: `/orders/${encodeURIComponent(orderId)}/status`, method: "PATCH", body: { status, trackingNumber } }),
      invalidatesTags: ["Orders", "Payments", "Products", "Notifications"],
    }),
    getPlatformPayments: builder.query({
      query: ({ status = "" } = {}) => ({ url: "/payments/admin/all", params: status ? { status } : {} }),
      providesTags: ["Payments"],
    }),
    getPlatformReviews: builder.query({
      query: ({ status = "" } = {}) => ({ url: "/reviews/admin/all", params: status ? { status } : {} }),
      providesTags: ["Reviews"],
    }),
    updatePlatformReviewStatus: builder.mutation({
      query: ({ reviewId, isApproved }) => ({ url: `/reviews/admin/${encodeURIComponent(reviewId)}/status`, method: "PATCH", body: { isApproved } }),
      invalidatesTags: ["Reviews"],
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
  useGetPlatformProductsQuery,
  useUpdatePlatformProductStatusMutation,
  useGetPlatformOrdersQuery,
  useUpdatePlatformOrderStatusMutation,
  useGetPlatformPaymentsQuery,
  useGetPlatformReviewsQuery,
  useUpdatePlatformReviewStatusMutation,
} = superAdminApi;
