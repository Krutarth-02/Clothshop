import { api } from "../api/api";

const mergeProduct = (draft, product) => {
  if (draft?.data && product?._id && String(draft.data._id) === String(product._id)) Object.assign(draft.data, product);
};

export async function handleGetProductById(id, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const product = response?.data;
    if (!product?._id || String(product._id) !== String(id)) return;
    dispatch(api.util.updateQueryData("getProducts", undefined, (draft) => {
      if (!Array.isArray(draft?.data)) return;
      const cached = draft.data.find((item) => String(item._id) === String(id));
      if (cached) Object.assign(cached, product);
    }));
    dispatch(api.util.updateQueryData("getProductById", id, (draft) => mergeProduct(draft, product)));
  } catch { /* Keep existing product caches if the detail request fails. */ }
}

export async function handleBuyNowCacheUpdate(arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const order = response?.data?.order;
    const productId = String(arg?.productId || order?.items?.[0]?.product?._id || order?.items?.[0]?.product || "");
    const quantity = Number(arg?.quantity || order?.items?.[0]?.quantity || 1);
    if (order?._id) {
      dispatch(api.util.updateQueryData("getMyOrders", undefined, (draft) => {
        if (!Array.isArray(draft?.data) || draft.data.some((item) => String(item._id) === String(order._id))) return;
        draft.data.unshift(order);
      }));
      dispatch(api.util.updateQueryData("getProductById", productId, (draft) => {
        if (draft?.data && Number.isFinite(Number(draft.data.stock))) draft.data.stock = Math.max(0, Number(draft.data.stock) - quantity);
      }));
      dispatch(api.util.updateQueryData("getProducts", undefined, (draft) => {
        const product = draft?.data?.find((item) => String(item._id) === productId);
        if (product && Number.isFinite(Number(product.stock))) product.stock = Math.max(0, Number(product.stock) - quantity);
      }));
      const workspaceId = order.workspace?._id || order.workspace;
      if (workspaceId) {
        if (api.endpoints.getWorkspaceOrders) dispatch(api.endpoints.getWorkspaceOrders.initiate({ workspaceId }, { subscribe: false, forceRefetch: true }));
        if (api.endpoints.getWorkspaceProducts) dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId }, { subscribe: false, forceRefetch: true }));
      }
    }
    dispatch(api.endpoints.getProductById.initiate(productId, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getCart) dispatch(api.endpoints.getCart.initiate(undefined, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getNotifications) dispatch(api.endpoints.getNotifications.initiate(undefined, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getPaymentStats) dispatch(api.endpoints.getPaymentStats.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* A failed purchase must not change the cached product or order data. */ }
}
