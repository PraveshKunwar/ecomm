"use client";

import { useState } from "react";
import { Product } from "@/src/types";

type SortField = "name" | "price" | "stock_quantity" | "created_at";
type SortDirection = "asc" | "desc";
type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onSelectAll: (selected: boolean) => void;
  onSelectProduct: (productId: string, selected: boolean) => void;
  selectedProducts: Set<string>;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
}

const getStockStatus = (quantity: number): StockStatus => {
  if (quantity === 0) return "out-of-stock";
  if (quantity <= 10) return "low-stock";
  return "in-stock";
};

const getStockBadgeStyles = (status: StockStatus): string => {
  switch (status) {
    case "in-stock":
      return "bg-green-100 text-green-800";
    case "low-stock":
      return "bg-yellow-100 text-yellow-800";
    case "out-of-stock":
      return "bg-red-100 text-red-800";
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

export const ProductTable = ({
  products,
  onEdit,
  onDelete,
  onSelectAll,
  onSelectProduct,
  selectedProducts,
  currentPage,
  totalPages,
  onPageChange,
  sortField,
  sortDirection,
  onSort,
}: ProductTableProps) => {
  const allSelected =
    products.length > 0 && products.every((p) => selectedProducts.has(p.id));
  const someSelected =
    products.some((p) => selectedProducts.has(p.id)) && !allSelected;

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <svg
          className="w-4 h-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
          />
        </svg>
      );
    }
    return (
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
          d={sortDirection === "asc" ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"}
        />
      </svg>
    );
  };

  const renderPaginationButtons = () => {
    const buttons = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
      buttons.push(
        <button
          key={1}
          onClick={() => onPageChange(1)}
          className="px-3 py-1 border border-black hover:bg-black hover:text-white transition-colors"
        >
          1
        </button>
      );
      if (startPage > 2) {
        buttons.push(
          <span key="ellipsis-start" className="px-2">
            ...
          </span>
        );
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      buttons.push(
        <button
          key={i}
          onClick={() => onPageChange(i)}
          className={`px-3 py-1 border border-black transition-colors ${
            currentPage === i
              ? "bg-black text-white"
              : "hover:bg-black hover:text-white"
          }`}
        >
          {i}
        </button>
      );
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        buttons.push(
          <span key="ellipsis-end" className="px-2">
            ...
          </span>
        );
      }
      buttons.push(
        <button
          key={totalPages}
          onClick={() => onPageChange(totalPages)}
          className="px-3 py-1 border border-black hover:bg-black hover:text-white transition-colors"
        >
          {totalPages}
        </button>
      );
    }

    return buttons;
  };

  return (
    <div className="border border-black bg-white">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-black bg-gray-50">
              <th className="p-4 text-left w-12">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="w-4 h-4 accent-black"
                />
              </th>
              <th className="p-4 text-left">
                <button
                  onClick={() => onSort("name")}
                  className="flex items-center gap-2 font-semibold hover:text-gray-600"
                >
                  name
                  <SortIcon field="name" />
                </button>
              </th>
              <th className="p-4 text-left">sku</th>
              <th className="p-4 text-left">category</th>
              <th className="p-4 text-left">
                <button
                  onClick={() => onSort("price")}
                  className="flex items-center gap-2 font-semibold hover:text-gray-600"
                >
                  price
                  <SortIcon field="price" />
                </button>
              </th>
              <th className="p-4 text-left">
                <button
                  onClick={() => onSort("stock_quantity")}
                  className="flex items-center gap-2 font-semibold hover:text-gray-600"
                >
                  stock
                  <SortIcon field="stock_quantity" />
                </button>
              </th>
              <th className="p-4 text-left">status</th>
              <th className="p-4 text-right">actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const stockStatus = getStockStatus(product.stock_quantity);
              const badgeStyles = getStockBadgeStyles(stockStatus);
              const stockLabel = getStockLabel(stockStatus);
              const isSelected = selectedProducts.has(product.id);

              return (
                <tr
                  key={product.id}
                  className={`border-b border-gray-200 hover:bg-gray-50 ${
                    isSelected ? "bg-blue-50" : ""
                  }`}
                >
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) =>
                        onSelectProduct(product.id, e.target.checked)
                      }
                      className="w-4 h-4 accent-black"
                    />
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{product.name}</div>
                    {product.description && (
                      <div className="text-sm text-gray-500 line-clamp-1">
                        {product.description}
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-sm text-gray-600">{product.sku}</td>
                  <td className="p-4">
                    {product.category && (
                      <span className="px-2 py-1 text-xs bg-gray-100 border border-gray-300">
                        {product.category}
                      </span>
                    )}
                  </td>
                  <td className="p-4 font-medium">
                    ${product.price.toFixed(2)}
                  </td>
                  <td className="p-4">{product.stock_quantity}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 text-xs font-medium ${badgeStyles}`}
                    >
                      {stockLabel}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onEdit(product)}
                        className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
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
                        onClick={() => onDelete(product)}
                        className="p-2 border border-black hover:bg-red-600 hover:border-red-600 hover:text-white transition-colors"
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
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  no products found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t border-black">
          <div className="text-sm text-gray-600">
            page {currentPage} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-black hover:bg-black hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              previous
            </button>
            <div className="flex items-center gap-1">
              {renderPaginationButtons()}
            </div>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-black hover:bg-black hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
