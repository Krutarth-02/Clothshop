import { Box, Group, SimpleGrid, Skeleton, Stack } from "@mantine/core";
import ProductCard from "./ProductCard";
import ScrollReveal from "./ScrollReveal";

const ProductGrid = ({
  products = [],
  loading = false,
  placeholderCount = 4,
  onPreview,
  animate = false,
  layout = "grid",
  cardProps,
  ...props
}) => {
  if (layout === "list") {
    const listProps = Object.fromEntries(Object.entries(props).filter(([key]) => !["cols", "spacing", "verticalSpacing"].includes(key)));
    return <Stack gap={props.verticalSpacing || props.spacing || "md"} {...listProps}>
    {loading
      ? Array.from({ length: placeholderCount }, (_, index) => <Group key={index} wrap="nowrap" align="stretch"><Skeleton w={150} h={116} radius="sm" /><Stack flex={1} justify="center"><Skeleton h={14} w="25%" /><Skeleton h={20} w="55%" /><Skeleton h={16} w="20%" /></Stack></Group>)
      : products.map((product) => <ProductCard key={product._id} product={product} onPreview={onPreview} layout="list" {...cardProps} />)}
    </Stack>;
  }
  const Root = animate ? ScrollReveal : SimpleGrid;
  return (
    <Root
      {...(animate && {
        component: SimpleGrid,
        stagger: true,
        animationKey: products.map((product) => product._id).join(","),
      })}
      cols={{ base: 1, xs: 2, md: 3, lg: 4 }}
      spacing={{ base: 16, md: 24 }}
      {...props}
    >
      {loading
        ? Array.from({ length: placeholderCount }, (_, index) => (
            <Box key={index}>
              <Skeleton style={{ aspectRatio: "3 / 4" }} />
              <Skeleton h={16} mt="md" w="75%" />
            </Box>
          ))
        : products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onPreview={onPreview}
              layout={layout}
              {...cardProps}
            />
          ))}
    </Root>
  );
};

export default ProductGrid;
