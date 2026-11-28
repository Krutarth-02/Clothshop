import { useEffect, useState } from "react";

import socket from "../services/socket";

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Fetch existing notifications
    const fetchNotifications = async () => {
      // Use your RTK Query endpoint or API client here.
      // Fetch GET /api/notifications
    };

    fetchNotifications();

    socket.connect();

    const handleNewNotification = (notification) => {
      setNotifications((prev) => [notification, ...prev]);

      setUnreadCount((prev) => prev + 1);
    };

    socket.on("newNotification", handleNewNotification);

    return () => {
      socket.off("newNotification", handleNewNotification);

      socket.disconnect();
    };
  }, []);

  return {
    notifications,
    unreadCount,
    setNotifications,
    setUnreadCount,
  };
};
