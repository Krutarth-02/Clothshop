import { api } from "../api/api";

export const workspaceApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyWorkspaces: builder.query({
      query: () => "/workspaces/my",
      providesTags: ["Workspaces"],
    }),
    createWorkspace: builder.mutation({
      query: (body) => ({ url: "/workspaces", method: "POST", body }),
      invalidatesTags: ["Workspaces"],
    }),
    updateWorkspace: builder.mutation({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${workspaceId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Workspaces"],
    }),
  }),
});

export const { useGetMyWorkspacesQuery, useCreateWorkspaceMutation, useUpdateWorkspaceMutation } = workspaceApi;
