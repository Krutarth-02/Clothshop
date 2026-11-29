import { api } from "../api/api";

const profileFields = ["fullName", "email", "phone", "city", "country", "rememberMe", "image"];

export async function handleUpdateProfile(profile, { dispatch, queryFulfilled }) {
  const patch = dispatch(
    api.util.updateQueryData("getProfile", undefined, (draft) => {
      if (!draft?.data) return;
      for (const field of profileFields) {
        if (Object.hasOwn(profile || {}, field)) draft.data[field] = profile[field];
      }
    }),
  );
  try {
    const { data: response } = await queryFulfilled;
    if (!response?.data?._id) {
      patch.undo();
      return;
    }
    dispatch(api.util.updateQueryData("getProfile", undefined, (draft) => {
      if (!draft?.data || draft.data._id !== response?.data?._id) return;
      for (const field of profileFields) {
        if (Object.hasOwn(response.data, field)) draft.data[field] = response.data[field];
      }
    }));
  } catch {
    patch.undo();
  }
}

export async function handleProfileImageCacheUpdate(operation, { dispatch, queryFulfilled }) {
  try {
    const { data: response } = await queryFulfilled;
    const image = operation === "remove" ? "" : response?.data?.image;
    dispatch(api.util.updateQueryData("getProfile", undefined, (draft) => {
      if (draft?.data && image !== undefined) draft.data.image = image;
    }));
  } catch { /* Keep the last server-confirmed profile image. */ }
}
