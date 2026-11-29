import { api } from "../api/api";
import { handleWorkspaceCacheUpdate } from "./workspace.dispacher";

export const workspaceApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyWorkspaces: builder.query({
      query: () => "/workspaces/my",
    }),
    createWorkspace: builder.mutation({
      query: (body) => ({ url: "/workspaces", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleWorkspaceCacheUpdate("create", arg, lifecycleApi),
    }),
    updateWorkspace: builder.mutation({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${workspaceId}`,
        method: "PATCH",
        body,
      }),
      onQueryStarted: (arg, lifecycleApi) => handleWorkspaceCacheUpdate("update", arg, lifecycleApi),
    }),
  }),
});

export const { useGetMyWorkspacesQuery, useCreateWorkspaceMutation, useUpdateWorkspaceMutation } = workspaceApi;
