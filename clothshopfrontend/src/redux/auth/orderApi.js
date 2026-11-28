import { api } from "../api/api";

export const orderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyOrders: builder.query({
      query: (params = {}) => ({ url: "/orders/my-orders", params }),
      providesTags: ["Orders"],
    }),
    createCartOrder: builder.mutation({
      query: (body) => ({ url: "/orders", method: "POST", body }),
      invalidatesTags: ["Cart", "Orders", "Payments", "Products"],
    }),
  }),
});

export const { useGetMyOrdersQuery, useCreateCartOrderMutation } = orderApi;
