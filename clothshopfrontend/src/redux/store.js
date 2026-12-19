import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api/api";
import "./auth/authApi";
import "./auth/productApi";
import "./auth/notificationApi";
import "./auth/cartApi";
import "./auth/wishlistApi";
import "./auth/workspaceApi";
import "./auth/superAdminApi";
import "./auth/aiApi";

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});
