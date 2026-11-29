import { api } from "../api/api";

const applyAddresses = (draft, operation, addressId, value) => {
  if (!draft || !Array.isArray(draft.data)) return;
  if (Array.isArray(value)) {
    draft.data = value;
    return;
  }
  if (!value?._id) return;
  if (operation === "create") draft.data.unshift(value);
  else if (operation === "delete") draft.data = draft.data.filter((address) => String(address._id) !== String(addressId));
  else if (operation === "default") {
    draft.data.forEach((address) => { address.isDefault = String(address._id) === String(addressId); });
  } else {
    const index = draft.data.findIndex((address) => String(address._id) === String(addressId));
    if (index >= 0) draft.data[index] = value;
  }
};

export const handleAddressCacheUpdate = async (operation, arg, { dispatch, queryFulfilled }) => {
  try {
    const { data: response } = await queryFulfilled;
    const addressId = typeof arg === "string" ? arg : arg?.addressId;
    const address = response?.data;
    dispatch(api.util.updateQueryData("getSavedAddresses", undefined, (draft) => applyAddresses(draft, operation, addressId, address)));
    dispatch(api.util.updateQueryData("getProfile", undefined, (draft) => {
      if (!Array.isArray(draft?.data?.addresses)) return;
      const profileDraft = { data: draft.data.addresses };
      applyAddresses(profileDraft, operation, addressId, address);
      draft.data.addresses = profileDraft.data;
    }));
  } catch {
    // Keep the last server-confirmed address cache on mutation failure.
  }
};
