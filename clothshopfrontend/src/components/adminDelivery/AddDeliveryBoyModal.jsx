import { useFormik } from "formik";
import { Button, Group, Modal, Select, Stack, TextInput } from "@mantine/core";
import toast from "react-hot-toast";
import { useCreateDeliveryBoyMutation } from "../../features/adminDelivery/adminDeliveryApi";

const vehicles = ["bike", "scooter", "bicycle", "three_wheeler", "four_wheeler", "other"].map((value) => ({ value, label: value.replaceAll("_", " ") }));

export default function AddDeliveryBoyModal({ opened, onClose }) {
  const [createRider, { isLoading }] = useCreateDeliveryBoyMutation();
  const formik = useFormik({
    initialValues: { fullName: "", email: "", phone: "", password: "", employeeId: "", vehicleType: "bike", vehicleNumber: "", licenseNumber: "", licenseExpiry: "" },
    validate: (v) => ({
      ...(v.fullName.trim().length >= 2 ? {} : { fullName: "Enter the rider's name." }),
      ...(/^\S+@\S+\.\S+$/.test(v.email.trim()) ? {} : { email: "Enter a valid email." }),
      ...(/^[6-9]\d{9}$/.test(v.phone.trim()) ? {} : { phone: "Enter a 10-digit Indian mobile number." }),
      ...(v.password.length >= 8 ? {} : { password: "At least 8 characters." }),
      ...(v.vehicleNumber.trim() ? {} : { vehicleNumber: "Vehicle number is required." }),
    }),
    onSubmit: async (v) => {
      try {
        await createRider({
          fullName: v.fullName.trim(), email: v.email.trim(), phone: v.phone.trim(), password: v.password, employeeId: v.employeeId.trim() || undefined,
          vehicle: { type: v.vehicleType, number: v.vehicleNumber.trim() },
          drivingLicense: { number: v.licenseNumber.trim() || undefined, expiryDate: v.licenseExpiry || undefined },
        }).unwrap();
        toast.success("Delivery boy added.");
        formik.resetForm();
        onClose();
      } catch (error) { toast.error(error?.data?.message || "Could not add the delivery boy."); }
    },
  });
  const field = (name) => ({ name, value: formik.values[name], onChange: formik.handleChange, onBlur: formik.handleBlur, error: formik.touched[name] && formik.errors[name] });
  return <Modal opened={opened} onClose={onClose} title="Add delivery boy" centered radius="lg">
    <form onSubmit={formik.handleSubmit} noValidate><Stack gap="sm">
      <TextInput label="Full name" {...field("fullName")} required />
      <Group grow align="flex-start"><TextInput label="Email (login)" {...field("email")} required /><TextInput label="Mobile number" maxLength={10} {...field("phone")} required /></Group>
      <TextInput label="Password" description="The rider signs in with this email and password." type="password" autoComplete="new-password" {...field("password")} required />
      <TextInput label="Employee ID" {...field("employeeId")} />
      <Group grow align="flex-start"><Select label="Vehicle" data={vehicles} allowDeselect={false} value={formik.values.vehicleType} onChange={(value) => formik.setFieldValue("vehicleType", value)} /><TextInput label="Vehicle number" {...field("vehicleNumber")} required /></Group>
      <Group grow align="flex-start"><TextInput label="Licence number" {...field("licenseNumber")} /><TextInput label="Licence expiry" type="date" {...field("licenseExpiry")} /></Group>
      <Group justify="flex-end" mt="xs"><Button variant="default" onClick={onClose}>Cancel</Button><Button type="submit" loading={isLoading}>Add rider</Button></Group>
    </Stack></form>
  </Modal>;
}
