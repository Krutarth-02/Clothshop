import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import LoadingState from "../components/common/Loader";
import { getSessionUserId } from "../redux/api/baseQueryWithAuth";
import { useGetProfileQuery } from "../redux/auth/authApi";
import DeliveryBoyLayout from "../layouts/DeliveryBoyLayout";
import DeliveryBoyDashboard from "../pages/deliveryBoy/DeliveryBoyDashboard";
import MyDeliveries from "../pages/deliveryBoy/MyDeliveries";
import DeliveryDetails from "../pages/deliveryBoy/DeliveryDetails";
import DeliveryEarnings from "../pages/deliveryBoy/DeliveryEarnings";
import DeliveryBoyProfile from "../pages/deliveryBoy/DeliveryBoyProfile";

// Only signed-in users with the delivery_boy role get in (the backend enforces this too).
const RequireDeliveryBoy = () => {
  const signedIn = Boolean(getSessionUserId());
  const { data, isLoading, isFetching, error } = useGetProfileQuery(undefined, { skip: !signedIn });
  if (!signedIn) return <Navigate to="/login" replace />;
  if (isLoading || (isFetching && !data)) return <LoadingState label="Checking rider access" />;
  if (error || data?.data?.role !== "delivery_boy") return <Navigate to="/" replace />;
  return <Outlet />;
};

// Mounted at /delivery-boy/* — paths below are relative to that.
export default function DeliveryBoyRoutes({ colorScheme, toggleColorScheme }) {
  return <Routes>
    <Route element={<RequireDeliveryBoy />}>
      <Route element={<DeliveryBoyLayout colorScheme={colorScheme} toggleColorScheme={toggleColorScheme} />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DeliveryBoyDashboard />} />
        <Route path="deliveries" element={<MyDeliveries />} />
        <Route path="deliveries/:id" element={<DeliveryDetails />} />
        <Route path="earnings" element={<DeliveryEarnings />} />
        <Route path="profile" element={<DeliveryBoyProfile />} />
      </Route>
    </Route>
  </Routes>;
}
