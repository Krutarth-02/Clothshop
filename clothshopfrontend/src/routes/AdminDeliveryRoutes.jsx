import { NavLink, Route, Routes } from "react-router-dom";
import { Group } from "@mantine/core";
import DeliveryDashboard from "../pages/adminDelivery/DeliveryDashboard";
import DeliveryBoys from "../pages/adminDelivery/DeliveryBoys";
import AdminDeliveries from "../pages/adminDelivery/AdminDeliveries";
import DeliveryPerformance from "../pages/adminDelivery/DeliveryPerformance";
import DeliveryCharges from "../pages/adminDelivery/DeliveryCharges";
import DeliveryPayouts from "../pages/adminDelivery/DeliveryPayouts";

const tabs = [
  { to: "/admin/delivery", label: "Overview", end: true },
  { to: "/admin/delivery/boys", label: "Delivery boys" },
  { to: "/admin/delivery/deliveries", label: "Deliveries" },
  { to: "/admin/delivery/performance", label: "Performance" },
  { to: "/admin/delivery/charges", label: "Charges" },
  { to: "/admin/delivery/payouts", label: "Payouts" },
];

// Rendered inside the admin dashboard shell for /admin/delivery/*.
export default function AdminDeliveryRoutes() {
  return <div>
    <Group gap={6} mb="lg" wrap="wrap" role="navigation" aria-label="Delivery sections">
      {tabs.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className="kk-delivery-tab">{label}</NavLink>)}
    </Group>
    <Routes>
      <Route index element={<DeliveryDashboard />} />
      <Route path="boys" element={<DeliveryBoys />} />
      <Route path="deliveries" element={<AdminDeliveries />} />
      <Route path="performance" element={<DeliveryPerformance />} />
      <Route path="charges" element={<DeliveryCharges />} />
      <Route path="payouts" element={<DeliveryPayouts />} />
    </Routes>
  </div>;
}
