import { useState } from "react";
import { useFormik } from "formik";
import { Badge, Button, Group, Modal, Paper, SimpleGrid, Stack, Switch, Text, TextInput, Title } from "@mantine/core";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import {
  useCreateSavedAddressMutation,
  useDeleteSavedAddressMutation,
  useGetSavedAddressesQuery,
  useSetDefaultSavedAddressMutation,
  useUpdateSavedAddressMutation,
} from "../../redux/auth/addressApi";

const blankAddress = { label: "Home", fullName: "", phone: "", addressLine: "", city: "", state: "", pincode: "", country: "India", isDefault: false };
const fields = [
  ["label", "Address label", 40], ["fullName", "Full name", 200], ["phone", "Phone number", 30],
  ["addressLine", "House, street and area", 300], ["city", "City", 100], ["state", "State", 100],
  ["pincode", "PIN code", 20], ["country", "Country", 100],
];

export default function AddressBook() {
  const { currentData, isLoading, isError, refetch } = useGetSavedAddressesQuery();
  const [createAddress, { isLoading: creating }] = useCreateSavedAddressMutation();
  const [updateAddress, { isLoading: updating }] = useUpdateSavedAddressMutation();
  const [setDefaultAddress] = useSetDefaultSavedAddressMutation();
  const [deleteAddress, { isLoading: deleting }] = useDeleteSavedAddressMutation();
  const [editing, setEditing] = useState(null);
  const [removeCandidate, setRemoveCandidate] = useState(null);
  const addresses = Array.isArray(currentData?.data) ? currentData.data : [];
  const form = useFormik({
    enableReinitialize: true,
    initialValues: editing?._id ? { ...blankAddress, ...editing } : blankAddress,
    validate: (values) => {
      const errors = {};
      for (const [name, label] of fields) if (!String(values[name] || "").trim()) errors[name] = `${label} is required.`;
      if (values.phone && !/^\+?[0-9 ()-]{7,20}$/.test(values.phone.trim())) errors.phone = "Enter a valid phone number.";
      if (values.pincode && values.pincode.trim().length < 4) errors.pincode = "Enter a valid postal code.";
      return errors;
    },
    onSubmit: async (values) => {
      try {
        if (editing?._id) await updateAddress({ addressId: editing._id, ...values }).unwrap();
        else await createAddress(values).unwrap();
        toast.success(editing?._id ? "Address updated." : "Address saved.");
        setEditing(null);
      } catch (error) { toast.error(error?.data?.message || "Unable to save this address."); }
    },
  });
  const remove = async () => {
    if (!removeCandidate?._id) return;
    try { await deleteAddress(removeCandidate._id).unwrap(); toast.success("Address removed."); setRemoveCandidate(null); }
    catch (error) { toast.error(error?.data?.message || "Unable to remove this address."); }
  };
  const setDefault = async (address) => {
    try { await setDefaultAddress(address._id).unwrap(); toast.success("Default delivery address updated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update the default address."); }
  };

  return <Stack gap="lg">
    <Group justify="space-between" align="flex-start"><Stack gap={4}><Title order={2} size={26} fw={500}>Saved addresses</Title><Text size="sm" c="dimmed">Manage delivery addresses for faster checkout.</Text></Stack><Button color="dark" leftSection={<Plus size={16} />} onClick={() => setEditing({ ...blankAddress, isDefault: addresses.length === 0 })}>Add address</Button></Group>
    {isError ? <ErrorAlert title="Saved addresses couldn't load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading saved addresses" minHeight={160} /> : addresses.length ? <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">{addresses.map((address) => <Paper key={address._id} withBorder radius="md" p="md"><Stack gap="sm"><Group justify="space-between"><Group gap="xs"><MapPin size={17} /><Text fw={600}>{address.label}</Text></Group>{address.isDefault && <Badge color="teal" variant="light">Default</Badge>}</Group><Text size="sm" fw={500}>{address.fullName}</Text><Text size="sm" c="dimmed">{address.phone}<br />{address.addressLine}<br />{address.city}, {address.state} {address.pincode}<br />{address.country}</Text><Group gap="xs" mt="xs"><Button size="xs" variant="default" leftSection={<Pencil size={14} />} onClick={() => setEditing(address)}>Edit</Button>{!address.isDefault && <Button size="xs" variant="subtle" leftSection={<Star size={14} />} onClick={() => setDefault(address)}>Set default</Button>}<Button size="xs" variant="subtle" color="red" leftSection={<Trash2 size={14} />} onClick={() => setRemoveCandidate(address)}>Remove</Button></Group></Stack></Paper>)}</SimpleGrid> : <Paper withBorder radius="md" p="xl"><Stack align="center" ta="center" gap="sm"><MapPin size={28} color="#777" /><Text fw={600}>No saved addresses</Text><Text size="sm" c="dimmed">Add your first delivery address to reuse it at checkout.</Text><Button color="dark" onClick={() => setEditing({ ...blankAddress, isDefault: true })}>Add an address</Button></Stack></Paper>}
    <Modal opened={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? "Edit address" : "Add address"} centered size="lg"><form onSubmit={form.handleSubmit}><Stack gap="md"><SimpleGrid cols={{ base: 1, sm: 2 }}>{fields.map(([name, label, maxLength]) => <TextInput key={name} label={label} maxLength={maxLength} required={name !== "label"} {...form.getFieldProps(name)} error={form.touched[name] && form.errors[name]} />)}</SimpleGrid><Switch label="Make this my default delivery address" checked={form.values.isDefault} onChange={(event) => form.setFieldValue("isDefault", event.currentTarget.checked)} /><Group justify="flex-end"><Button type="button" variant="default" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" color="dark" loading={creating || updating}>Save address</Button></Group></Stack></form></Modal>
    <Modal opened={Boolean(removeCandidate)} onClose={() => setRemoveCandidate(null)} title="Remove this address?" centered><Stack gap="md"><Text size="sm" c="dimmed">{removeCandidate?.label} will be removed from your saved addresses.</Text><Group justify="flex-end"><Button variant="default" onClick={() => setRemoveCandidate(null)}>Keep address</Button><Button color="red" loading={deleting} onClick={remove}>Remove address</Button></Group></Stack></Modal>
  </Stack>;
}
