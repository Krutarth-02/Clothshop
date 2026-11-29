import { api } from "../api/api";
import { handleReviewCacheUpdate } from "./review.dispacher";

export const reviewApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProductReviews: builder.query({
      query: ({ productId, page = 1, limit = 10 }) => ({
        url: `/reviews/product/${encodeURIComponent(productId)}`,
        params: { page, limit },
      }),
    }),
    getMyReviews: builder.query({
      query: () => "/reviews/my-reviews",
    }),
    createReview: builder.mutation({
      query: (body) => ({ url: "/reviews", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleReviewCacheUpdate("create", arg, lifecycleApi),
    }),
    deleteMyReview: builder.mutation({
      query: (reviewId) => ({ url: `/reviews/${encodeURIComponent(reviewId)}`, method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleReviewCacheUpdate("delete", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetProductReviewsQuery,
  useGetMyReviewsQuery,
  useCreateReviewMutation,
  useDeleteMyReviewMutation,
} = reviewApi;
