import { api } from "../api/api";

const updateOrderList = (dispatch, endpoint, args, order, operation) => dispatch(api.util.updateQueryData(endpoint, args, (draft) => {
  if (!Array.isArray(draft?.data)) return;
  const index = draft.data.findIndex((entry) => String(entry._id) === String(order?._id));
  if (operation === "create" && index < 0 && order?._id) draft.data.unshift(order);
  else if (index >= 0 && order?._id) draft.data[index] = order;
}));

export async function handleOrderCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const order = response?.data?.order || response?.data;
    const workspaceId = order?.workspace?._id || order?.workspace;
    const orderId = order?._id || arg?.orderId;
    const pageOne = { page: 1, limit: 100 };

    updateOrderList(dispatch, "getMyOrders", pageOne, order, operation);
    updateOrderList(dispatch, "getMyOrders", { page: 1, limit: 1 }, order, operation);
    if (workspaceId) {
      for (const limit of [20, 100]) updateOrderList(dispatch, "getWorkspaceOrders", { workspaceId, page: 1, limit }, order, operation);
      if (api.endpoints.getWorkspaceOrders) dispatch(api.endpoints.getWorkspaceOrders.initiate({ workspaceId, page: 1, limit: 20 }, { subscribe: false, forceRefetch: true }));
      if (api.endpoints.getWorkspaceProducts) dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId, page: 1, limit: 50 }, { subscribe: false, forceRefetch: true }));
      if (api.endpoints.getWorkspacePayments) dispatch(api.endpoints.getWorkspacePayments.initiate(workspaceId, { subscribe: false, forceRefetch: true }));
    }
    if (orderId) dispatch(api.util.updateQueryData("getOrderById", orderId, (draft) => { if (draft?.data && order?._id) draft.data = order; }));

    const lineItems = order?.items || [];
    for (const line of lineItems) {
      const productId = line.product?._id || line.product;
      const quantity = Number(line.quantity) || 0;
      const adjustStock = (product) => {
        if (!product || !Number.isFinite(Number(product.stock))) return;
        product.stock = Math.max(0, Number(product.stock) + (operation === "cancel" ? quantity : -quantity));
      };
      if (api.endpoints.getProductById) dispatch(api.util.updateQueryData("getProductById", productId, (draft) => adjustStock(draft?.data)));
      for (const args of [{ workspaceId }, { workspaceId, page: 1, limit: 50 }]) {
        if (!workspaceId) continue;
        if (api.endpoints.getWorkspaceProducts) dispatch(api.util.updateQueryData("getWorkspaceProducts", args, (draft) => {
          const rows = draft?.products || draft?.data;
          adjustStock(Array.isArray(rows) ? rows.find((item) => String(item._id) === String(productId)) : null);
        }));
      }
      if (api.endpoints.getProducts) dispatch(api.util.updateQueryData("getProducts", undefined, (draft) => {
        const product = draft?.data?.find((item) => String(item._id) === String(productId));
        adjustStock(product);
      }));
    }
    if (api.endpoints.getCart) dispatch(api.endpoints.getCart.initiate(undefined, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getNotifications) dispatch(api.endpoints.getNotifications.initiate(undefined, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getPaymentStats) dispatch(api.endpoints.getPaymentStats.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Failed mutations must not change cached orders or inventory. */ }
}
