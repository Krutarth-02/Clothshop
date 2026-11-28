import { ActionIcon } from "@mantine/core";
import { Heart } from "lucide-react";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";
import { useAddToWishlistMutation, useGetWishlistQuery, useRemoveFromWishlistMutation } from "../../redux/auth/wishlistApi";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const WishlistButton = ({ product, ...props }) => {
  const navigate = useNavigate();
  if (!getSessionUserId()) return <ActionIcon variant="default" radius="xl" size={40} color="gray"
    aria-label={`Sign in to save ${product?.name || "product"} to your wishlist`}
    onClick={(event) => { event.stopPropagation(); navigate("/login", { state: { productId: product?._id } }); }} {...props}>
    <Heart size={19} fill="none" />
  </ActionIcon>;

  return <AuthenticatedWishlistButton product={product} {...props} />;
};

const AuthenticatedWishlistButton = ({ product, ...props }) => {
  const { currentData } = useGetWishlistQuery();
  const [add, { isLoading: adding }] = useAddToWishlistMutation();
  const [remove, { isLoading: removing }] = useRemoveFromWishlistMutation();
  const isSaved = (currentData?.wishlist?.products || []).some((item) =>
    String(typeof item === "string" ? item : item?._id) === String(product?._id));
  const toggle = async (event) => {
    event.stopPropagation();
    try {
      const result = isSaved ? await remove(product._id).unwrap() : await add({ productId: product._id }).unwrap();
      toast.success(result.message || (isSaved ? "Removed from wishlist" : "Saved to wishlist"));
    } catch (error) {
      toast.error(error?.data?.message || "Unable to update your wishlist.");
    }
  };

  return <ActionIcon variant="default" radius="xl" size={40} color="gray"
    aria-label={`${isSaved ? "Remove" : "Save"} ${product?.name || "product"} ${isSaved ? "from" : "to"} wishlist`}
    aria-pressed={isSaved} loading={adding || removing} onClick={toggle} {...props}>
    <Heart size={19} fill={isSaved ? "currentColor" : "none"} />
  </ActionIcon>;
};

export default WishlistButton;
