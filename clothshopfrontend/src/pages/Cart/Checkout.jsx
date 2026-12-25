import { useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import {
  Anchor, Badge, Button, Checkbox, Container, Grid, Group, Image, Paper, Radio,
  SimpleGrid, Stack, Stepper, Text, TextInput, ThemeIcon, Title,
} from "@mantine/core";
import { ArrowLeft, Check, Truck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import OrderCelebration from "../../components/common/OrderCelebration";
import { formatPrice, productOptions } from "../../components/product/productOptions";
import { useGetProfileQuery } from "../../redux/auth/authApi";
import { useCreateSavedAddressMutation } from "../../redux/auth/addressApi";
import { useCreateStripeSessionMutation } from "../../redux/auth/stripeApi";
import { useGetProductByIdQuery, usePlaceBuyNowOrderMutation } from "../../redux/auth/productApi";
import { useGetCartQuery } from "../../redux/auth/cartApi";
import { useCreateCartOrderMutation, useGetMyOrdersQuery } from "../../redux/auth/orderApi";

const addressFields = [
  { name: "fullName", label: "Full name", autoComplete: "name", maxLength: 100 },
  { name: "phone", label: "Mobile number", autoComplete: "tel-national", inputMode: "tel", maxLength: 10 },
  { name: "addressLine", label: "House, street and area", autoComplete: "street-address", maxLength: 300 },
  { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
  { name: "state", label: "State", autoComplete: "address-level1", maxLength: 100 },
  { name: "pincode", label: "PIN code", autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 },
];
const validateDetails = (values) => {
  const errors = {};
  for (const { name, label, maxLength } of addressFields) {
    if (!values[name].trim()) errors[name] = `${label} is required.`;
    else if (values[name].trim().length > maxLength) errors[name] = `Use up to ${maxLength} characters.`;
  }
  if (!/^[6-9]\d{9}$/.test(values.phone.trim())) errors.phone = "Enter a 10-digit Indian mobile number.";
  if (!/^[1-9]\d{5}$/.test(values.pincode.trim())) errors.pincode = "Enter a valid 6-digit PIN code.";
  return errors;
};
export default function Checkout() {
  const { state } = useLocation();
  const purchase = state?.purchase;
  const isBuyNow = Boolean(purchase?.productId);
  const { currentData: profileResponse, isLoading: profileLoading } = useGetProfileQuery();
  // WhatsApp order updates: starts from what the customer chose last time, nothing is pre-ticked for new customers.
  const [whatsappChoice, setWhatsappChoice] = useState(null);
  const whatsappOptIn = whatsappChoice ?? Boolean(profileResponse?.data?.whatsappOptIn);
  const { currentData: orderResponse, isLoading: ordersLoading } = useGetMyOrdersQuery({ page: 1, limit: 1 });
  const { currentData: cartResponse, isLoading: cartLoading, isError: cartError, refetch: refetchCart } = useGetCartQuery(undefined, { skip: isBuyNow });
  const { currentData: productResponse, isLoading: productLoading, isError: productError, refetch: refetchProduct } = useGetProductByIdQuery(
    purchase?.productId, { skip: !isBuyNow, refetchOnMountOrArgChange: true },
  );
  const navigate = useNavigate();
  const [createStripeSession] = useCreateStripeSessionMutation();
  const [payMethod, setPayMethod] = useState("STRIPE");
  const [createSavedAddress] = useCreateSavedAddressMutation();
  const [placeBuyNowOrder, { isLoading: buyingNow }] = usePlaceBuyNowOrderMutation();
  const [createCartOrder, { isLoading: orderingCart }] = useCreateCartOrderMutation();
  const [step, setStep] = useState(0);
  const [orders, setOrders] = useState([]);
  const [orderError, setOrderError] = useState("");
  const submitting = useRef(false);
  const user = profileResponse?.data;
  const savedAddresses = Array.isArray(user?.addresses) ? user.addresses : [];
  const defaultAddress = savedAddresses.find((address) => address.isDefault) || savedAddresses[0] || {};
  const lastAddress = orderResponse?.data?.[0]?.shippingAddress || {};
  const cart = cartResponse?.cart;
  const cartItems = cart?.items || [];
  const product = productResponse?.data;
  const colors = productOptions(product?.color);
  const sizes = productOptions(product?.size);
  const canBuyNow = isBuyNow && Boolean(product) &&
    (colors.length ? colors.includes(purchase.color) : !purchase.color) &&
    (sizes.length ? sizes.includes(purchase.size) : !purchase.size) &&
    Number.isInteger(product?.stock) && Number.isInteger(purchase.quantity) && purchase.quantity > 0 && purchase.quantity <= product.stock;
  const groupedCart = useMemo(() => {
    const groups = new Map();
    for (const item of cartItems) {
      const itemProduct = item.product;
      const id = typeof itemProduct?.workspace === "object" ? itemProduct.workspace?._id : itemProduct?.workspace;
      if (!itemProduct?._id || !id) continue;
      const group = groups.get(String(id)) || [];
      group.push(item);
      groups.set(String(id), group);
    }
    return [...groups.entries()];
  }, [cartItems]);
  const groupedItemCount = groupedCart.reduce((count, [, items]) => count + items.length, 0);
  const total = isBuyNow ? (Number(product?.price) || 0) * (purchase?.quantity || 0) : Number(cart?.totalAmount) || 0;
  // Store the delivery details in the customer's address book (skipping ones already saved) so they are reused next time.
  const saveDeliveryDetails = (values) => {
    const clean = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, String(value).trim()]));
    const same = (a, b) => ["addressLine", "city", "pincode", "phone"].every((key) => String(a?.[key] || "").trim().toLowerCase() === String(b[key] || "").toLowerCase());
    if (savedAddresses.some((address) => same(address, clean))) return;
    createSavedAddress({ ...clean, label: "Home" }).unwrap().catch((error) => console.warn("Could not save delivery details:", error?.data?.message || error?.message));
  };
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      fullName: defaultAddress.fullName || user?.fullName || lastAddress.fullName || "",
      phone: defaultAddress.phone || user?.phone || lastAddress.phone || "",
      addressLine: defaultAddress.addressLine || lastAddress.addressLine || "",
      city: defaultAddress.city || user?.city || lastAddress.city || "",
      state: defaultAddress.state || lastAddress.state || "",
      pincode: defaultAddress.pincode || lastAddress.pincode || "",
      country: defaultAddress.country || lastAddress.country || user?.country || "India",
    },
    validate: validateDetails,
    onSubmit: (values) => { setOrderError(""); setStep(1); saveDeliveryDetails(values); },
  });
  const fieldProps = (name) => ({
    ...formik.getFieldProps(name),
    error: formik.touched[name] ? formik.errors[name] : undefined,
  });
  const submitOrder = async () => {
    if (submitting.current || !formik.isValid) return;
    submitting.current = true;
    setOrderError("");
    const created = [];
    const online = payMethod === "STRIPE";
    const orderPayload = { ...(online ? { paymentMethod: "ONLINE", gateway: "STRIPE" } : { paymentMethod: "COD" }), whatsappOptIn };
    let payOrderIds = null;
    try {
      const shippingAddress = Object.fromEntries(Object.entries(formik.values).map(([key, value]) => [key, value.trim()]));
      if (isBuyNow) {
        if (!canBuyNow) throw new Error("This product selection is no longer available. Return to the product and choose again.");
        const response = await placeBuyNowOrder({ ...purchase, shippingAddress, ...orderPayload }).unwrap();
        created.push(response.data.order);
      } else {
        if (!cartItems.length) throw new Error("Your cart is empty.");
        if (groupedCart.length === 0) throw new Error("The products in your cart are unavailable for checkout.");
        for (const [workspaceId] of groupedCart) {
          const response = await createCartOrder({ workspaceId, shippingAddress, ...orderPayload }).unwrap();
          created.push(response.data.order);
        }
      }
      if (online) payOrderIds = created.map((order) => order._id);
      else { setOrders(created); setStep(2); }
    } catch (error) {
      if (created.length && online) {
        payOrderIds = created.map((order) => order._id);
      } else if (created.length) {
        setOrders(created);
        setOrderError("Some workspace orders were placed, but another order failed. Check your order history before retrying.");
        setStep(2);
      } else {
        setOrderError(error?.data?.message || error.message || "We couldn't place your order. Please try again.");
      }
    } finally {
      submitting.current = false;
    }
    if (payOrderIds) {
      // Orders exist (stock reserved, unpaid). Hand the customer to Stripe Checkout to pay.
      try {
        const response = await createStripeSession({ orderIds: payOrderIds }).unwrap();
        globalThis.location.assign(response.data.url);
      } catch {
        navigate(`/checkout/payment-cancelled?orderIds=${payOrderIds.join(",")}`);
      }
    }
  };
  const isLoading = profileLoading || ordersLoading || (isBuyNow ? productLoading : cartLoading);
  const unavailable = isBuyNow ? !product || productError : cartError;
  const canCheckout = isBuyNow ? canBuyNow : cartItems.length > 0 && groupedCart.length > 0 && groupedItemCount === cartItems.length;
  const busy = buyingNow || orderingCart || submitting.current;

  if (isLoading) return <LoadingState label="Preparing checkout with your saved details" />;
  if (unavailable) return <Container size="sm" py={60}><ErrorAlert title="Checkout data could not load" onRetry={isBuyNow ? refetchProduct : refetchCart} /><Button component={Link} to="/cart" mt="md">Back to cart</Button></Container>;
  if (!isBuyNow && cartItems.length === 0) return <Container size="sm" py={60}><Stack align="center"><Title order={2} size="h3">Your cart is empty</Title><Text c="dimmed">Add a product to your cart before checking out.</Text><Button component={Link} to="/shop" color="dark">Continue shopping</Button></Stack></Container>;

  return (
    <Container component="main" size="lg" py={{ base: 32, md: 56 }}>
      <Stack gap="xl">
        <Title order={1} fw={500}>Checkout</Title>
        <Stepper active={step} allowNextStepsSelect={false} size="sm" iconSize={34}>
          <Stepper.Step label="Delivery details" />
          <Stepper.Step label="Payment" />
          <Stepper.Step label="Order confirmed" />
        </Stepper>
        {step === 2 ? (
          <Paper withBorder radius="md" p={{ base: 24, md: 48 }}>
            <Stack align="center" ta="center" gap="md" role="status">
              {orders.length > 0 && <OrderCelebration />}
              <ThemeIcon size={58} radius="xl" color="green" variant="light"><Check size={28} /></ThemeIcon>
              <Title order={2} fw={500}>{orderError ? "Some orders were placed" : orders.length > 1 ? "Orders placed successfully" : "Order placed successfully"}</Title>
              {orders.map((order) => <Group key={order._id} justify="center"><Text size="sm" c="dimmed">Order {order.orderNumber}</Text><Text>{formatPrice(order.totalAmount)} due on delivery</Text></Group>)}
              {orderError && <Text size="sm" c="orange" role="alert">{orderError}</Text>}
              <Text size="sm" c="dimmed">Your orders are available in your account.</Text>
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
                      {savedAddresses.length > 0 && <Stack gap="xs"><Text size="sm" fw={600}>Use a saved address</Text><SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">{savedAddresses.map((address) => <Paper key={address._id} withBorder p="sm" radius="sm"><Stack gap={6}><Group justify="space-between"><Text size="sm" fw={600}>{address.label}</Text>{address.isDefault && <Badge size="xs" color="teal" variant="light">Default</Badge>}</Group><Text size="xs" c="dimmed" lineClamp={2}>{address.addressLine}, {address.city}, {address.state} {address.pincode}</Text><Button size="compact-xs" variant="subtle" color="dark" onClick={() => formik.setValues({ fullName: address.fullName, phone: address.phone, addressLine: address.addressLine, city: address.city, state: address.state, pincode: address.pincode, country: address.country || "India" })}>Deliver here</Button></Stack></Paper>)}</SimpleGrid></Stack>}
                      <div><Title order={2} size="h3">Delivery details</Title><Text size="sm" c="dimmed" mt={4}>Saved name, phone, and city are filled from your account. Your latest order address is reused when available.</Text></div>
                      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                        {addressFields.map(({ name, ...props }) => <TextInput key={name} {...props} {...fieldProps(name)} required />)}
                      </SimpleGrid>
                      <TextInput label="Country" autoComplete="country-name" maxLength={100} {...fieldProps("country")} required />
                      <Button type="submit" color="dark" disabled={!canCheckout}>Continue to payment</Button>
                    </Stack>
                  </form>
                ) : (
                  <Stack gap="lg">
                    <Title order={2} size="h3">Payment options</Title>
                    <Radio.Group value={payMethod} onChange={setPayMethod} aria-label="Payment method">
                      <Stack gap="md"><Radio value="STRIPE" label="Pay online with Stripe" description="Cards and wallets on Stripe's secure page (test mode: use card 4242 4242 4242 4242)." /></Stack>
                    </Radio.Group>
                    <Checkbox checked={whatsappOptIn} onChange={(event) => setWhatsappChoice(event.currentTarget.checked)}
                      label="Send my order updates on WhatsApp"
                      description={formik.values.phone ? `We'll message ${formik.values.phone} when your order is received. You can change this at any time at checkout.` : "We'll message the phone number from your delivery address."} />
                    <Paper p="md" bg="var(--mantine-color-default-hover)">
                      <Group gap="xs"><Truck size={17} /><Text fw={600}>Deliver to</Text></Group>
                      <Text size="sm" mt="xs">{formik.values.fullName}</Text>
                      <Text size="sm" c="dimmed">{formik.values.addressLine}, {formik.values.city}, {formik.values.state} {formik.values.pincode}, {formik.values.country}</Text>
                    </Paper>
                    <ErrorAlert message={orderError} />
                    <Group><Button variant="default" disabled={busy} onClick={() => setStep(0)}>Back</Button><Button color="dark" loading={buyingNow || orderingCart} disabled={!canCheckout || busy} onClick={() => void submitOrder()}>{payMethod === "STRIPE" ? "Pay with Stripe" : "Place order"}</Button></Group>
                  </Stack>
                )}
              </Paper>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 4 }}>
              <Paper withBorder radius="md" p="lg"><Stack gap="md"><Title order={2} size="h4">Order summary</Title>
                {isBuyNow ? <Group wrap="nowrap" align="flex-start">{product?.image && <Image src={product.image} alt={product.name} w={52} h={66} radius="sm" />}<Stack gap={4}><Text fw={600}>{product?.name}</Text><Text size="sm" c="dimmed">{[purchase.color, purchase.size, `Qty ${purchase.quantity}`].filter(Boolean).join(" · ")}</Text></Stack></Group> :
                  cartItems.map(({ product: item, quantity }) => <Group key={item?._id} justify="space-between" wrap="nowrap"><Text size="sm" lineClamp={1}>{item?.name || "Product"} × {quantity}</Text><Text size="sm">{formatPrice((Number(item?.price) || 0) * quantity)}</Text></Group>)}
                <Group justify="space-between"><Text>Total</Text><Text fw={700}>{formatPrice(total)}</Text></Group>
                {!canCheckout && <Badge color="red" variant="light">Selection unavailable</Badge>}
                {isBuyNow ? <Anchor component={Link} to={`/product/${purchase.productId}`} size="sm"><Group gap={6}><ArrowLeft size={13} />Back to product</Group></Anchor> : <Anchor component={Link} to="/cart" size="sm"><Group gap={6}><ArrowLeft size={13} />Back to cart</Group></Anchor>}
              </Stack></Paper>
            </Grid.Col>
          </Grid>
        )}
      </Stack>
    </Container>
  );
}
