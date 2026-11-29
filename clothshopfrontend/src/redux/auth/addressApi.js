import { api } from "../api/api";

export const addressApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSavedAddresses: builder.query({
      query: () => "/user/addresses",
      providesTags: ["Addresses"],
    }),
    createSavedAddress: builder.mutation({
      query: (body) => ({ url: "/user/addresses", method: "POST", body }),
      invalidatesTags: ["Addresses", "Profile"],
    }),
    updateSavedAddress: builder.mutation({
      query: ({ addressId, ...body }) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}`, method: "PUT", body }),
      invalidatesTags: ["Addresses", "Profile"],
    }),
    setDefaultSavedAddress: builder.mutation({
      query: (addressId) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}/default`, method: "PATCH" }),
      invalidatesTags: ["Addresses", "Profile"],
    }),
    deleteSavedAddress: builder.mutation({
      query: (addressId) => ({ url: `/user/addresses/${encodeURIComponent(addressId)}`, method: "DELETE" }),
      invalidatesTags: ["Addresses", "Profile"],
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
