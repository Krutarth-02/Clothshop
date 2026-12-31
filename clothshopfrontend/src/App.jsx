import { readStorage, writeStorage } from "./redux/api/baseQueryWithAuth";
import { createElement, lazy, Suspense, useState } from "react";
import { Toaster } from "react-hot-toast";
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from "react-router";
import { Button, Container, MantineProvider, Stack, Title } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import MainLayout from "./routes/MainLayout";
import PrivateRoute from "./routes/PrivateRoute";
import PublicRoute from "./routes/PublicRoute";
import LoadingState from "./components/common/Loader";
import { theme } from "../theme";
import { guidancePages } from "./data/guidance";

const Login = lazy(() => import("./pages/SignIn/Login"));
const Register = lazy(() => import("./pages/SignUp/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword/ForgotPassword"));
const VerifyOtp = lazy(() => import("./pages/VerifyOtp/VerifyOtp"));
const ResetPassword = lazy(() => import("./pages/ResetPassword/ResetPassword"));
const Home = lazy(() => import("./pages/Home/Home"));
const Shop = lazy(() => import("./pages/Shop/Shop"));
const About = lazy(() => import("./pages/About/About"));
const ProductDetails = lazy(() => import("./pages/Product/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart/Cart"));
const Checkout = lazy(() => import("./pages/Cart/Checkout"));
const DeliveryBoyRoutes = lazy(() => import("./routes/DeliveryBoyRoutes"));
const PaymentResult = lazy(() => import("./pages/Cart/PaymentResult"));
const CustomerDeliveryTracking = lazy(() => import("./features/tracking/CustomerDeliveryTracking"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const Wishlist = lazy(() => import("./pages/Wishlist/Wishlist"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const GuidancePage = lazy(() => import("./pages/Guidance/GuidancePage"));
const AdminLogin = lazy(() => import("./pages/Admin/AdminLogin"));
const AdminRegister = lazy(() => import("./pages/Admin/AdminRegister"));
const WorkspaceOnboarding = lazy(() => import("./pages/Admin/WorkspaceOnboarding"));
const TeamInvite = lazy(() => import("./pages/Admin/TeamInvite"));
const AdminDashboard = lazy(() => import("./pages/Admin/AdminDashboard"));
const AdminAccountSettings = lazy(() => import("./pages/Admin/AdminAccountSettings"));
const AdminRoute = lazy(() => import("./routes/AdminRoute"));
const SuperAdminLogin = lazy(() => import("./pages/Admin/SuperAdminLogin"));
const SuperAdminRoute = lazy(() => import("./routes/SuperAdminRoute"));
const SuperAdminDashboard = lazy(() => import("./pages/Admin/SuperAdminDashboard"));

const collections = [
  { path: "/shop", collection: "all" },
  { path: "/new-arrivals", collection: "new" },
  { path: "/women", collection: "women" },
  { path: "/men", collection: "men" },
  { path: "/accessories", collection: "accessories" },
];

function RouteScreen({ component, ...props }) {
  return <Suspense fallback={<LoadingState label="Loading page" />}>{createElement(component, props)}</Suspense>;
}

function NotFound() {
  return <Container py={80}><Stack align="center">
    <Title order={1}>Page not found</Title>
    <Button component={Link} to="/" color="dark">Back to store</Button>
  </Stack></Container>;
}

// Old bookmarks like /admin/m/store-store-overview now live at /admin/store-store-overview.
function LegacyModuleRedirect({ base }) {
  const { slug } = useParams();
  return <Navigate to={`${base}/${slug}`} replace />;
}

function LegacyWorkspaceRedirect() {
  const { section } = useParams();
  return <Navigate to={section ? `/admin/${section}` : "/admin"} replace />;
}

import { rememberThemeOrigin, runThemeTransition } from "./utils/themeTransition";

export default function App() {
  const [colorScheme, setColorScheme] = useState(() => {
    try { return readStorage("theme") === "dark" ? "dark" : "light"; }
    catch { return "light"; }
  });
  // Every theme button in every portal calls this; the switch animates from the pressed button.
  const toggleColorScheme = (event) => {
    rememberThemeOrigin(event);
    runThemeTransition(() => setColorScheme((previous) => {
      const next = previous === "light" ? "dark" : "light";
      try { writeStorage("theme", next); } catch { /* Keep the in-memory preference. */ }
      return next;
    }));
  };

  return <MantineProvider theme={theme} forceColorScheme={colorScheme}>
    <Toaster position="top-right" />
    <Notifications position="top-right" />
    <BrowserRouter>
      <Routes>
        <Route path="/delivery-boy/*" element={<RouteScreen component={DeliveryBoyRoutes} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
        <Route path="/admin/login" element={<RouteScreen component={AdminLogin} />} />
        <Route path="/team/invite/:token" element={<RouteScreen component={TeamInvite} />} />
        <Route path="/admin/register" element={<RouteScreen component={AdminRegister} />} />
        <Route path="/superadmin/login" element={<RouteScreen component={SuperAdminLogin} />} />
        <Route element={<SuperAdminRoute />}>
          <Route path="/superadmin" element={<RouteScreen component={SuperAdminDashboard} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/superadmin/account" element={<RouteScreen component={AdminAccountSettings} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} isSuperAdmin />} />
          <Route path="/superadmin/account/:section" element={<RouteScreen component={AdminAccountSettings} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} isSuperAdmin />} />
          <Route path="/superadmin/m/:slug" element={<LegacyModuleRedirect base="/superadmin" />} />
          <Route path="/superadmin/:section" element={<RouteScreen component={SuperAdminDashboard} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin/onboarding" element={<RouteScreen component={WorkspaceOnboarding} />} />
          <Route path="/admin" element={<RouteScreen component={AdminDashboard} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/admin/account" element={<RouteScreen component={AdminAccountSettings} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/admin/account/:section" element={<RouteScreen component={AdminAccountSettings} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/admin/m/:slug" element={<LegacyModuleRedirect base="/admin" />} />
          <Route path="/admin/delivery/*" element={<RouteScreen component={AdminDashboard} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/admin/:section" element={<RouteScreen component={AdminDashboard} colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />} />
          <Route path="/admin/workspaces/:workspaceId" element={<LegacyWorkspaceRedirect />} />
          <Route path="/admin/workspaces/:workspaceId/:section" element={<LegacyWorkspaceRedirect />} />
        </Route>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<RouteScreen component={Login} />} />
          <Route path="/register" element={<RouteScreen component={Register} />} />
          <Route path="/forgot-password" element={<RouteScreen component={ForgotPassword} />} />
          <Route path="/verify-otp" element={<RouteScreen component={VerifyOtp} />} />
          <Route path="/reset-password" element={<RouteScreen component={ResetPassword} />} />
        </Route>
        <Route element={<MainLayout colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />}>
          <Route path="/" element={<RouteScreen component={Home} />} />
          {collections.map(({ path, collection }) => <Route key={path} path={path}
            element={<RouteScreen key={collection} component={Shop} collection={collection} />} />)}
          <Route path="/about" element={<RouteScreen component={About} />} />
          <Route path="/contact" element={<RouteScreen component={Contact} />} />
          {guidancePages.map((page) => <Route key={page.path} path={page.path}
            element={<RouteScreen key={page.path} component={GuidancePage} page={page} />} />)}
          <Route path="/product/:id" element={<RouteScreen component={ProductDetails} />} />
          <Route path="/cart" element={<RouteScreen component={Cart} />} />
          <Route path="/wishlist" element={<RouteScreen component={Wishlist} />} />
          <Route element={<PrivateRoute />}>
            <Route path="/checkout" element={<RouteScreen component={Checkout} />} />
            <Route path="/track-delivery/:deliveryId" element={<RouteScreen component={CustomerDeliveryTracking} />} />
            <Route path="/checkout/success" element={<RouteScreen component={PaymentResult} mode="success" />} />
            <Route path="/checkout/payment-cancelled" element={<RouteScreen component={PaymentResult} mode="cancelled" />} />
            <Route path="/home" element={<RouteScreen component={Home} />} />
            <Route path="/profile" element={<RouteScreen component={Profile} />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </MantineProvider>;
}
