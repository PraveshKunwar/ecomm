"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { SearchBar } from "@/src/components/Common/SearchBar";
import { productsService } from "@/src/services/products.api";
import { Product, Category } from "@/src/types";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/src/components/ui/table";
import { Download, Filter, X, Plus } from "lucide-react";
import { useToast } from "@/src/components/ui/use-toast";
import { PageHeader } from "@/src/components/Common/PageHeader";
import { EmptyState } from "@/src/components/Common/EmptyState";
import { ListSkeleton } from "@/src/components/Common/ListSkeleton";
import { StatCard } from "@/src/components/Common/StatCard";
import { AlertTriangle, Boxes, DollarSign, PackageX } from "lucide-react";

type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

interface FilterState {
  search: string;
  categoryId: string | null;
  stockStatus: StockFilter;
}

const getStockStatus = (quantity: number): StockFilter => {
  if (quantity === 0) return "out-of-stock";
  if (quantity <= 10) return "low-stock";
  return "in-stock";
};

const getStockBadgeVariant = (status: StockFilter): "success" | "warning" | "destructive" | "outline" => {
  switch (status) {
    case "in-stock":
      return "success";
    case "low-stock":
      return "warning";
    case "out-of-stock":
      return "destructive";
    default:
      return "outline";
  }
};

