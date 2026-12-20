import { Link } from "react-router-dom";
import { Button } from "@mantine/core";
import { MapPin } from "lucide-react";
import { useGetDeliveryByOrderQuery } from "./trackingApi";

// Shows a "Track delivery" link once the order has a delivery record.
export default function TrackOrderButton({ orderId, orderStatus }) {
  const active = ["confirmed", "processing", "shipped", "delivered"].includes(String(orderStatus || "").toLowerCase());
  const { currentData } = useGetDeliveryByOrderQuery(orderId, { skip: !orderId || !active });
  const deliveryId = currentData?.data?.deliveryId;
  if (!deliveryId) return null;
  return <Button component={Link} to={`/track-delivery/${deliveryId}`} leftSection={<MapPin size={16} />} w="fit-content">Track delivery</Button>;
}
