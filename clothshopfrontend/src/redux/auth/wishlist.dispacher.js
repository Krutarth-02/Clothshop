import { api } from "../api/api";

export async function handleWishlistCacheUpdate(_operation, _arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const wishlist = response?.data?.wishlist || response?.data;
    if (wishlist && Array.isArray(wishlist.products)) {
      dispatch(api.util.updateQueryData("getWishlist", undefined, (draft) => {
        if (draft?.wishlist) draft.wishlist = wishlist;
        else if (draft) draft.data = wishlist;
      }));
    }
    dispatch(api.endpoints.getWishlist.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep the last server-confirmed wishlist after a failed mutation. */ }
}
