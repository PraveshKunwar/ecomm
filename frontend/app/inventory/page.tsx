"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import SearchBar from "@/src/components/Common/SearchBar";
import { productsService } from "@/src/services/products.api";
import { Product, Category } from "@/src/types";

type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

interface FilterState {
  search: string;
  categoryId: number | null;
  stockStatus: StockFilter;
}

const getStockStatus = (quantity: number): StockFilter => {
  if (quantity === 0) return "out-of-stock";
  if (quantity <= 10) return "low-stock";
  return "in-stock";
};

const getStockBadgeStyles = (status: StockFilter): string => {
  switch (status) {
    case "in-stock":
      return "bg-green-100 text-green-800";
    case "low-stock":
      return "bg-yellow-100 text-yellow-800";
    case "out-of-stock":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const getStockLabel = (status: StockFilter): string => {
  switch (status) {
    case "in-stock":
      return "in stock";
    case "low-stock":
      return "low stock";
    case "out-of-stock":
      return "out of stock";
    default:
      return status;
  }
};

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    categoryId: null,
    stockStatus: "all",
  });

  const [showFilters, setShowFilters] = useState(false);

  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQuantity, setRestockQuantity] = useState<number>(0);
  const [restockLoading, setRestockLoading] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: Record<string, any> = {
        skip: (currentPage - 1) * pageSize,
        limit: pageSize,
      };

      if (filters.search) {
        params.search = filters.search;
      }

      if (filters.categoryId) {
        params.category_id = filters.categoryId;
      }

      const response = await productsService.getProducts(params);
      setProducts(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err: any) {
      console.error("failed to fetch products:", err);
      setError(
        err.response?.data?.detail || err.message || "failed to load inventory"
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters.search, filters.categoryId]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await productsService.getCategories();
      setCategories(response);
    } catch (err: any) {
      console.error("failed to fetch categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (filters.stockStatus !== "all") {
      result = result.filter((p) => {
        const status = getStockStatus(p.stock_quantity);
        return status === filters.stockStatus;
      });
    }

    return result;
  }, [products, filters.stockStatus]);

  const inventoryStats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stock_quantity, 0);
    const lowStockCount = products.filter(
      (p) => p.stock_quantity > 0 && p.stock_quantity <= 10
    ).length;
    const outOfStockCount = products.filter(
      (p) => p.stock_quantity === 0
    ).length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.stock_quantity,
      0
    );

    return { totalStock, lowStockCount, outOfStockCount, totalValue };
  }, [products]);

  const handleSearch = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, search: query }));
    setCurrentPage(1);
  }, []);

  const handleCategoryFilter = (categoryId: number | null) => {
    setFilters((prev) => ({ ...prev, categoryId }));
    setCurrentPage(1);
  };

  const handleStockFilter = (status: StockFilter) => {
    setFilters((prev) => ({ ...prev, stockStatus: status }));
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      categoryId: null,
      stockStatus: "all",
    });
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const openRestockModal = (product: Product) => {
    setRestockProduct(product);
    setRestockQuantity(10);
  };

  const closeRestockModal = () => {
    setRestockProduct(null);
    setRestockQuantity(0);
  };

  const handleRestock = async () => {
    if (!restockProduct || restockQuantity <= 0) return;

    try {
      setRestockLoading(true);
      await productsService.updateProduct(Number(restockProduct.id), {
        stock_quantity: restockProduct.stock_quantity + restockQuantity,
      });
      closeRestockModal();
      fetchProducts();
    } catch (err: any) {
      console.error("failed to restock product:", err);
      setError(
        err.response?.data?.detail || err.message || "failed to restock product"
      );
    } finally {
      setRestockLoading(false);
    }
  };

  const handleExportInventory = () => {
    const csvContent = generateInventoryCSV(filteredProducts);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `inventory_report_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateInventoryCSV = (products: Product[]): string => {
    const headers = [
      "sku",
      "name",
      "category",
      "stock quantity",
      "price",
      "stock value",
      "status",
    ];

    const rows = products.map((product) => {
      const status = getStockStatus(product.stock_quantity);
      return [
        product.sku || "",
        product.name,
        product.category || "",
        product.stock_quantity.toString(),
        product.price.toFixed(2),
        (product.price * product.stock_quantity).toFixed(2),
        getStockLabel(status),
      ];
    });

    return [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const activeFiltersCount = [
    filters.categoryId !== null,
    filters.stockStatus !== "all",
  ].filter(Boolean).length;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">inventory</h1>
                <p className="mt-1 text-sm text-gray-500">
                  manage stock levels and restock products
                </p>
              </div>
              <button
                onClick={handleExportInventory}
                disabled={filteredProducts.length === 0}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                export report
              </button>
            </div>
          </div>

          {/* stats cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <p className="text-sm font-medium text-gray-500">total stock</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {inventoryStats.totalStock}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <p className="text-sm font-medium text-gray-500">total value</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {formatCurrency(inventoryStats.totalValue)}
              </p>
            </div>
            <div
              className={`p-4 rounded-lg border shadow-sm ${
                inventoryStats.lowStockCount > 0
                  ? "bg-yellow-50 border-yellow-300"
                  : "bg-white border-gray-200"
              }`}
            >
              <p className="text-sm font-medium text-gray-500">
                low stock items
              </p>
              <p className="mt-1 text-2xl font-bold text-yellow-600">
                {inventoryStats.lowStockCount}
              </p>
            </div>
            <div
              className={`p-4 rounded-lg border shadow-sm ${
                inventoryStats.outOfStockCount > 0
                  ? "bg-red-50 border-red-300"
                  : "bg-white border-gray-200"
              }`}
            >
              <p className="text-sm font-medium text-gray-500">out of stock</p>
              <p className="mt-1 text-2xl font-bold text-red-600">
                {inventoryStats.outOfStockCount}
              </p>
            </div>
          </div>

          {/* search and filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <SearchBar
                  onSearch={handleSearch}
                  placeholder="search by product name or sku..."
                  defaultValue={filters.search}
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center px-4 py-2 border rounded-md text-sm font-medium transition-colors ${
                  showFilters || activeFiltersCount > 0
                    ? "border-black bg-black text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                filters
                {activeFiltersCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs bg-white text-black rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* expanded filters */}
            {showFilters && (
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* category filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      category
                    </label>
                    <select
                      value={filters.categoryId || ""}
                      onChange={(e) =>
                        handleCategoryFilter(
                          e.target.value ? parseInt(e.target.value, 10) : null
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    >
                      <option value="">all categories</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* stock status filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      stock status
                    </label>
                    <select
                      value={filters.stockStatus}
                      onChange={(e) =>
                        handleStockFilter(e.target.value as StockFilter)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    >
                      <option value="all">all</option>
                      <option value="in-stock">in stock</option>
                      <option value="low-stock">low stock</option>
                      <option value="out-of-stock">out of stock</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={clearFilters}
                    className="text-sm text-gray-600 hover:text-gray-900"
                  >
                    clear all filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* stock status quick filters */}
          <div className="mb-6 flex flex-wrap gap-2">
            {(
              ["all", "in-stock", "low-stock", "out-of-stock"] as StockFilter[]
            ).map((status) => (
              <button
                key={status}
                onClick={() => handleStockFilter(status)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                  filters.stockStatus === status
                    ? "border-black bg-black text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
                }`}
              >
                {status === "all" ? "all items" : getStockLabel(status)}
              </button>
            ))}
          </div>

          {/* error message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* loading state */}
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : filteredProducts.length === 0 ? (
            /* empty state */
            <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                no products found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                {filters.search || filters.stockStatus !== "all"
                  ? "try adjusting your search or filter criteria"
                  : "add products to manage inventory"}
              </p>
            </div>
          ) : (
            /* inventory table */
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        product
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        sku
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        stock
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        value
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProducts.map((product) => {
                      const stockStatus = getStockStatus(
                        product.stock_quantity
                      );
                      const isLowOrOut =
                        stockStatus === "low-stock" ||
                        stockStatus === "out-of-stock";

                      return (
                        <tr
                          key={product.id}
                          className={
                            isLowOrOut ? "bg-yellow-50" : "hover:bg-gray-50"
                          }
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-medium text-gray-900">
                              {product.name}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {product.sku || "-"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {product.category || "-"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`text-sm font-medium ${
                                stockStatus === "out-of-stock"
                                  ? "text-red-600"
                                  : stockStatus === "low-stock"
                                  ? "text-yellow-600"
                                  : "text-gray-900"
                              }`}
                            >
                              {product.stock_quantity}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStockBadgeStyles(
                                stockStatus
                              )}`}
                            >
                              {getStockLabel(stockStatus)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatCurrency(
                              product.price * product.stock_quantity
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <button
                              onClick={() => openRestockModal(product)}
                              className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-md transition-colors"
                            >
                              <svg
                                className="w-4 h-4 mr-1"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                                />
                              </svg>
                              restock
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((page) => {
                    if (totalPages <= 7) return true;
                    if (page === 1 || page === totalPages) return true;
                    if (Math.abs(page - currentPage) <= 1) return true;
                    return false;
                  })
                  .map((page, index, array) => {
                    const showEllipsis =
                      index > 0 && page - array[index - 1] > 1;
                    return (
                      <span key={page} className="flex items-center">
                        {showEllipsis && (
                          <span className="px-2 text-gray-400">...</span>
                        )}
                        <button
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-2 text-sm rounded-md ${
                            currentPage === page
                              ? "bg-black text-white"
                              : "border border-gray-300 hover:bg-gray-50"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    );
                  })}
              </div>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                next
              </button>
            </div>
          )}

          {/* summary */}
          <div className="mt-4 text-sm text-gray-500 text-center">
            showing {filteredProducts.length} of {totalItems} products
          </div>
        </div>

        {/* restock modal */}
        {restockProduct && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center p-4">
              <div
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={closeRestockModal}
              />
              <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    restock product
                  </h2>
                  <p className="text-sm text-gray-600 mb-2">
                    product:{" "}
                    <span className="font-medium">{restockProduct.name}</span>
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    current stock:{" "}
                    <span className="font-medium">
                      {restockProduct.stock_quantity}
                    </span>
                  </p>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      quantity to add
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={restockQuantity}
                      onChange={(e) =>
                        setRestockQuantity(parseInt(e.target.value, 10) || 0)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    />
                    <p className="mt-2 text-sm text-gray-500">
                      new stock level:{" "}
                      <span className="font-medium">
                        {restockProduct.stock_quantity + restockQuantity}
                      </span>
                    </p>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      onClick={closeRestockModal}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                    >
                      cancel
                    </button>
                    <button
                      onClick={handleRestock}
                      disabled={restockLoading || restockQuantity <= 0}
                      className="px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {restockLoading ? "restocking..." : "confirm restock"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
