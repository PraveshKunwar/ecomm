"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { ProductCard } from "@/src/components/Products/ProductCard";
import { ProductTable } from "@/src/components/Products/ProductTable";
import { ProductForm } from "@/src/components/Products/ProductForm";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import SearchBar from "@/src/components/Common/SearchBar";
import { productsService } from "@/src/services/products.api";
import { Product, Category, ProductCreate, ProductUpdate } from "@/src/types";

type ViewMode = "card" | "table";
type SortField = "name" | "price" | "stock_quantity" | "created_at";
type SortDirection = "asc" | "desc";
type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

interface FilterState {
  search: string;
  categoryId: number | null;
  priceMin: number | null;
  priceMax: number | null;
  stockStatus: StockFilter;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("card");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 12;

  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(
    new Set()
  );

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    categoryId: null,
    priceMin: null,
    priceMax: null,
    stockStatus: "all",
  });

  const [showFilters, setShowFilters] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [deleteConfirmProduct, setDeleteConfirmProduct] =
    useState<Product | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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
      setError(err.message || "failed to load products");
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

  const filteredAndSortedProducts = useMemo(() => {
    let result = [...products];

    if (filters.priceMin !== null) {
      result = result.filter((p) => p.price >= filters.priceMin!);
    }

    if (filters.priceMax !== null) {
      result = result.filter((p) => p.price <= filters.priceMax!);
    }

    if (filters.stockStatus !== "all") {
      result = result.filter((p) => {
        if (filters.stockStatus === "out-of-stock") {
          return p.stock_quantity === 0;
        }
        if (filters.stockStatus === "low-stock") {
          return p.stock_quantity > 0 && p.stock_quantity <= 10;
        }
        if (filters.stockStatus === "in-stock") {
          return p.stock_quantity > 10;
        }
        return true;
      });
    }

    result.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "price":
          comparison = a.price - b.price;
          break;
        case "stock_quantity":
          comparison = a.stock_quantity - b.stock_quantity;
          break;
        default:
          comparison = 0;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [
    products,
    filters.priceMin,
    filters.priceMax,
    filters.stockStatus,
    sortField,
    sortDirection,
  ]);

  const handleSearch = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, search: query }));
    setCurrentPage(1);
  }, []);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedProducts(new Set(filteredAndSortedProducts.map((p) => p.id)));
    } else {
      setSelectedProducts(new Set());
    }
  };

  const handleSelectProduct = (productId: string, selected: boolean) => {
    setSelectedProducts((prev) => {
      const next = new Set(prev);
      if (selected) {
        next.add(productId);
      } else {
        next.delete(productId);
      }
      return next;
    });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setSelectedProducts(new Set());
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleFormSubmit = async (data: ProductCreate | ProductUpdate) => {
    try {
      setFormLoading(true);

      if (editingProduct) {
        await productsService.updateProduct(Number(editingProduct.id), data);
      } else {
        await productsService.createProduct(data as ProductCreate);
      }

      closeModal();
      fetchProducts();
    } catch (err: any) {
      console.error("failed to save product:", err);
      alert(err.message || "failed to save product");
    } finally {
      setFormLoading(false);
    }
  };

  const openDeleteConfirm = (product: Product) => {
    setDeleteConfirmProduct(product);
  };

  const closeDeleteConfirm = () => {
    setDeleteConfirmProduct(null);
  };

  const handleDelete = async () => {
    if (!deleteConfirmProduct) return;

    try {
      setDeleteLoading(true);
      await productsService.deleteProduct(Number(deleteConfirmProduct.id));
      closeDeleteConfirm();
      fetchProducts();
    } catch (err: any) {
      console.error("failed to delete product:", err);
      alert(err.message || "failed to delete product");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleProductClick = (product: Product) => {
    openEditModal(product);
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      categoryId: null,
      priceMin: null,
      priceMax: null,
      stockStatus: "all",
    });
    setCurrentPage(1);
  };

  const hasActiveFilters =
    filters.categoryId !== null ||
    filters.priceMin !== null ||
    filters.priceMax !== null ||
    filters.stockStatus !== "all";

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-white">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold">products</h1>
              <p className="text-sm text-gray-600">
                {totalItems} product{totalItems !== 1 ? "s" : ""} total
              </p>
            </div>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-black text-white hover:bg-gray-800 transition-colors flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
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
              add product
            </button>
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 mb-6">
            <div className="flex-1 w-full lg:max-w-md">
              <SearchBar
                onSearch={handleSearch}
                placeholder="search products..."
                defaultValue={filters.search}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-4 py-2 border border-black flex items-center gap-2 transition-colors ${
                  showFilters || hasActiveFilters
                    ? "bg-black text-white"
                    : "hover:bg-gray-100"
                }`}
              >
                <svg
                  className="w-5 h-5"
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
                {hasActiveFilters && (
                  <span className="w-2 h-2 bg-white rounded-full" />
                )}
              </button>

              <div className="flex border border-black">
                <button
                  onClick={() => setViewMode("card")}
                  className={`p-2 transition-colors ${
                    viewMode === "card"
                      ? "bg-black text-white"
                      : "hover:bg-gray-100"
                  }`}
                  aria-label="card view"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-2 transition-colors ${
                    viewMode === "table"
                      ? "bg-black text-white"
                      : "hover:bg-gray-100"
                  }`}
                  aria-label="table view"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 10h16M4 14h16M4 18h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="border border-black p-4 mb-6 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">filters</h3>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-gray-600 hover:text-black underline"
                  >
                    clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    category
                  </label>
                  <select
                    value={filters.categoryId || ""}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        categoryId: e.target.value
                          ? parseInt(e.target.value, 10)
                          : null,
                      }))
                    }
                    className="w-full px-3 py-2 border border-black bg-white focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="">all categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    price range
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="min"
                      value={filters.priceMin ?? ""}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          priceMin: e.target.value
                            ? parseFloat(e.target.value)
                            : null,
                        }))
                      }
                      className="w-full px-3 py-2 border border-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="max"
                      value={filters.priceMax ?? ""}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          priceMax: e.target.value
                            ? parseFloat(e.target.value)
                            : null,
                        }))
                      }
                      className="w-full px-3 py-2 border border-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    stock status
                  </label>
                  <select
                    value={filters.stockStatus}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        stockStatus: e.target.value as StockFilter,
                      }))
                    }
                    className="w-full px-3 py-2 border border-black bg-white focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="all">all</option>
                    <option value="in-stock">in stock</option>
                    <option value="low-stock">low stock</option>
                    <option value="out-of-stock">out of stock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    sort by
                  </label>
                  <select
                    value={`${sortField}-${sortDirection}`}
                    onChange={(e) => {
                      const [field, direction] = e.target.value.split("-") as [
                        SortField,
                        SortDirection
                      ];
                      setSortField(field);
                      setSortDirection(direction);
                    }}
                    className="w-full px-3 py-2 border border-black bg-white focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="name-asc">name (a-z)</option>
                    <option value="name-desc">name (z-a)</option>
                    <option value="price-asc">price (low to high)</option>
                    <option value="price-desc">price (high to low)</option>
                    <option value="stock_quantity-asc">
                      stock (low to high)
                    </option>
                    <option value="stock_quantity-desc">
                      stock (high to low)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {selectedProducts.size > 0 && (
            <div className="flex items-center gap-4 p-4 mb-6 bg-gray-100 border border-black">
              <span className="text-sm font-medium">
                {selectedProducts.size} product
                {selectedProducts.size !== 1 ? "s" : ""} selected
              </span>
              <button
                onClick={() => setSelectedProducts(new Set())}
                className="text-sm text-gray-600 hover:text-black underline"
              >
                deselect all
              </button>
              <div className="ml-auto flex items-center gap-2">
                <button className="px-3 py-1 border border-black hover:bg-black hover:text-white transition-colors text-sm">
                  bulk edit
                </button>
                <button className="px-3 py-1 border border-red-600 text-red-600 hover:bg-red-600 hover:text-white transition-colors text-sm">
                  delete selected
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <LoadingSpinner size="lg" text="loading products..." />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={fetchProducts}
                className="px-4 py-2 border border-black hover:bg-black hover:text-white transition-colors"
              >
                try again
              </button>
            </div>
          ) : filteredAndSortedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 border border-dashed border-gray-300">
              <svg
                className="w-16 h-16 text-gray-300 mb-4"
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
              <p className="text-gray-500 mb-4">no products found</p>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 border border-black hover:bg-black hover:text-white transition-colors"
                >
                  clear filters
                </button>
              )}
            </div>
          ) : viewMode === "card" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredAndSortedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onEdit={openEditModal}
                    onDelete={openDeleteConfirm}
                    onClick={handleProductClick}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-black hover:bg-black hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    previous
                  </button>
                  <span className="px-4 py-2">
                    page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-black hover:bg-black hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    next
                  </button>
                </div>
              )}
            </>
          ) : (
            <ProductTable
              products={filteredAndSortedProducts}
              onEdit={openEditModal}
              onDelete={openDeleteConfirm}
              onSelectAll={handleSelectAll}
              onSelectProduct={handleSelectProduct}
              selectedProducts={selectedProducts}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
            />
          )}
        </div>

        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black bg-opacity-50"
              onClick={closeModal}
            />
            <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4 border border-black">
              <div className="sticky top-0 bg-white border-b border-black p-4 flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  {editingProduct ? "edit product" : "add new product"}
                </h2>
                <button
                  onClick={closeModal}
                  className="p-2 hover:bg-gray-100 transition-colors"
                  aria-label="close modal"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="p-6">
                <ProductForm
                  initialData={
                    editingProduct
                      ? {
                          name: editingProduct.name,
                          description: editingProduct.description,
                          price: editingProduct.price,
                          sku: editingProduct.sku,
                          stock_quantity: editingProduct.stock_quantity,
                        }
                      : null
                  }
                  categories={categories}
                  onSubmit={handleFormSubmit}
                  onCancel={closeModal}
                  isLoading={formLoading}
                  isEditMode={!!editingProduct}
                />
              </div>
            </div>
          </div>
        )}

        {deleteConfirmProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black bg-opacity-50"
              onClick={closeDeleteConfirm}
            />
            <div className="relative bg-white w-full max-w-md m-4 border border-black">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4">delete product</h2>
                <p className="text-gray-600 mb-6">
                  are you sure you want to delete "{deleteConfirmProduct.name}"?
                  this action cannot be undone.
                </p>
                <div className="flex items-center justify-end gap-4">
                  <button
                    onClick={closeDeleteConfirm}
                    disabled={deleteLoading}
                    className="px-4 py-2 border border-black hover:bg-gray-100 transition-colors disabled:opacity-50"
                  >
                    cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleteLoading}
                    className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {deleteLoading && (
                      <svg
                        className="w-4 h-4 animate-spin"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    )}
                    delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
