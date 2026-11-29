import { Avatar, Badge, Box, Divider, Group, Paper, Rating, Skeleton, Stack, Text, Title } from "@mantine/core";
import { useGetProductReviewsQuery } from "../../redux/auth/reviewApi";
import ErrorAlert from "../../components/common/ErrorAlert";

export default function ProductReviews({ productId }) {
  const { currentData, isLoading, isError, refetch } = useGetProductReviewsQuery({ productId, page: 1, limit: 10 }, { skip: !productId });
  const reviews = Array.isArray(currentData?.data) ? currentData.data : [];
  const average = Number(currentData?.rating?.averageRating) || 0;
  const total = Number(currentData?.rating?.totalReviews) || 0;

  return <Box component="section" aria-labelledby="reviews-heading" mt={{ base: 48, md: 72 }} pt={{ base: 28, md: 40 }} style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}>
    <Group justify="space-between" align="flex-end" mb="lg">
      <Stack gap={5}><Title id="reviews-heading" order={2} size="clamp(24px, 3vw, 32px)" fw={500}>Customer reviews</Title><Text size="sm" c="dimmed">Verified feedback from customers who received this product.</Text></Stack>
      {total > 0 && <Group gap="xs"><Rating value={average} fractions={2} readOnly /><Text fw={600}>{average.toFixed(1)}</Text><Text size="sm" c="dimmed">({total})</Text></Group>}
    </Group>
    {isError ? <ErrorAlert title="Reviews couldn't load" message="Try again to load product reviews." onRetry={refetch} /> : isLoading ? <Stack>{[0, 1].map((item) => <Skeleton key={item} h={92} radius="md" />)}</Stack> : reviews.length ? <Stack gap="sm">{reviews.map((review) => {
      const name = review.user?.fullName || "Customer";
      return <Paper key={review._id} withBorder radius="md" p={{ base: "sm", sm: "md" }}>
        <Group align="flex-start" wrap="nowrap">
          <Avatar src={review.user?.image || null} color="gray" radius="xl">{name.slice(0, 1).toUpperCase()}</Avatar>
          <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
            <Group justify="space-between" align="flex-start"><Stack gap={3}><Text size="sm" fw={600}>{name}</Text><Rating value={Number(review.rating) || 0} readOnly size="sm" /></Stack><Text size="xs" c="dimmed">{review.createdAt ? new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}</Text></Group>
            {review.title && <Text size="sm" fw={600}>{review.title}</Text>}
            <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-line" }}>{review.comment}</Text>
            {review.isVerifiedPurchase && <Badge w="fit-content" size="xs" variant="light" color="teal">Verified purchase</Badge>}
          </Stack>
        </Group>
      </Paper>;
    })}</Stack> : <Paper withBorder radius="md" p="lg"><Text size="sm" c="dimmed">No reviews yet. Be the first to share your experience after your order is delivered.</Text></Paper>}
  </Box>;
}
