import { api } from "../api/api";
import { handleAddressCacheUpdate } from "./address.dispacher";

export const addressApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSavedAddresses: builder.query({
      query: () => "/user/addresses",
    }),
    createSavedAddress: builder.mutation({
      query: (body) => ({ url: "/user/addresses", method: "POST", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAddressCacheUpdate("create", arg, lifecycleApi),
    }),
    updateSavedAddress: builder.mutation({
      query: ({ addressId, ...body }) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}`, method: "PUT", body }),
      onQueryStarted: (arg, lifecycleApi) => handleAddressCacheUpdate("update", arg, lifecycleApi),
    }),
    setDefaultSavedAddress: builder.mutation({
      query: (addressId) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}/default`, method: "PATCH" }),
      onQueryStarted: (arg, lifecycleApi) => handleAddressCacheUpdate("default", arg, lifecycleApi),
    }),
    deleteSavedAddress: builder.mutation({
      query: (addressId) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}`, method: "DELETE" }),
      onQueryStarted: (arg, lifecycleApi) => handleAddressCacheUpdate("delete", arg, lifecycleApi),
    }),
  }),
});

export const {
  useGetSavedAddressesQuery,
  useCreateSavedAddressMutation,
  useUpdateSavedAddressMutation,
  useSetDefaultSavedAddressMutation,
  useDeleteSavedAddressMutation,
} = addressApi;
