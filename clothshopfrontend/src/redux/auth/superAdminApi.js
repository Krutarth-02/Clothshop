import { api } from "../api/api";

export const superAdminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSuperAdminDashboard: builder.query({
      query: () => "/superadmin/dashboard",
    }),
  }),
});

export const { useGetSuperAdminDashboardQuery } = superAdminApi;
