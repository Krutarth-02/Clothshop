import { ActionIcon } from "@mantine/core";
import { Heart } from "lucide-react";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";

const WishlistButton = ({ product, ...props }) => {
  if (!getSessionUserId()) return null;

  return <ActionIcon variant="default" radius="xl" size={40} color="gray"
    aria-label={`Save ${product?.name || "product"} to wishlist`} {...props} disabled>
    <Heart size={19} />
  </ActionIcon>;
};

export default WishlistButton;
