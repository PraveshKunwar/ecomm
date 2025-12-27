"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { ProductCard } from "@/src/components/Products/ProductCard";
import { ProductTable } from "@/src/components/Products/ProductTable";
import { ProductForm } from "@/src/components/Products/ProductForm";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { SearchBar } from "@/src/components/Common/SearchBar";
import { productsService } from "@/src/services/products.api";
import { Product, Category, ProductCreate, ProductUpdate } from "@/src/types";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Badge } from "@/src/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { LayoutGrid, Table2, Filter, X, Plus } from "lucide-react";
import { useToast } from "@/src/components/ui/use-toast";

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

  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: Record<string, string | number> = {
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
      const productsList = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
        ? response.items
        : [];
      setProducts(productsList);
      setTotalPages(response?.total_pages || 1);
      setTotalItems(response?.total || productsList.length);
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error("Failed to fetch products:", err);
      setError(error.message || "Failed to load products");
      setProducts([]);
      toast({
        title: "Error",
        description: error.message || "Failed to load products",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters.search, filters.categoryId, toast]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await productsService.getCategories();
      setCategories(response);
    } catch (err: unknown) {
      console.error("Failed to fetch categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  const filteredAndSortedProducts = useMemo(() => {
    if (!Array.isArray(products)) {
      return [];
    }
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

  const handleFormSubmit = async (
    data: ProductCreate | ProductUpdate,
    imageFile?: File
  ) => {
    try {
      setFormLoading(true);

      if (editingProduct) {
        await productsService.updateProduct(editingProduct.id, data, imageFile);
        toast({
          title: "Success",
          description: "Product updated successfully",
        });
      } else {
        await productsService.createProduct(data as ProductCreate, imageFile);
        toast({
          title: "Success",
          description: "Product created successfully",
        });
      }

      closeModal();
      fetchProducts();
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error("Failed to save product:", err);
      toast({
        title: "Error",
        description: error.message || "Failed to save product",
        variant: "destructive",
      });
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
      await productsService.deleteProduct(deleteConfirmProduct.id);
      toast({
        title: "Success",
        description: "Product deleted successfully",
      });
      closeDeleteConfirm();
      fetchProducts();
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error("Failed to delete product:", err);
      toast({
        title: "Error",
        description: error.message || "Failed to delete product",
        variant: "destructive",
      });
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
      <MainLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Products</h1>
              <p className="text-muted-foreground mt-1">
                {totalItems} product{totalItems !== 1 ? "s" : ""} total
              </p>
            </div>
            <Button onClick={openCreateModal}>
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
            <div className="flex-1 w-full lg:max-w-md">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Search products..."
                defaultValue={filters.search}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant={
                  showFilters || hasActiveFilters ? "default" : "outline"
                }
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="mr-2 h-4 w-4" />
                Filters
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-2">
                    {
                      [
                        filters.categoryId !== null,
                        filters.priceMin !== null,
                        filters.priceMax !== null,
                        filters.stockStatus !== "all",
                      ].filter(Boolean).length
                    }
                  </Badge>
                )}
              </Button>

              <Tabs
                value={viewMode}
                onValueChange={(v) => setViewMode(v as ViewMode)}
              >
                <TabsList>
                  <TabsTrigger value="card">
                    <LayoutGrid className="h-4 w-4" />
                  </TabsTrigger>
                  <TabsTrigger value="table">
                    <Table2 className="h-4 w-4" />
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Filters</h3>
                      {hasActiveFilters && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearFilters}
                        >
                          <X className="mr-2 h-4 w-4" />
                          Clear all
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={filters.categoryId?.toString() || "all"}
                          onValueChange={(value) =>
                            setFilters((prev) => ({
                              ...prev,
                              categoryId:
                                value && value !== "all"
                                  ? parseInt(value, 10)
                                  : null,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All categories" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            {categories.map((cat) => (
                              <SelectItem
                                key={cat.id}
                                value={cat.id.toString()}
                              >
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Price Range</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            placeholder="Min"
                            value={filters.priceMin ?? ""}
                            onChange={(e) =>
                              setFilters((prev) => ({
                                ...prev,
                                priceMin: e.target.value
                                  ? parseFloat(e.target.value)
                                  : null,
                              }))
                            }
                          />
                          <span>-</span>
                          <Input
                            type="number"
                            placeholder="Max"
                            value={filters.priceMax ?? ""}
                            onChange={(e) =>
                              setFilters((prev) => ({
                                ...prev,
                                priceMax: e.target.value
                                  ? parseFloat(e.target.value)
                                  : null,
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Stock Status</Label>
                        <Select
                          value={filters.stockStatus}
                          onValueChange={(value) =>
                            setFilters((prev) => ({
                              ...prev,
                              stockStatus: value as StockFilter,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="in-stock">In Stock</SelectItem>
                            <SelectItem value="low-stock">Low Stock</SelectItem>
                            <SelectItem value="out-of-stock">
                              Out of Stock
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Sort By</Label>
                        <Select
                          value={`${sortField}-${sortDirection}`}
                          onValueChange={(value) => {
                            const [field, direction] = value.split("-") as [
                              SortField,
                              SortDirection
                            ];
                            setSortField(field);
                            setSortDirection(direction);
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                            <SelectItem value="name-desc">
                              Name (Z-A)
                            </SelectItem>
                            <SelectItem value="price-asc">
                              Price (Low to High)
                            </SelectItem>
                            <SelectItem value="price-desc">
                              Price (High to Low)
                            </SelectItem>
                            <SelectItem value="stock_quantity-asc">
                              Stock (Low to High)
                            </SelectItem>
                            <SelectItem value="stock_quantity-desc">
                              Stock (High to Low)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {selectedProducts.size > 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {selectedProducts.size} product
                    {selectedProducts.size !== 1 ? "s" : ""} selected
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedProducts(new Set())}
                    >
                      Deselect all
                    </Button>
                    <Button variant="outline" size="sm">
                      Bulk edit
                    </Button>
                    <Button variant="destructive" size="sm">
                      Delete selected
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <LoadingSpinner size="lg" text="Loading products..." />
            </div>
          ) : error ? (
            <ErrorMessage message={error} onRetry={fetchProducts} />
          ) : filteredAndSortedProducts.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center justify-center py-20">
                  <p className="text-muted-foreground mb-4">
                    No products found
                  </p>
                  {hasActiveFilters && (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : viewMode === "card" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredAndSortedProducts.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ProductCard
                      product={product}
                      onEdit={openEditModal}
                      onDelete={openDeleteConfirm}
                      onClick={handleProductClick}
                    />
                  </motion.div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="px-4 py-2 text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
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

          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
                <DialogDescription>
                  {editingProduct
                    ? "Update the product information below."
                    : "Fill in the details to create a new product."}
                </DialogDescription>
              </DialogHeader>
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
            </DialogContent>
          </Dialog>

          <Dialog
            open={!!deleteConfirmProduct}
            onOpenChange={closeDeleteConfirm}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Product</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete &quot;
                  {deleteConfirmProduct?.name}
                  &quot;? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={closeDeleteConfirm}
                  disabled={deleteLoading}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}
