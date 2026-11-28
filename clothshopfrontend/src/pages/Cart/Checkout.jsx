import { useRef, useState } from "react";
import { useFormik } from "formik";
import {
  Anchor, Badge, Button, Container, Grid, Group, Image, Paper, Radio,
  SimpleGrid, Stack, Stepper, Text, TextInput, ThemeIcon, Title,
} from "@mantine/core";
import { ArrowLeft, Check, Truck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice, productOptions } from "../../components/product/productOptions";
import { useGetProfileQuery } from "../../redux/auth/authApi";
import { useGetProductByIdQuery, usePlaceBuyNowOrderMutation } from "../../redux/auth/productApi";

const addressFields = [
  { name: "fullName", label: "Full name", autoComplete: "name", maxLength: 100 },
  { name: "phone", label: "Mobile number", autoComplete: "tel-national", inputMode: "tel", maxLength: 10 },
  { name: "addressLine", label: "House, street and area", autoComplete: "street-address", maxLength: 300 },
  { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
  { name: "state", label: "State", autoComplete: "address-level1", maxLength: 100 },
  { name: "postalCode", label: "PIN code", autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 },
];
const indiaTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
});

const indiaDate = (value) => new Date(`${value}:00+05:30`);

const validateDetails = (values) => {
  const errors = {};
  for (const { name, label, maxLength } of addressFields) {
    if (!values[name].trim()) errors[name] = `${label} is required.`;
    else if (values[name].trim().length > maxLength) errors[name] = `Use up to ${maxLength} characters.`;
  }
  if (!/^[6-9]\d{9}$/.test(values.phone.trim())) errors.phone = "Enter a 10-digit Indian mobile number.";
  if (!/^[1-9]\d{5}$/.test(values.postalCode.trim())) errors.postalCode = "Enter a valid 6-digit PIN code.";

  const start = indiaDate(values.startAt);
  const end = indiaDate(values.endAt);
  if (!Number.isFinite(start.getTime()) || start <= new Date()) errors.startAt = "Choose a future start time.";
  if (!Number.isFinite(end.getTime()) || end <= start) errors.endAt = "Choose an end time after the start.";
  return errors;
};

