import { api } from "../api/api";
import { handleProfileImageCacheUpdate, handleUpdateProfile } from "./auth.dispacher";

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation({
      query: (userData) => ({
        url: "/auth/register",
        method: "POST",
        body: userData,
      }),
    }),
    registerAdmin: builder.mutation({
      query: (userData) => ({ url: "/auth/admin/register", method: "POST", body: userData }),
    }),
    login: builder.mutation({
      query: (userData) => ({
        url: "/auth/login",
        method: "POST",
        body: userData,
      }),
    }),
    loginSuperAdmin: builder.mutation({
      query: (credentials) => ({ url: "/auth/superadmin/login", method: "POST", body: credentials }),
    }),
    getProfile: builder.query({
      query: () => ({
        url: "/user/profile",
        method: "GET",
      }),
    }),
    getPayments: builder.query({
      query: () => "/payments",
    }),
    updateProfile: builder.mutation({
      query: (body) => ({ url: "/user/update-profile", method: "PUT", body }),
      async onQueryStarted(arg, toolkitApi) {
        await handleUpdateProfile(arg, toolkitApi);
      },
    }),
    updateProfilePicture: builder.mutation({
      query: (body) => ({ url: "/user/profile/picture", method: "PATCH", body }),
      onQueryStarted: (_arg, lifecycleApi) => handleProfileImageCacheUpdate("upload", lifecycleApi),
    }),
    removeProfilePicture: builder.mutation({
      query: () => ({ url: "/user/profile/picture", method: "DELETE" }),
      onQueryStarted: (_arg, lifecycleApi) => handleProfileImageCacheUpdate("remove", lifecycleApi),
    }),
    changePassword: builder.mutation({
      query: (body) => ({ url: "/user/change-password", method: "PATCH", body }),
    }),
    deleteAccount: builder.mutation({
      query: (body) => ({ url: "/user/account", method: "DELETE", body }),
    }),
    logout: builder.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    forgotPassword: builder.mutation({
      query: (data) => ({
        url: "/user/forgot-password",
        method: "POST",
        body: data,
      }),
    }),
    verifyOtp: builder.mutation({
      query: (data) => ({
        url: "/user/verify-otp",
        method: "POST",
        body: data,
      }),
    }),
    resetPassword: builder.mutation({
      query: (data) => ({
        url: "/user/reset-password",
        method: "POST",
        body: data,
      }),
    }),
  }),
});

// Export hooks
export const {
  useRegisterMutation,
  useRegisterAdminMutation,
  useLoginMutation,
  useLoginSuperAdminMutation,
  useGetProfileQuery,
  useGetPaymentsQuery,
  useUpdateProfileMutation,
  useUpdateProfilePictureMutation,
  useRemoveProfilePictureMutation,
  useChangePasswordMutation,
  useDeleteAccountMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
} = authApi;
