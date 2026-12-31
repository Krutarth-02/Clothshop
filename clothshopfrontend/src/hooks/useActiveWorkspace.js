import { useSyncExternalStore } from "react";
import { readStorage, writeStorage } from "../redux/api/baseQueryWithAuth";

// The admin's currently selected workspace id, shared across the dashboard and settings pages.
const KEY = "activeWorkspaceId";
const listeners = new Set();

const subscribe = (callback) => {
  listeners.add(callback);
  return () => listeners.delete(callback);
};

export const setActiveWorkspaceId = (id) => {
  writeStorage(KEY, id || "");
  listeners.forEach((callback) => callback());
};

export const useActiveWorkspaceId = () => useSyncExternalStore(subscribe, () => readStorage(KEY, "") || "", () => "");

// Picks the active workspace from a list, falling back to the first one.
export const pickWorkspace = (workspaces, id) => workspaces.find((item) => String(item._id) === String(id)) || workspaces[0];
