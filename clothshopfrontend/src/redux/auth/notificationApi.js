import { api } from "../api/api";
import { io } from "socket.io-client";
import { apiBaseUrl } from "../api/baseQueryWithAuth";

export const notificationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: () => "/notifications?limit=50",
      providesTags: ["Notifications"],
      keepUnusedDataFor: 0,
      async onCacheEntryAdded(_userId, { dispatch, cacheEntryRemoved }) {
        const socketOrigin = import.meta.env.DEV
          ? window.location.origin
          : new URL(apiBaseUrl, window.location.href).origin;
        const socket = io(socketOrigin, {
          withCredentials: true,
          autoConnect: false,
          ...(import.meta.env.DEV ? { path: "/socket.io", transports: ["websocket"] } : {}),
        });
        const refresh = () => dispatch(api.util.invalidateTags(["Notifications"]));
        socket.on("connect", refresh);
        socket.on("newNotification", refresh);
        socket.connect();

        await cacheEntryRemoved;
        socket.off("connect", refresh);
        socket.off("newNotification", refresh);
        socket.disconnect();
      },
    }),
    respondToDelivery: builder.mutation({
      query: ({ notificationId, ...body }) => ({
        url: `/notifications/${encodeURIComponent(notificationId)}/delivery`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error) => !error || error.status === 409 ? ["Notifications"] : [],
    }),
    markNotificationRead: builder.mutation({
      query: (notificationId) => ({ url: `/notifications/${encodeURIComponent(notificationId)}/read`, method: "PATCH" }),
      invalidatesTags: ["Notifications"],
    }),
    markAllNotificationsRead: builder.mutation({
      query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
      invalidatesTags: ["Notifications"],
    }),
    deleteNotification: builder.mutation({
      query: (notificationId) => ({ url: `/notifications/${encodeURIComponent(notificationId)}`, method: "DELETE" }),
      invalidatesTags: ["Notifications"],
    }),
    deleteAllNotifications: builder.mutation({
      query: () => ({ url: "/notifications", method: "DELETE" }),
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useRespondToDeliveryMutation,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useDeleteAllNotificationsMutation,
} = notificationApi;
