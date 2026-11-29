import { api } from "../api/api";

export async function handleCategoryCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const category = response?.data;
    const categoryId = arg?.categoryId || category?._id;
    dispatch(api.util.updateQueryData("getWorkspaceCategories", arg?.workspaceId, (draft) => {
      const rows = draft?.data;
      if (!Array.isArray(rows)) return;
      if (operation === "create" && category?._id && !rows.some((item) => String(item._id) === String(category._id))) rows.unshift(category);
      if (operation === "update" && category?._id) {
        const index = rows.findIndex((item) => String(item._id) === String(category._id));
        if (index >= 0) rows[index] = category;
      }
      if (operation === "delete") draft.data = rows.filter((item) => String(item._id) !== String(categoryId));
    }));
    if (operation !== "create" && arg?.workspaceId) {
      dispatch(api.endpoints.getWorkspaceProducts.initiate({ workspaceId: arg.workspaceId, page: 1, limit: 50 }, { subscribe: false, forceRefetch: true }));
      dispatch(api.endpoints.getProducts.initiate(undefined, { subscribe: false, forceRefetch: true }));
    }
  } catch { /* The cached category list remains server-confirmed. */ }
}
