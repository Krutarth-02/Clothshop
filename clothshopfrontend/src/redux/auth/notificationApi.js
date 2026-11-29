import { api } from "../api/api";
import { io } from "socket.io-client";
import { apiBaseUrl } from "../api/baseQueryWithAuth";
import { handleIncomingNotifications, handleNotificationCacheUpdate } from "./notification.dispacher";

export const notificationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: () => "/notifications?limit=50",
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
        const refresh = () => handleIncomingNotifications({ dispatch });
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
      onQueryStarted: (arg, lifecycleApi) => handleNotificationCacheUpdate("delivery", arg, lifecycleApi),
    }),
    markNotificationRead: builder.mutation({
      query: (notificationId) => ({ url: `/notifications/${encodeURIComponent(notificationId)}/read`, method: "PATCH" }),
      onQueryStarted: (arg, lifecycleApi) => handleNotificationCacheUpdate("read", arg, lifecycleApi),
    }),
    markAllNotificationsRead: builder.mutation({
      query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
      onQueryStarted: (arg, lifecycleApi) => handleNotificationCacheUpdate("readAll", arg, lifecycleApi),
    }),
    deleteNotification: builder.mutation({
      query: (notificationId) => ({ url: `/notifications/${encodeURIComponent(notificationId)}`, method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleNotificationCacheUpdate("remove", arg, lifecycleApi),
    }),
    deleteAllNotifications: builder.mutation({
      query: () => ({ url: "/notifications", method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleNotificationCacheUpdate("removeAll", arg, lifecycleApi),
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
