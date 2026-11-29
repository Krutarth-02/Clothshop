import { api } from "../api/api";

export async function handleSuperAdminCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const entity = response?.data?.user || response?.data?.workspace || response?.data?.product || response?.data?.order || response?.data?.review || response?.data;
    const entityId = arg?.userId || arg?.workspaceId || arg?.productId || arg?.orderId || arg?.reviewId || entity?._id;
    const queryArgs = arg?.cacheArgs;
    const endpoint = {
      user: "getPlatformUsers",
      workspace: "getPlatformWorkspaces",
      product: "getPlatformProducts",
      order: "getPlatformOrders",
      review: "getPlatformReviews",
    }[operation];

    if (endpoint && queryArgs) dispatch(api.util.updateQueryData(endpoint, queryArgs, (draft) => {
      const rows = draft?.users || draft?.data || [];
      const index = rows.findIndex((item) => String(item._id) === String(entityId));
      if (index < 0) return;
      if (entity?._id) rows[index] = { ...rows[index], ...entity };
      else if (operation === "user") Object.assign(rows[index], arg.isActive !== undefined ? { isActive: arg.isActive, status: arg.isActive ? "active" : "suspended" } : { role: arg.role });
      else if (operation === "workspace") rows[index].status = arg.status;
      else if (operation === "product") rows[index].isActive = arg.isActive;
      else if (operation === "order") Object.assign(rows[index], { orderStatus: arg.status, trackingNumber: arg.trackingNumber });
      else if (operation === "review") rows[index].isApproved = arg.isApproved;
    }));

    if (endpoint && queryArgs && api.endpoints[endpoint]) dispatch(api.endpoints[endpoint].initiate(queryArgs, { subscribe: false, forceRefetch: true }));
    dispatch(api.endpoints.getSuperAdminDashboard.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep platform caches unchanged on failure. */ }
}
