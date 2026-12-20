import {
  Stack,
  Title,
  Card,
  TextInput,
  Button,
  Loader,
  Center,
} from "@mantine/core";

import { useEffect } from "react";

import { useForm } from "@mantine/form";

import { notifications } from "@mantine/notifications";

import {
  useGetProfileQuery,
  useUpdateProfileMutation,
} from "../../features/deliveryBoy/deliveryBoyApi";

const DeliveryBoyProfile = () => {
  const { data, isLoading } = useGetProfileQuery();

  const [updateProfile, { isLoading: updating }] = useUpdateProfileMutation();

  const profile = data?.deliveryBoy || data?.data;

  const form = useForm({
    initialValues: {
      fullName: "",
      email: "",
      contactNumber: "",
    },
  });

  useEffect(() => {
    if (profile) {
      form.setValues({
        fullName: profile.fullName || "",
        email: profile.email || "",
        contactNumber: profile.contactNumber || "",
      });
    }
  }, [profile?._id]);

  const handleSubmit = async (values) => {
    try {
      await updateProfile(values).unwrap();

      notifications.show({
        title: "Success",
        message: "Profile updated successfully",
        color: "green",
      });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error?.data?.message || "Unable to update profile",
        color: "red",
      });
    }
  };

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  return (
    <Stack gap="lg">
      <Title order={2}>My Profile</Title>

      <Card withBorder padding="lg">
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack>
            <TextInput label="Full Name" {...form.getInputProps("fullName")} />

            <TextInput label="Email" {...form.getInputProps("email")} />

            <TextInput
              label="Contact Number"
              {...form.getInputProps("contactNumber")}
            />

            <Button type="submit" loading={updating}>
              Save Changes
            </Button>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
};

export default DeliveryBoyProfile;
