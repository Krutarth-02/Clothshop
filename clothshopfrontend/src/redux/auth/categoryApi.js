import { api } from "../api/api";

export const categoryApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWorkspaceCategories: builder.query({
      query: (workspaceId) => `/categories/workspace/${encodeURIComponent(workspaceId)}`,
      providesTags: (_result, _error, workspaceId) => [{ type: "Categories", id: workspaceId }],
    }),
    createWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/categories/workspace/${encodeURIComponent(workspaceId)}`, method: "POST", body }),
      invalidatesTags: ["Categories"],
    }),
    updateWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, categoryId, ...body }) => ({ url: `/categories/${encodeURIComponent(categoryId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "PUT", body }),
      invalidatesTags: ["Categories", "Products"],
    }),
    deleteWorkspaceCategory: builder.mutation({
      query: ({ workspaceId, categoryId }) => ({ url: `/categories/${encodeURIComponent(categoryId)}/workspace/${encodeURIComponent(workspaceId)}`, method: "DELETE" }),
      invalidatesTags: ["Categories"],
    }),
  }),
});

export const {
  useGetWorkspaceCategoriesQuery,
  useCreateWorkspaceCategoryMutation,
  useUpdateWorkspaceCategoryMutation,
  useDeleteWorkspaceCategoryMutation,
} = categoryApi;
