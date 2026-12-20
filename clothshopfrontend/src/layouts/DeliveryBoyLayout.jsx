import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Button, Text } from "@mantine/core";
import { Menu } from "lucide-react";
import { io } from "socket.io-client";
import { api } from "../redux/api/api";
import { clearSessionHints } from "../redux/api/baseQueryWithAuth";
import { useLogoutMutation } from "../redux/auth/authApi";
import { useGetProfileQuery } from "../features/deliveryBoy/deliveryBoyApi";
import { useGetNotificationsQuery } from "../redux/auth/notificationApi";
import NotificationDrawer from "../components/layout/NotificationDrawer";
import adminDashboardStyles from "../pages/Admin/adminDashboardStyles";
import adminTheme from "../pages/Admin/adminTheme";
import DeliveryBoySidebar from "../components/deliveryBoy/DeliveryBoySidebar";
import DeliveryBoyHeader from "../components/deliveryBoy/DeliveryBoyHeader";

const shellStyles = `
.admin-dashboard{padding:0;width:100%;box-sizing:border-box}
.admin-sidebar{inset:0 auto 0 0;border-radius:0}
.admin-main{width:auto;min-width:0;flex:1 1 auto;min-height:100vh;border-radius:0;box-sizing:border-box}
.admin-content{width:100%;box-sizing:border-box}
.admin-topbar{justify-content:flex-start;gap:16px}
.admin-top-actions{margin-left:auto}
.admin-dashboard[data-theme="dark"]{--admin-ink:#f3f1f8;--admin-muted:#aaa8b4;--admin-line:#393742;background:#111116;color:var(--admin-ink)}
.admin-dashboard[data-theme="dark"] .admin-sidebar,.admin-dashboard[data-theme="dark"] .admin-main{background:#1a1921;color:#f3f1f8;border-color:#34323d}
.admin-dashboard[data-theme="dark"] .admin-brand,.admin-dashboard[data-theme="dark"] .admin-nav-link{color:#d1cfda}
.admin-dashboard[data-theme="dark"] .admin-nav-link:hover{background:#292733;color:#fff}
.admin-dashboard[data-theme="dark"] .admin-nav-link.active{background:#342a4c;color:#d8c7ff}
.admin-dashboard[data-theme="dark"] .admin-panel,.admin-dashboard[data-theme="dark"] .admin-stat-card{background:#22212a;border-color:#393742}
@media(max-width:820px){.admin-main{width:100%;margin-left:0}}
`;

const DeliveryBoyLayout = ({ colorScheme = "light", toggleColorScheme = () => {} }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [logout, { isLoading: signingOut }] = useLogoutMutation();
  const { data } = useGetProfileQuery();
  const profile = data?.deliveryBoy || data?.data;

  const notificationsQuery = useGetNotificationsQuery(profile?.userId || "rider", { skip: !profile, pollingInterval: 60_000 });
  const unreadCount = notificationsQuery.currentData?.data?.filter((item) => !item.isRead).length || 0;

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    socket.on("delivery:update", (payload) => console.log("Delivery update:", payload));
    socket.on("delivery:rider-update", (payload) => console.log("Rider update:", payload));
    return () => { socket.disconnect(); };
  }, []);

  const signOut = async () => {
    try { await logout().unwrap(); } catch { /* sign out locally anyway */ }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-dashboard" data-theme={colorScheme}>
      <style>{adminDashboardStyles + shellStyles + adminTheme}</style>
      <DeliveryBoySidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} onSignOut={signOut} signingOut={signingOut} riderName={profile?.fullName} />
      <main className="admin-main">
        <header className="admin-topbar">
          <Button className="admin-mobile-menu" variant="subtle" color="dark" onClick={() => setSidebarOpen((value) => !value)} aria-label="Toggle menu"><Menu size={20} /></Button>
          <Text fw={600} size="sm">Delivery Dashboard</Text>
          <DeliveryBoyHeader profile={profile} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} unreadCount={unreadCount} notificationsReady={notificationsQuery.isSuccess} onOpenNotifications={() => setNotificationsOpen(true)} />
        </header>
        <div className="admin-content"><Outlet /></div>
      </main>
      <NotificationDrawer open={notificationsOpen} handleClose={() => setNotificationsOpen(false)} signedIn query={notificationsQuery} />
    </div>
  );
};

export default DeliveryBoyLayout;
