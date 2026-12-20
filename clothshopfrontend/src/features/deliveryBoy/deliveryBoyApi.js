import { api } from "../../redux/api/api";

// Rider app API, mapped onto the real backend routes and reshaped for the existing rider pages.
const riderApi = api.enhanceEndpoints({ addTagTypes: ["RiderProfile", "RiderDeliveries"] });

const normalizeDelivery = (delivery) => !delivery ? delivery : ({
  ...delivery,
  orderNumber: delivery.orderId?.orderNumber || delivery.orderNumber,
  customerName: delivery.deliveryAddress?.name,
  customerPhone: delivery.deliveryAddress?.phone,
  deliveryCharge: Number(delivery.charges?.total ?? delivery.charges?.deliveryFee) || 0,
  deliveryAddress: delivery.deliveryAddress && { ...delivery.deliveryAddress, address: delivery.deliveryAddress.addressLine1 },
});
const finishedStatuses = ["delivered", "failed", "cancelled"];

export const deliveryBoyApi = riderApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboard: builder.query({
      query: () => "/delivery-boys/me/dashboard",
      transformResponse: ({ data }) => {
        const { activeDeliveries = 0, completedDeliveries = 0, failedDeliveries = 0 } = data?.statistics || {};
        return { stats: { assigned: activeDeliveries + completedDeliveries + failedDeliveries, completed: completedDeliveries, pending: activeDeliveries, todayEarnings: 0 }, rider: data?.rider };
      },
      providesTags: ["RiderDeliveries"],
    }),
    getMyDeliveries: builder.query({
      async queryFn({ status, limit = 50 } = {}, _api, _extra, baseQuery) {
        const history = finishedStatuses.includes(status);
        const result = await baseQuery(history ? { url: "/delivery-boys/me/history", params: { status, limit } } : { url: "/deliveries/my-deliveries" });
        if (result.error) return { error: result.error };
        let list = result.data?.data || [];
        if (!history && status) list = list.filter((delivery) => delivery.status === status);
        return { data: { deliveries: list.slice(0, limit).map(normalizeDelivery) } };
      },
      providesTags: ["RiderDeliveries"],
    }),
    getDeliveryDetails: builder.query({
      query: (id) => `/deliveries/my-deliveries/${encodeURIComponent(id)}`,
      transformResponse: ({ data }) => ({ delivery: normalizeDelivery(data) }),
      providesTags: ["RiderDeliveries"],
    }),
    updateDeliveryStatus: builder.mutation({
      query: ({ id, status, note, otp }) => {
        const base = `/deliveries/${encodeURIComponent(id)}`;
        if (status === "accepted") return { url: `${base}/accept`, method: "PATCH" };
        if (status === "delivered") return { url: `${base}/complete`, method: "PATCH", body: { otp } };
        return { url: `${base}/status`, method: "PATCH", body: { status, note } };
      },
      invalidatesTags: ["RiderDeliveries"],
    }),
    getProfile: builder.query({
      query: () => "/delivery-boys/me",
      transformResponse: ({ data }) => ({ deliveryBoy: { ...data, contactNumber: data?.phone } }),
      providesTags: ["RiderProfile"],
    }),
    updateProfile: builder.mutation({
      query: ({ fullName, contactNumber }) => ({ url: "/delivery-boys/me", method: "PUT", body: { fullName, phone: contactNumber } }),
      invalidatesTags: ["RiderProfile"],
    }),
    updateAvailability: builder.mutation({
      query: (availability) => ({ url: "/delivery-boys/me/availability", method: "PATCH", body: { availability } }),
      invalidatesTags: ["RiderProfile"],
    }),
    // Earnings aren't tracked by the backend yet.
    getEarnings: builder.query({
      queryFn: () => ({ data: { earnings: { transactions: [] } } }),
    }),
  }),
});

export const {
  useGetDashboardQuery, useGetMyDeliveriesQuery, useGetDeliveryDetailsQuery, useUpdateDeliveryStatusMutation,
  useGetProfileQuery, useUpdateProfileMutation, useUpdateAvailabilityMutation, useGetEarningsQuery,
} = deliveryBoyApi;
