import { api } from "../api/api";

export async function handleAdminProductCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const product = response?.data?.product || response?.data;
    const productId = arg?.productId || product?._id;
    const workspaceId = arg?.workspaceId || product?.workspace?._id || product?.workspace;
    dispatch(api.util.updateQueryData("getWorkspaceProducts", { workspaceId }, (draft) => {
      const rows = draft?.products || draft?.data;
      if (!Array.isArray(rows)) return;
      const index = rows.findIndex((entry) => String(entry._id) === String(productId));
      if (operation === "delete" && index >= 0) rows.splice(index, 1);
      else if (product?._id && index >= 0) rows[index] = { ...rows[index], ...product };
      else if (operation === "create" && product?._id && index < 0) rows.unshift(product);
    }));
    if (product?._id) dispatch(api.util.updateQueryData("getProductById", product._id, (draft) => {
      if (operation === "delete") { if (draft?.data?._id === product._id) draft.data = null; }
      else if (draft?.data) Object.assign(draft.data, product);
    }));
    dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId, page: 1, limit: 50 }, { subscribe: false, forceRefetch: true }));
    dispatch(api.endpoints.getProducts.initiate(undefined, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getPaymentStats) dispatch(api.endpoints.getPaymentStats.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep product and dashboard caches unchanged on failure. */ }
}

export async function handleAdminOrderCacheUpdate(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const order = response?.data?.order || response?.data;
    const workspaceId = order?.workspace?._id || order?.workspace;
    if (order?._id) {
      dispatch(api.util.updateQueryData("getOrderById", order._id, (draft) => { if (draft?.data) draft.data = order; }));
      for (const limit of [20, 100]) dispatch(api.util.updateQueryData("getWorkspaceOrders", { workspaceId, page: 1, limit }, (draft) => {
        const rows = draft?.data;
        if (!Array.isArray(rows)) return;
        const index = rows.findIndex((entry) => String(entry._id) === String(order._id));
        if (index >= 0) rows[index] = order;
      }));
    }
    if (workspaceId) {
      dispatch(api.endpoints.getWorkspaceOrders.initiate({ workspaceId, page: 1, limit: 20 }, { subscribe: false, forceRefetch: true }));
      dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId, page: 1, limit: 50 }, { subscribe: false, forceRefetch: true }));
      dispatch(api.endpoints.getWorkspacePayments.initiate(workspaceId, { subscribe: false, forceRefetch: true }));
    }
    if (api.endpoints.getPaymentStats) dispatch(api.endpoints.getPaymentStats.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep the last confirmed order state. */ }
}

export function handleAdminOrderNotificationUpdate({ dispatch }, workspaceId) {
  if (!workspaceId) return;
  dispatch(api.endpoints.getWorkspaceOrders.initiate({ workspaceId, page: 1, limit: 100 }, { subscribe: false, forceRefetch: true }));
  dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId }, { subscribe: false, forceRefetch: true }));
  dispatch(api.endpoints.getWorkspacePayments.initiate(workspaceId, { subscribe: false, forceRefetch: true }));
  if (api.endpoints.getPaymentStats) dispatch(api.endpoints.getPaymentStats.initiate(undefined, { subscribe: false, forceRefetch: true }));
}
