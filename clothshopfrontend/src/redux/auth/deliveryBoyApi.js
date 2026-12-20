import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const deliveryBoyApi = createApi({
  reducerPath: "deliveryBoyApi",

  baseQuery: fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_API_URL || "/api"}/delivery-boy`,
    credentials: "include",
  }),

  tagTypes: ["DeliveryBoy", "Delivery", "Earnings"],

  endpoints: (builder) => ({
    // Dashboard
    getDashboard: builder.query({
      query: () => "/dashboard",
      providesTags: ["DeliveryBoy", "Delivery", "Earnings"],
    }),

    // All deliveries
    getMyDeliveries: builder.query({
      query: ({ status, page = 1, limit = 10 } = {}) => ({
        url: "/deliveries",
        params: { status, page, limit },
      }),
      providesTags: ["Delivery"],
    }),

    // Single delivery
    getDeliveryDetails: builder.query({
      query: (id) => `/deliveries/${id}`,
      providesTags: (result, error, id) => [{ type: "Delivery", id }],
    }),

    // Update delivery status
    updateDeliveryStatus: builder.mutation({
      query: ({ id, status, note }) => ({
        url: `/deliveries/${id}/status`,
        method: "PATCH",
        body: { status, note },
      }),
      invalidatesTags: ["Delivery", "DeliveryBoy", "Earnings"],
    }),

    // Availability
    updateAvailability: builder.mutation({
      query: (availability) => ({
        url: "/availability",
        method: "PATCH",
        body: { availability },
      }),
      invalidatesTags: ["DeliveryBoy"],
    }),

    // Earnings
    getEarnings: builder.query({
      query: ({ period = "month" } = {}) => ({
        url: "/earnings",
        params: { period },
      }),
      providesTags: ["Earnings"],
    }),

    // Profile
    getProfile: builder.query({
      query: () => "/profile",
      providesTags: ["DeliveryBoy"],
    }),

    updateProfile: builder.mutation({
      query: (body) => ({
        url: "/profile",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["DeliveryBoy"],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useGetMyDeliveriesQuery,
  useGetDeliveryDetailsQuery,
  useUpdateDeliveryStatusMutation,
  useUpdateAvailabilityMutation,
  useGetEarningsQuery,
  useGetProfileQuery,
  useUpdateProfileMutation,
} = deliveryBoyApi;
