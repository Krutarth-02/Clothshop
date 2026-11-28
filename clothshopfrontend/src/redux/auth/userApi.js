import { api } from "../../app/api";

export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    updateProfilePicture: builder.mutation({
      query: (formData) => ({
        url: "/users/profile/picture",
        method: "PATCH",
        body: formData,
      }),
      invalidatesTags: ["User"],
    }),

    removeProfilePicture: builder.mutation({
      query: () => ({
        url: "/users/profile/picture",
        method: "DELETE",
      }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const {
  useUpdateProfilePictureMutation,
  useRemoveProfilePictureMutation,
} = userApi;
