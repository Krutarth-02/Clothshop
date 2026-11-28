import { api } from "../api/api";
import { handleUpdateProfile } from "./auth.dispacher";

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
      providesTags: ["Profile"],
      query: () => ({
        url: "/user/profile",
        method: "GET",
      }),
    }),
    getPayments: builder.query({
      query: () => "/payments",
      providesTags: ["Payments"],
    }),
    updateProfile: builder.mutation({
      query: (body) => ({ url: "/user/update-profile", method: "PUT", body }),
      async onQueryStarted(arg, toolkitApi) {
        await handleUpdateProfile(arg, toolkitApi);
      },
    }),
    updateProfilePicture: builder.mutation({
      query: (body) => ({ url: "/user/profile/picture", method: "PATCH", body }),
      invalidatesTags: ["Profile"],
    }),
    removeProfilePicture: builder.mutation({
      query: () => ({ url: "/user/profile/picture", method: "DELETE" }),
      invalidatesTags: ["Profile"],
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