const getStockLabel = (status: StockFilter): string => {
  switch (status) {
    case "in-stock":
      return "In Stock";
    case "low-stock":
      return "Low Stock";
    case "out-of-stock":
      return "Out of Stock";
    default:
      return status;
  }
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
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
  const [restockQuantity, setRestockQuantity] = useState<number>(10);
  const [restockLoading, setRestockLoading] = useState(false);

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
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      console.error("Failed to fetch products:", err);
      setError(
        error.response?.data?.detail || error.message || "Failed to load inventory"
      );
      setProducts([]);
      toast({
        title: "Error",
        description: error.response?.data?.detail || error.message || "Failed to load inventory",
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

  const filteredProducts = useMemo(() => {
    if (!Array.isArray(products)) {
      return [];
    }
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
    if (!Array.isArray(products) || products.length === 0) {
      return { totalStock: 0, lowStockCount: 0, outOfStockCount: 0, totalValue: 0 };
    }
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

  const handleCategoryFilter = (categoryId: string | null) => {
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
      await productsService.updateProduct(restockProduct.id, {
        stock_quantity: restockProduct.stock_quantity + restockQuantity,
      });
      toast({
        title: "Success",
        variant: "success",
        description: "Product restocked successfully",
      });
      closeRestockModal();
      fetchProducts();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      console.error("Failed to restock product:", err);
      toast({
        title: "Error",
        description: error.response?.data?.detail || error.message || "Failed to restock product",
        variant: "destructive",
      });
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
    toast({
      title: "Success",
      variant: "success",
      description: "Inventory report exported successfully",
    });
  };

  const generateInventoryCSV = (products: Product[]): string => {
    const headers = [
      "SKU",
      "Name",
      "Category",
      "Stock Quantity",
      "Price",
      "Stock Value",
      "Status",
    ];

    const rows = products.map((product) => {
      const status = getStockStatus(product.stock_quantity);
      return [
        product.sku || "",
        product.name,
        product.category?.name || "",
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

  const activeFiltersCount = [
    filters.categoryId !== null,
    filters.stockStatus !== "all",
  ].filter(Boolean).length;

  return (
    <ProtectedRoute>
      <MainLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <PageHeader
            title="Inventory"
            description="Manage stock levels and restock products"
            actions={
              <Button
                onClick={handleExportInventory}
                disabled={filteredProducts.length === 0}
                variant="outline"
              >
                <Download className="h-4 w-4" />
                Export Report
              </Button>
            }
          />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Stock" value={inventoryStats.totalStock} icon={Boxes} />
            <StatCard title="Total Value" value={formatCurrency(inventoryStats.totalValue)} icon={DollarSign} tone="success" />
            <StatCard title="Low Stock Items" value={inventoryStats.lowStockCount} icon={AlertTriangle} tone="warning" />
            <StatCard title="Out of Stock" value={inventoryStats.outOfStockCount} icon={PackageX} tone="destructive" />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Search by product name or SKU..."
                defaultValue={filters.search}
              />
            </div>
            <Button
              variant={showFilters || activeFiltersCount > 0 ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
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
                      {activeFiltersCount > 0 && (
                        <Button variant="ghost" size="sm" onClick={clearFilters}>
                          <X className="mr-2 h-4 w-4" />
                          Clear all
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={filters.categoryId?.toString() || "all"}
                          onValueChange={(value) =>
                            handleCategoryFilter(
                              value && value !== "all" ? value : null
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All categories" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            {categories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id.toString()}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Stock Status</Label>
                        <Select
                          value={filters.stockStatus}
                          onValueChange={(value) =>
                            handleStockFilter(value as StockFilter)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="in-stock">In Stock</SelectItem>
                            <SelectItem value="low-stock">Low Stock</SelectItem>
                            <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap gap-2">
            {(["all", "in-stock", "low-stock", "out-of-stock"] as StockFilter[]).map(
              (status) => (
                <Button
                  key={status}
                  variant={filters.stockStatus === status ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleStockFilter(status)}
                >
                  {status === "all" ? "All Items" : getStockLabel(status)}
                </Button>
              )
            )}
          </div>

          {error && <ErrorMessage message={error} onRetry={fetchProducts} />}

          {loading ? (
            <ListSkeleton />
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No products to show"
              description={
                filters.search || filters.stockStatus !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "Add products to manage inventory"
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.map((product, index) => {
                      const stockStatus = getStockStatus(product.stock_quantity);
                      const isLowOrOut =
                        stockStatus === "low-stock" ||
                        stockStatus === "out-of-stock";

                      return (
                        <motion.tr
                          key={product.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: index * 0.05 }}
                          className={isLowOrOut ? "bg-warning/10" : ""}
                        >
                          <TableCell className="font-medium">
                            {product.name}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {product.sku || "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {product.category?.name || "-"}
                          </TableCell>
                          <TableCell
                            className={
                              stockStatus === "out-of-stock"
                                ? "text-destructive font-medium"
                                : stockStatus === "low-stock"
                                ? "font-semibold text-warning-foreground dark:text-warning"
                                : "font-medium"
                            }
                          >
                            {product.stock_quantity}
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStockBadgeVariant(stockStatus)}>
                              {getStockLabel(stockStatus)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {formatCurrency(product.price * product.stock_quantity)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => openRestockModal(product)}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Restock
                            </Button>
                          </TableCell>
                        </motion.tr>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}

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

          <div className="text-sm text-muted-foreground text-center">
            Showing {filteredProducts.length} of {totalItems} products
          </div>

          <Dialog open={!!restockProduct} onOpenChange={closeRestockModal}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Restock Product</DialogTitle>
                <DialogDescription>
                  Product: {restockProduct?.name}
                </DialogDescription>
              </DialogHeader>
              {restockProduct && (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Current stock:
                    </p>
                    <p className="font-medium">{restockProduct.stock_quantity}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity to add</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={restockQuantity}
                      onChange={(e) =>
                        setRestockQuantity(parseInt(e.target.value, 10) || 0)
                      }
                    />
                    <p className="text-sm text-muted-foreground">
                      New stock level:{" "}
                      <span className="font-medium">
                        {restockProduct.stock_quantity + restockQuantity}
                      </span>
                    </p>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={closeRestockModal} disabled={restockLoading}>
                  Cancel
                </Button>
                <Button onClick={handleRestock} disabled={restockLoading || restockQuantity <= 0}>
                  {restockLoading ? "Restocking..." : "Confirm Restock"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}