const BuyNowCheckout = ({ purchase }) => {
  const { productId, color, size, quantity, requestId } = purchase;
  const { data: profile } = useGetProfileQuery();
  const { currentData, isLoading, isFetching, error: productError, refetch } = useGetProductByIdQuery(
    productId, { refetchOnMountOrArgChange: true },
  );
  const [placeOrder, { isLoading: isPlacing }] = usePlaceBuyNowOrderMutation();
  const [step, setStep] = useState(0);
  const [orderError, setOrderError] = useState("");
  const [retryPayload, setRetryPayload] = useState(null);
  const [order, setOrder] = useState(null);
  const submitting = useRef(false);
  const user = profile?.data;
  const formik = useFormik({
    initialValues: {
      fullName: user?.fullName || "",
      phone: user?.phone || "",
      addressLine: "",
      city: user?.city || "",
      state: "",
      postalCode: "",
      startAt: "",
      endAt: "",
    },
    validate: validateDetails,
    onSubmit: () => {
      setOrderError("");
      setStep(1);
    },
  });
  const product = currentData?.data;
  const pricePaise = Math.round(product?.price * 100);
  const colors = productOptions(product?.color);
  const sizes = productOptions(product?.size);
  const optionsAvailable = (colors.length ? colors.includes(color) : !color) &&
    (sizes.length ? sizes.includes(size) : !size);
  const canOrder = Boolean(product) && optionsAvailable && Number.isInteger(product.stock) &&
    product.stock >= quantity && Number.isSafeInteger(pricePaise * quantity) && pricePaise >= 0;
  const canSubmitOrder = Boolean(retryPayload) || (canOrder && !isFetching);
  const fieldProps = (name) => ({
    ...formik.getFieldProps(name),
    error: formik.touched[name] ? formik.errors[name] : undefined,
  });

  const submitOrder = async () => {
    if (!canSubmitOrder || submitting.current) return;
    submitting.current = true;
    let payload = retryPayload;
    try {
      if (!payload) {
        const errors = await formik.validateForm();
        if (Object.keys(errors).length) {
          setStep(0);
          return;
        }
        const { startAt, endAt, ...shippingAddress } = formik.values;
        payload = {
          productId, color, size, quantity, requestId, shippingAddress,
          paymentMethod: "cod",
          expectedUnitPricePaise: pricePaise,
          delivery: { startAt: indiaDate(startAt).toISOString(), endAt: indiaDate(endAt).toISOString() },
        };
      }

      setOrderError("");
      const response = await placeOrder(payload).unwrap();
      setRetryPayload(null);
      setOrder(response.data);
      setStep(2);
    } catch (error) {
      const status = error?.status;
      const uncertain = typeof status !== "number" || status >= 500 || status === 408;
      const pending = uncertain || (retryPayload && [401, 403, 429].includes(status));
      setRetryPayload(pending ? payload : null);
      setOrderError(pending && payload
        ? "We couldn't verify your order. Retry to check whether it went through."
        : error?.data?.message || "We couldn't confirm your order. Try again.");
      if (error?.status === 409) void refetch();
    } finally {
      submitting.current = false;
    }
  };

  if (!order && !retryPayload && (isLoading || (isFetching && !product))) {
    return <LoadingState label="Checking product availability" />;
  }

  if (!order && !retryPayload && (!product || productError)) {
    return (
      <Container size="sm" py={60}>
        <ErrorAlert title="Unable to load checkout" message="Try again to check this product." onRetry={refetch} />
        <Button component={Link} to="/shop" mt="md">Continue shopping</Button>
      </Container>
    );
  }

  return (
    <Container component="main" size="lg" py={{ base: 32, md: 56 }}>
      <Stack gap="xl">
        <Title order={1} fw={500}>Checkout</Title>
        <Stepper active={step} allowNextStepsSelect={false} size="sm" iconSize={34}>
          <Stepper.Step label="Delivery details" />
          <Stepper.Step label="Payment" />
          <Stepper.Step label="Order confirmed" />
        </Stepper>

        {order ? (
          <Paper withBorder radius="md" p={{ base: 24, md: 48 }}>
            <Stack align="center" ta="center" gap="md" role="status">
              <ThemeIcon size={58} radius="xl" color="green" variant="light"><Check size={28} /></ThemeIcon>
              <Title order={2} fw={500}>Order placed successfully</Title>
              <Text size="sm" c="dimmed">Order reference {order.orderId}</Text>
              <Text>{formatPrice(order.totalAmount)} due on delivery</Text>
              <Text size="sm">Preferred delivery: {indiaTime.formatRange(new Date(order.delivery.startAt), new Date(order.delivery.endAt))} IST</Text>
              <Text size="sm" c="dimmed">Check the notification bell for your order confirmation and reminders.</Text>
              <Button component={Link} to="/shop" color="dark">Continue shopping</Button>
            </Stack>
          </Paper>
        ) : (
          <Grid gutter="lg">
            <Grid.Col span={{ base: 12, md: 8 }}>
              <Paper withBorder radius="md" p={{ base: 18, md: 32 }}>
                {step === 0 ? (
                  <form onSubmit={formik.handleSubmit} noValidate>
                    <Stack gap="lg">
                      <Title order={2} size="h3">Delivery details</Title>
                      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        {addressFields.map(({ name, ...props }) => (
                          <TextInput key={name} {...props} {...fieldProps(name)} required />
                        ))}
                      </SimpleGrid>
                      <Stack gap="xs">
                        <Title order={3} size="h5">Preferred delivery slot</Title>
                        <Text size="sm" c="dimmed">Choose a time window in India Standard Time.</Text>
                        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                          <TextInput label="Start date and time (IST)" type="datetime-local" {...fieldProps("startAt")} required />
                          <TextInput label="End date and time (IST)" type="datetime-local" {...fieldProps("endAt")} required />
                        </SimpleGrid>
                      </Stack>
                      <Button type="submit" color="dark" disabled={!canOrder || isFetching}>Continue to payment</Button>
                    </Stack>
                  </form>
                ) : (
                  <Stack gap="lg">
                    <Title order={2} size="h3">Payment options</Title>
                    <Radio.Group value="cod" aria-label="Payment method">
                      <Stack gap="md">
                        <Radio value="cod" label="Cash on Delivery" description="Pay when your order arrives." />
                        <Radio value="upi" label="UPI" description="Currently unavailable." disabled />
                        <Radio value="card" label="Credit or debit card" description="Currently unavailable." disabled />
                      </Stack>
                    </Radio.Group>
                    <Paper p="md" bg="var(--mantine-color-default-hover)">
                      <Group gap="xs"><Truck size={17} /><Text fw={600}>Deliver to</Text></Group>
                      <Text size="sm" mt="xs">{formik.values.fullName}</Text>
                      <Text size="sm" c="dimmed">
                        {formik.values.addressLine}, {formik.values.city}, {formik.values.state} {formik.values.postalCode}
                      </Text>
                    </Paper>
                    <ErrorAlert message={orderError} />
                    <Group>
                      <Button variant="default" disabled={isPlacing || Boolean(retryPayload)} onClick={() => setStep(0)}>Back</Button>
                      <Button color="dark" loading={isPlacing} disabled={!canSubmitOrder} onClick={submitOrder}>
                        {retryPayload ? "Retry order" : "Place order"}
                      </Button>
                    </Group>
                  </Stack>
                )}
              </Paper>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 4 }}>
              <Paper withBorder radius="md" p="lg">
                <Stack gap="md">
                  <Title order={2} size="h4">Order summary</Title>
                  <Group wrap="nowrap" align="flex-start">
                    {product?.image && <Image src={product.image} alt={product.name} w={52} h={66} radius="sm" />}
                    <Stack gap={4}>
                      <Text fw={600}>{product?.name || "Selected product"}</Text>
                      <Text size="sm" c="dimmed">{[color, size, `Qty ${quantity}`].filter(Boolean).join(" · ")}</Text>
                    </Stack>
                  </Group>
                  <Group justify="space-between"><Text>Total</Text><Text fw={700}>{formatPrice((retryPayload?.expectedUnitPricePaise ?? pricePaise) * quantity / 100)}</Text></Group>
                  {!canOrder && !retryPayload && <Badge color="red" variant="light">Selection unavailable</Badge>}
                  <Anchor component={Link} to={`/product/${productId}`} size="sm">
                    <Group gap={6}><ArrowLeft size={13} />Back to product</Group>
                  </Anchor>
                </Stack>
              </Paper>
            </Grid.Col>
          </Grid>
        )}
      </Stack>
    </Container>
  );
};

const Checkout = () => {
  const { state } = useLocation();
  const purchase = state?.purchase;
  if (purchase && typeof purchase.productId === "string" && /^[a-f\d]{24}$/i.test(purchase.productId) &&
      Number.isInteger(purchase.quantity) && purchase.quantity >= 1 && purchase.quantity <= 100 &&
      typeof purchase.requestId === "string") {
    return <BuyNowCheckout key={purchase.requestId} purchase={purchase} />;
  }
  return (
    <Container py={70}>
      <Stack align="center">
        <Title order={1} size={30}>Choose a product to buy</Title>
        <Button component={Link} to="/shop">Explore the collection</Button>
      </Stack>
    </Container>
  );
};

export default Checkout;
