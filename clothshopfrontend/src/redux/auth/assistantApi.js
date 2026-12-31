import { api } from "../api/api";
import { handleAssistantSettingsUpdate } from "./assistant.dispacher";

// Per-workspace AI assistant settings: name, wake phrase, voice, behaviour. Saving completes the setup.
export const assistantApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAssistantSettings: builder.query({
      query: (workspaceId) => `/assistant/${encodeURIComponent(workspaceId)}/settings`,
    }),
    updateAssistantSettings: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/assistant/${encodeURIComponent(workspaceId)}/settings`, method: "PUT", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAssistantSettingsUpdate(arg.workspaceId, lifecycleApi),
    }),
    resetAssistantSettings: builder.mutation({
      query: (workspaceId) => ({ url: `/assistant/${encodeURIComponent(workspaceId)}/settings`, method: "DELETE" }),
      onQueryStarted: (workspaceId, lifecycleApi) => handleAssistantSettingsUpdate(workspaceId, lifecycleApi),
    }),
    // The workspace's own assistant image. `body` is a FormData with the file in "logo".
    uploadAssistantLogo: builder.mutation({
      query: ({ workspaceId, body }) => ({ url: `/assistant/${encodeURIComponent(workspaceId)}/logo`, method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAssistantSettingsUpdate(arg.workspaceId, lifecycleApi),
    }),
    removeAssistantLogo: builder.mutation({
      query: (workspaceId) => ({ url: `/assistant/${encodeURIComponent(workspaceId)}/logo`, method: "DELETE" }),
      onQueryStarted: (workspaceId, lifecycleApi) => handleAssistantSettingsUpdate(workspaceId, lifecycleApi),
    }),
  }),
});

export const { useGetAssistantSettingsQuery, useUpdateAssistantSettingsMutation, useResetAssistantSettingsMutation, useUploadAssistantLogoMutation, useRemoveAssistantLogoMutation } = assistantApi;
