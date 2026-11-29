import { api } from "../api/api";
import { handleCartCacheUpdate } from "./cart.dispacher";

export const cartApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query({
      query: () => "/cart",
    }),

    addToCart: builder.mutation({
      query: (data) => ({
        url: "/cart/add",
        method: "POST",
        body: data,
      }),
      onQueryStarted: (arg, lifecycleApi) => handleCartCacheUpdate("add", arg, lifecycleApi),
    }),

    updateCartQuantity: builder.mutation({
      query: ({ productId, quantity }) => ({
        url: `/cart/update/${productId}`,
        method: "PATCH",
        body: { quantity },
      }),
      onQueryStarted: (arg, lifecycleApi) => handleCartCacheUpdate("quantity", arg, lifecycleApi),
    }),

    removeFromCart: builder.mutation({
      query: (productId) => ({
        url: `/cart/remove/${productId}`,
        method: "DELETE",
      }),
      onQueryStarted: (arg, lifecycleApi) => handleCartCacheUpdate("remove", arg, lifecycleApi),
    }),

    clearCart: builder.mutation({
      query: () => ({
        url: "/cart/clear",
        method: "DELETE",
      }),
      onQueryStarted: (arg, lifecycleApi) => handleCartCacheUpdate("clear", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartQuantityMutation,
  useRemoveFromCartMutation,
  useClearCartMutation,
} = cartApi;
