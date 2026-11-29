import { api } from "../api/api";
import { handleWishlistCacheUpdate } from "./wishlist.dispacher";

export const wishlistApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWishlist: builder.query({
      query: () => "/wishlist",
    }),

    addToWishlist: builder.mutation({
      query: (data) => ({
        url: "/wishlist/add",
        method: "POST",
        body: data,
      }),
      onQueryStarted: (arg, lifecycleApi) => handleWishlistCacheUpdate("add", arg, lifecycleApi),
    }),

    removeFromWishlist: builder.mutation({
      query: (productId) => ({
        url: `/wishlist/remove/${productId}`,
        method: "DELETE",
      }),
      onQueryStarted: (arg, lifecycleApi) => handleWishlistCacheUpdate("remove", arg, lifecycleApi),
    }),

    clearWishlist: builder.mutation({
      query: () => ({
        url: "/wishlist/clear",
        method: "DELETE",
      }),
      onQueryStarted: (arg, lifecycleApi) => handleWishlistCacheUpdate("clear", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
  useClearWishlistMutation,
} = wishlistApi;
