import { api } from "../../redux/api/api";

// Admin delivery endpoints (rider management, deliveries, assignment).
const deliveryApi = api.enhanceEndpoints({ addTagTypes: ["DeliveryBoys", "Deliveries"] });

export const adminDeliveryApi = deliveryApi.injectEndpoints({
  endpoints: (builder) => ({
    getDeliveryBoys: builder.query({
      query: (params = {}) => ({ url: "/delivery-boys", params }),
      providesTags: ["DeliveryBoys"],
    }),
    createDeliveryBoy: builder.mutation({
      query: (body) => ({ url: "/delivery-boys", method: "POST", body }),
      invalidatesTags: ["DeliveryBoys"],
    }),
    updateDeliveryBoy: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/delivery-boys/${encodeURIComponent(id)}`, method: "PUT", body }),
      invalidatesTags: ["DeliveryBoys"],
    }),
    deleteDeliveryBoy: builder.mutation({
      query: (id) => ({ url: `/delivery-boys/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["DeliveryBoys", "Deliveries"],
    }),
    updateRiderAvailability: builder.mutation({
      query: ({ id, availability }) => ({ url: `/delivery-boys/${encodeURIComponent(id)}/availability`, method: "PATCH", body: { availability } }),
      invalidatesTags: ["DeliveryBoys"],
    }),
    getAdminDeliveries: builder.query({
      query: (params = {}) => ({ url: "/deliveries", params }),
      providesTags: ["Deliveries"],
    }),
    assignDelivery: builder.mutation({
      query: ({ workspaceId, ...body }) => ({ url: "/deliveries/assign", method: "POST", body, ...(workspaceId ? { params: { workspaceId } } : {}) }),
      invalidatesTags: ["Deliveries", "DeliveryBoys"],
    }),
  }),
});

export const {
  useGetDeliveryBoysQuery,
  useCreateDeliveryBoyMutation,
  useUpdateDeliveryBoyMutation,
  useDeleteDeliveryBoyMutation,
  useUpdateRiderAvailabilityMutation,
  useGetAdminDeliveriesQuery,
  useAssignDeliveryMutation,
} = adminDeliveryApi;
