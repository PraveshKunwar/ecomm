"use client";

import { Product } from "@/src/types";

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

const getStockBadgeStyles = (status: StockStatus): string => {
  switch (status) {
    case "in-stock":
      return "bg-green-100 text-green-800 border-green-300";
    case "low-stock":
      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    case "out-of-stock":
      return "bg-red-100 text-red-800 border-red-300";
  }
};

const getStockLabel = (status: StockStatus): string => {
  switch (status) {
    case "in-stock":
      return "in stock";
    case "low-stock":
      return "low stock";
    case "out-of-stock":
      return "out of stock";
  }
};

export const ProductCard = ({
  product,
  onEdit,
  onDelete,
  onClick,
}: ProductCardProps) => {
  const stockStatus = getStockStatus(product.stock_quantity);
  const badgeStyles = getStockBadgeStyles(stockStatus);
  const stockLabel = getStockLabel(stockStatus);

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(product);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(product);
  };

  return (
    <div
      onClick={() => onClick(product)}
      className="border border-black bg-white hover:shadow-lg transition-shadow cursor-pointer group"
    >
      <div className="aspect-square bg-gray-100 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <svg
            className="w-16 h-16 text-gray-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <div className="absolute top-2 right-2">
          <span
            className={`px-2 py-1 text-xs font-medium border ${badgeStyles}`}
          >
            {stockLabel}
          </span>
        </div>
        <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleEdit}
            className="p-2 bg-white border border-black hover:bg-black hover:text-white transition-colors"
            aria-label="edit product"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>
          <button
            onClick={handleDelete}
            className="p-2 bg-white border border-black hover:bg-red-600 hover:border-red-600 hover:text-white transition-colors"
            aria-label="delete product"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>
      <div className="p-4 border-t border-black">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm line-clamp-2">{product.name}</h3>
        </div>
        <p className="text-xs text-gray-500 mb-2">sku: {product.sku}</p>
        <div className="flex items-center justify-between">
          <span className="font-bold text-lg">${product.price.toFixed(2)}</span>
          <span className="text-sm text-gray-600">
            {product.stock_quantity} units
          </span>
        </div>
        {product.category && (
          <span className="inline-block mt-2 px-2 py-1 text-xs bg-gray-100 border border-gray-300">
            {product.category}
          </span>
        )}
      </div>
    </div>
  );
};
