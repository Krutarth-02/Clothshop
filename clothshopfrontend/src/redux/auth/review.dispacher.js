import { api } from "../api/api";

const patchReviewList = (dispatch, endpoint, args, operation, reviewId, review) => dispatch(api.util.updateQueryData(endpoint, args, (draft) => {
  const rows = Array.isArray(draft?.data) ? draft.data : Array.isArray(draft?.reviews) ? draft.reviews : null;
  if (!rows) return;
  const index = rows.findIndex((item) => String(item._id) === String(reviewId));
  if (operation === "delete" && index >= 0) rows.splice(index, 1);
  else if (review?._id && index >= 0) rows[index] = review;
  else if (operation === "create" && review?._id && index < 0) rows.unshift(review);
}));

export async function handleReviewCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const review = response?.data?.review || response?.data;
    const reviewId = arg?.reviewId || review?._id || arg;
    const productId = arg?.productId || review?.product?._id || review?.product;
    patchReviewList(dispatch, "getMyReviews", undefined, operation, reviewId, review);
    patchReviewList(dispatch, "getProductReviews", { productId, page: 1, limit: 10 }, operation, reviewId, review);
    const workspaceId = review?.workspace?._id || review?.workspace;
    if (workspaceId) dispatch(api.endpoints.getWorkspaceReviews.initiate(workspaceId, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getPlatformReviews) dispatch(api.endpoints.getPlatformReviews.initiate({ status: "" }, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep cached reviews unchanged on mutation failure. */ }
}
