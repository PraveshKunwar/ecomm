"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { SearchBar } from "@/src/components/Common/SearchBar";
import { productsService } from "@/src/services/products.api";
import { Product, Category } from "@/src/types";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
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

const getStockBadgeVariant = (status: StockFilter): "default" | "secondary" | "destructive" => {
  switch (status) {
    case "in-stock":
      return "default";
    case "low-stock":
      return "secondary";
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
      await productsService.updateProduct(restockProduct.id, {
        stock_quantity: restockProduct.stock_quantity + restockQuantity,
      });
      toast({
        title: "Success",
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
              <p className="text-muted-foreground mt-1">
                Manage stock levels and restock products
              </p>
            </div>
            <Button
              onClick={handleExportInventory}
              disabled={filteredProducts.length === 0}
              variant="outline"
            >
              <Download className="mr-2 h-4 w-4" />
              Export Report
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{inventoryStats.totalStock}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(inventoryStats.totalValue)}
                </div>
              </CardContent>
            </Card>
            <Card className={inventoryStats.lowStockCount > 0 ? "border-yellow-500 ring-1 ring-yellow-500" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {inventoryStats.lowStockCount}
                </div>
              </CardContent>
            </Card>
            <Card className={inventoryStats.outOfStockCount > 0 ? "border-destructive ring-1 ring-destructive" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">
                  {inventoryStats.outOfStockCount}
                </div>
              </CardContent>
            </Card>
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
                              value && value !== "all" ? parseInt(value, 10) : null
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
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-16">
                  <p className="text-muted-foreground">
                    {filters.search || filters.stockStatus !== "all"
                      ? "Try adjusting your search or filter criteria"
                      : "Add products to manage inventory"}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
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
                          className={isLowOrOut ? "bg-yellow-50 dark:bg-yellow-950/20" : ""}
                        >
                          <TableCell className="font-medium">
                            {product.name}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {product.sku || "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {product.category || "-"}
                          </TableCell>
                          <TableCell
                            className={
                              stockStatus === "out-of-stock"
                                ? "text-destructive font-medium"
                                : stockStatus === "low-stock"
                                ? "text-yellow-600 font-medium"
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
