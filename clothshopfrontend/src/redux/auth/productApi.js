import { api } from "../api/api";
import { handleBuyNowCacheUpdate, handleGetProductById } from "./product.dispacher";
import "./cartApi";
import "./wishlistApi";

const searchParams = ({ search, page, limit, workspace, category }) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (page != null) params.set("page", String(page));
  if (limit != null) params.set("limit", String(limit));
  if (workspace) params.set("workspace", workspace);
  if (category) params.set("category", category);
  return params;
};

export const productApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSearchProducts: builder.query({
      query: ({ search, page = 1, limit = 50, workspace, category }) => ({
        url: "/search/products",
        params: searchParams({ search, page, limit, workspace, category }),
        method: "GET",
      }),
    }),
    getProducts: builder.query({
      query: (params) => ({
        url: "/products",
        params,
        method: "GET",
      }),
    }),
    getProductById: builder.query({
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
        params: { page, limit, search },
      }),
    }),
    placeBuyNowOrder: builder.mutation({
      query: (body) => ({
        url: "/orders/buy-now",
        method: "POST",
        body,
      }),
      onQueryStarted: (arg, lifecycleApi) => handleBuyNowCacheUpdate(arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetSearchProductsQuery,
  useGetProductByIdQuery,
  useGetWorkspaceProductsQuery,
  usePlaceBuyNowOrderMutation,
} = productApi;
