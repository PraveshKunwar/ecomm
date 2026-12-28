import { Product } from "@/src/types";
import { PRODUCTS_SERVICE_URL } from "@/src/utils/constants";

/** Full URL of a product's primary image, or null if it has none. */
export const productImageUrl = (product: Product): string | null => {
  const image =
    product.images?.find((img) => img.is_primary) || product.images?.[0];
  return image
    ? `${PRODUCTS_SERVICE_URL.replace(/\/$/, "")}${image.url}`
    : null;
};
