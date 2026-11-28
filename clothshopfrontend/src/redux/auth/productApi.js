import { api } from "../api/api";
import { handleGetProductById } from "./product.dispacher";
import "./cartApi";
import "./wishlistApi";

export const productApi = api.injectEndpoints({
  endpoints: (builder) => ({
    searchProducts: builder.infiniteQuery({
      providesTags: ["Products"],
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.page + 1 : undefined,
      },
      query: ({ queryArg: keyword, pageParam }) => ({
        url: "/products/search",
        params: { keyword, page: pageParam },
        method: "GET",
      }),
    }),
    getProducts: builder.query({
      providesTags: ["Products"],
      query: (params) => ({
        url: "/products",
        params,
        method: "GET",
      }),
    }),
    getProductById: builder.query({
      providesTags: ["Products"],
      query: (id) => ({
        url: `/products/${id}`,
        method: "GET",
      }),
      async onQueryStarted(arg, toolkitApi) {
        await handleGetProductById(arg, toolkitApi);
      },
    }),
    getWorkspaceProducts: builder.query({
      query: ({ workspaceId, page = 1, limit = 50, search }) => ({
        url: `/products/workspace/${encodeURIComponent(workspaceId)}`,
        params: { page, limit, ...(search ? { search } : {}) },
      }),
      providesTags: ["Products"],
    }),
    placeBuyNowOrder: builder.mutation({
      query: ({ productId, ...body }) => ({
        url: `/products/${encodeURIComponent(productId)}/orders`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) => error ? [] : ["Products", "Payments", "Notifications", "Cart", "Wishlist"],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useSearchProductsInfiniteQuery,
  useGetProductByIdQuery,
  useGetWorkspaceProductsQuery,
  usePlaceBuyNowOrderMutation,
} = productApi;
