"use client";

import { motion } from "framer-motion";
import { Product } from "@/src/types";
import { Card, CardContent, CardFooter } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Edit, Trash2, Image as ImageIcon } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { PRODUCTS_SERVICE_URL } from "@/src/utils/constants";

type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

interface ProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onClick: (product: Product) => void;
}

const getStockStatus = (quantity: number): StockStatus => {
  if (quantity === 0) return "out-of-stock";
  if (quantity <= 10) return "low-stock";
  return "in-stock";
};

const getStockBadgeVariant = (status: StockStatus): "default" | "secondary" | "destructive" => {
  switch (status) {
    case "in-stock":
      return "default";
    case "low-stock":
      return "secondary";
    case "out-of-stock":
      return "destructive";
  }
};

const getStockLabel = (status: StockStatus): string => {
  switch (status) {
    case "in-stock":
      return "In Stock";
    case "low-stock":
      return "Low Stock";
    case "out-of-stock":
      return "Out of Stock";
  }
};

export const ProductCard = ({
  product,
  onEdit,
  onDelete,
  onClick,
}: ProductCardProps) => {
  const stockStatus = getStockStatus(product.stock_quantity);
  const badgeVariant = getStockBadgeVariant(stockStatus);
  const stockLabel = getStockLabel(stockStatus);

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(product);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(product);
  };

  const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
  const imageUrl = primaryImage 
    ? `${PRODUCTS_SERVICE_URL.replace(/\/$/, '')}${primaryImage.url}`
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Card
        className="group cursor-pointer overflow-hidden transition-all hover:shadow-lg"
        onClick={() => onClick(product)}
      >
        <div className="relative aspect-square bg-muted overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={primaryImage?.alt_text || product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
            </div>
          )}
          <div className="absolute top-2 right-2">
            <Badge variant={badgeVariant} className="text-xs">
              {stockLabel}
            </Badge>
          </div>
          <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              size="icon"
              variant="secondary"
              className="h-8 w-8 shadow-md"
              onClick={handleEdit}
              aria-label="Edit product"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="destructive"
              className="h-8 w-8 shadow-md"
              onClick={handleDelete}
              aria-label="Delete product"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm line-clamp-2 mb-1">
            {product.name}
          </h3>
          <p className="text-xs text-muted-foreground mb-2">SKU: {product.sku}</p>
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-lg">${product.price.toFixed(2)}</span>
            <span className="text-sm text-muted-foreground">
              {product.stock_quantity} units
            </span>
          </div>
          {product.category && (
            <Badge variant="outline" className="text-xs">
              {typeof product.category === 'string' ? product.category : product.category.name}
            </Badge>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};
