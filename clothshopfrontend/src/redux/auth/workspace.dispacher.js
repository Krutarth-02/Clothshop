import { api } from "../api/api";

export async function handleWorkspaceCacheUpdate(operation, arg, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const workspace = response?.data?.workspace || response?.data;
    if (!workspace?._id) return;
    dispatch(api.util.updateQueryData("getMyWorkspaces", undefined, (draft) => {
      const list = draft?.workspaces || draft?.data;
      if (!Array.isArray(list)) return;
      const index = list.findIndex((item) => String(item._id) === String(workspace._id));
      if (operation === "create" && index < 0) list.push(workspace);
      else if (operation === "update" && index >= 0) list[index] = workspace;
    }));
    dispatch(api.endpoints.getMyWorkspaces.initiate(undefined, { subscribe: false, forceRefetch: true }));
    dispatch(api.util.updateQueryData("getPlatformWorkspaces", { page: 1, limit: 10, status: "" }, (draft) => {
      const list = draft?.data || draft?.workspaces;
      if (!Array.isArray(list)) return;
      const index = list.findIndex((item) => String(item._id) === String(workspace._id));
      if (index >= 0) list[index] = workspace;
    }));
    if (api.endpoints.getPlatformWorkspaces) dispatch(api.endpoints.getPlatformWorkspaces.initiate({ page: 1, limit: 10, status: "" }, { subscribe: false, forceRefetch: true }));
    if (api.endpoints.getSuperAdminDashboard) dispatch(api.endpoints.getSuperAdminDashboard.initiate(undefined, { subscribe: false, forceRefetch: true }));
  } catch { /* Keep existing workspace cache on failure. */ }
}
