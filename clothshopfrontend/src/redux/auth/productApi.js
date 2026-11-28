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
        getNextPageParam: (lastPage) => {
          const { page, totalPages } = lastPage.pagination || {};
          return page < totalPages ? page + 1 : undefined;
        },
      },
      query: ({ queryArg: keyword, pageParam }) => ({
        url: "/search/products",
        params: { search: keyword, page: pageParam, limit: 5 },
        method: "GET",
      }),
    }),
    getSearchProducts: builder.query({
      query: ({ search, page = 1, limit = 50 }) => ({
        url: "/search/products",
        params: { search, page, limit },
        method: "GET",
      }),
      providesTags: ["Products"],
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
      query: (body) => ({
        url: "/orders/buy-now",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) => error ? [] : ["Products", "Payments", "Notifications", "Orders", "Cart", "Wishlist"],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useSearchProductsInfiniteQuery,
  useGetSearchProductsQuery,
  useGetProductByIdQuery,
  useGetWorkspaceProductsQuery,
  usePlaceBuyNowOrderMutation,
} = productApi;
