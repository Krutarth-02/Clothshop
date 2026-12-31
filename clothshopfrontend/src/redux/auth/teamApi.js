import { api } from "../api/api";

// Team & staff: the admin invites people by email; the invited person opens the emailed link to join.
export const teamApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTeam: builder.query({
      query: (workspaceId) => `/team/${encodeURIComponent(workspaceId)}/members`,
      providesTags: (result, error, workspaceId) => [{ type: "Team", id: workspaceId }],
    }),
    inviteMember: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: `/team/${encodeURIComponent(workspaceId)}/invites`, method: "POST", body }),
      invalidatesTags: (result, error, { workspaceId }) => [{ type: "Team", id: workspaceId }],
    }),
    resendInvite: builder.mutation({
      query: ({ workspaceId, memberId }) => ({ url: `/team/${encodeURIComponent(workspaceId)}/members/${memberId}/resend`, method: "POST" }),
      invalidatesTags: (result, error, { workspaceId }) => [{ type: "Team", id: workspaceId }],
    }),
    updateMemberRole: builder.mutation({
      // body: { role } and/or { permissions } (permissions: null puts the person back on their role defaults)
      query: ({ workspaceId, memberId, ...body }) => ({ url: `/team/${encodeURIComponent(workspaceId)}/members/${memberId}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { workspaceId }) => [{ type: "Team", id: workspaceId }],
    }),
    removeMember: builder.mutation({
      query: ({ workspaceId, memberId }) => ({ url: `/team/${encodeURIComponent(workspaceId)}/members/${memberId}`, method: "DELETE" }),
      invalidatesTags: (result, error, { workspaceId }) => [{ type: "Team", id: workspaceId }],
    }),
    // Public: used by the page the invited person lands on.
    getInvite: builder.query({ query: (token) => `/team/invite/${encodeURIComponent(token)}` }),
    acceptInvite: builder.mutation({
      query: ({ token, ...body }) => ({ url: `/team/invite/${encodeURIComponent(token)}/accept`, method: "POST", body }),
    }),
  }),
});

export const { useGetTeamQuery, useInviteMemberMutation, useResendInviteMutation, useUpdateMemberRoleMutation, useRemoveMemberMutation, useGetInviteQuery, useAcceptInviteMutation } = teamApi;
