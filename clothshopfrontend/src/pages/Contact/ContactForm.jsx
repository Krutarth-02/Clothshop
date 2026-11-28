import { useState } from "react";
import { useFormik } from "formik";
import { Alert, Anchor, Button, Group, Paper, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { Check, Send } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useSendContactMessageMutation } from "../../redux/auth/contactApi";

const emptyForm = { name: "", email: "", subject: "", message: "" };

const ContactForm = () => {
  const [success, setSuccess] = useState(false);
  const [failure, setFailure] = useState("");
  const [sendMessage, { isLoading }] = useSendContactMessageMutation();
  const formik = useFormik({
    initialValues: emptyForm,
    validate: (values) => {
      const errors = {};
      if (values.name.trim().length < 2) errors.name = "Enter your full name.";
      if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
      if (values.subject.trim().length < 3) errors.subject = "Add a short subject.";
      if (values.message.trim().length < 10) errors.message = "Please include at least 10 characters.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      setSuccess(false);
      setFailure("");
      const body = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
      try {
        await sendMessage(body).unwrap();
        actions.resetForm();
        setSuccess(true);
        toast.success("Your message has been sent.");
      } catch (error) {
        actions.setErrors(error?.data?.errors || {});
        setFailure(error?.data?.message || "Unable to send your message. Check your connection and try again.");
      }
    },
  });
  const field = (name) => ({ ...formik.getFieldProps(name), error: formik.touched[name] && formik.errors[name], disabled: isLoading });

  return <Paper withBorder radius="md" p={{ base: 20, sm: 28 }}>
    <Stack gap="lg">
      <Stack gap={6}><Title order={2} fw={500} size={26}>Send us a message</Title><Text size="sm" c="dimmed">Have a product question or need help with your account? Tell us how we can help.</Text></Stack>
      {success && <Alert color="teal" icon={<Check size={18} />} title="Message sent" role="status">Thank you for getting in touch. Keep an eye on your email for a reply.</Alert>}
      {failure && <Alert color="red" title="Message not sent" role="alert">{failure}</Alert>}
      <form onSubmit={formik.handleSubmit} noValidate aria-busy={isLoading}>
        <Stack gap="md">
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Full name" autoComplete="name" required minLength={2} maxLength={80} {...field("name")} />
            <TextInput label="Email address" type="email" autoComplete="email" required maxLength={254} {...field("email")} />
          </SimpleGrid>
          <TextInput label="Subject" required minLength={3} maxLength={120} placeholder="What would you like help with?" {...field("subject")} />
          <Textarea label="Message" required minLength={10} maxLength={5000} minRows={5} autosize maxRows={10} placeholder="Tell us about your question. For a purchase query, include the reference number." {...field("message")} />
          <Group justify="space-between"><Text size="xs" c="dimmed">Please don't include passwords, OTPs or card details.</Text><Text size="xs" c="dimmed">{formik.values.message.length}/5000</Text></Group>
          <Text size="xs" c="dimmed">We'll use your name, email and message to respond to your enquiry. Read our <Anchor component={Link} to="/privacy" size="xs">privacy information</Anchor>.</Text>
          <Button type="submit" color="dark" loading={isLoading || formik.isSubmitting} leftSection={<Send size={16} />} style={{ alignSelf: "flex-start" }}>Send message</Button>
        </Stack>
      </form>
    </Stack>
  </Paper>;
};

export default ContactForm;
