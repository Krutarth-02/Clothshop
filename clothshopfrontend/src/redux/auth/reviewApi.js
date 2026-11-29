import { api } from "../api/api";

export const reviewApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProductReviews: builder.query({
      query: ({ productId, page = 1, limit = 10 }) => ({
        url: `/reviews/product/${encodeURIComponent(productId)}`,
        params: { page, limit },
      }),
      providesTags: (_result, _error, { productId }) => [{ type: "Reviews", id: productId }],
    }),
    getMyReviews: builder.query({
      query: () => "/reviews/my-reviews",
      providesTags: ["Reviews"],
    }),
    createReview: builder.mutation({
      query: (body) => ({ url: "/reviews", method: "POST", body }),
      invalidatesTags: (_result, _error, { productId }) => ["Reviews", { type: "Reviews", id: productId }],
    }),
    deleteMyReview: builder.mutation({
      query: (reviewId) => ({ url: `/reviews/${encodeURIComponent(reviewId)}`, method: "DELETE" }),
      invalidatesTags: ["Reviews"],
    }),
  }),
});

export const {
  useGetProductReviewsQuery,
  useGetMyReviewsQuery,
  useCreateReviewMutation,
  useDeleteMyReviewMutation,
} = reviewApi;
