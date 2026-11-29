import { api } from "../api/api";
import { handleCategoryCacheUpdate } from "./category.dispacher";

export const categoryApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWorkspaceCategories: builder.query({
      query: (workspaceId) => `/categories/workspace/${encodeURIComponent(workspaceId)}`,
    }),
    createWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/categories/workspace/${encodeURIComponent(workspaceId)}`, method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleCategoryCacheUpdate("create", arg, lifecycleApi),
    }),
    updateWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, categoryId, ...body }) => ({ url: `/categories/${encodeURIComponent(categoryId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "PUT", body }),
      onQueryStarted: (arg, lifecycleApi) => handleCategoryCacheUpdate("update", arg, lifecycleApi),
    }),
    deleteWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, categoryId }) => ({ url: `/categories/${encodeURIComponent(categoryId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleCategoryCacheUpdate("delete", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetWorkspaceCategoriesQuery,
  useCreateWorkspaceCategoryMutation,
  useUpdateWorkspaceCategoryMutation,
  useDeleteWorkspaceCategoryMutation,
} = categoryApi;
