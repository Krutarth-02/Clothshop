import { api } from "../api/api";

const cartFrom = (response) => response?.data?.cart || response?.data;

export async function handleCartCacheUpdate(_operation, _arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const cart = cartFrom(response);
    if (cart && Array.isArray(cart.items)) {
      dispatch(api.util.updateQueryData("getCart", undefined, (draft) => {
        if (draft?.cart) draft.cart = cart;
        else if (draft) draft.data = cart;
      }));
    }
    dispatch(api.endpoints.getCart.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep the last server-confirmed cart after a failed mutation. */ }
}
