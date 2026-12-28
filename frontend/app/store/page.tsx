"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { productsService } from "@/src/services/products.api";
import { Product, Category } from "@/src/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Input } from "@/src/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";
import { ShoppingCart, Search, Package, Plus, Minus, Image as ImageIcon } from "lucide-react";
import { useCart } from "@/src/hooks/useCart";
import { useToast } from "@/src/components/ui/use-toast";
import Link from "next/link";
import { PageHeader } from "@/src/components/Common/PageHeader";
import { EmptyState } from "@/src/components/Common/EmptyState";
import { productImageUrl } from "@/src/lib/images";

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

// Stock that is not already reserved by other orders
const availableUnits = (product: Product): number =>
  product.available_quantity ?? product.stock_quantity;

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const { addToCart, getTotalItems } = useCart();
  const { toast } = useToast();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, string | number> = {
        limit: 100,
      };
      if (search) {
        params.search = search;
      }
      if (selectedCategory !== "all") {
        params.category_id = selectedCategory;
      }
      const response = await productsService.getProducts(params);
      const productsList = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
        ? response.items
        : [];
      setProducts(productsList);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory]);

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

  const handleQuantityChange = (productId: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + delta),
    }));
  };

  const handleAddToCart = async (product: Product) => {
    const quantity = quantities[product.id] || 1;
    if (quantity <= 0) {
      toast({
        title: "Invalid quantity",
        description: "Please select a quantity greater than 0",
        variant: "destructive",
      });
      return;
    }
    if (availableUnits(product) < quantity) {
      toast({
        title: "Insufficient stock",
        description: `Only ${availableUnits(product)} items available`,
        variant: "destructive",
      });
      return;
    }
    await addToCart(product.id, quantity);
    setQuantities((prev) => ({ ...prev, [product.id]: 0 }));
  };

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
            title="Store"
            description="Browse and shop our products"
            actions={
              <Button asChild variant="outline">
                <Link href="/cart">
                  <ShoppingCart className="h-4 w-4" />
                  Cart
                  {getTotalItems() > 0 && (
                    <Badge className="h-5 min-w-5 justify-center px-1.5">
                      {getTotalItems()}
                    </Badge>
                  )}
                </Link>
              </Button>
            }
          />

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-[200px]">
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

          {error && <ErrorMessage message={error} onRetry={fetchProducts} />}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-4 w-3/4 mt-4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No products found"
              description="Try a different search or category."
              action={
                search && (
                  <Button variant="outline" onClick={() => setSearch("")}>
                    Clear search
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="group flex h-full flex-col overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                      {productImageUrl(product) ? (
                        <img
                          src={productImageUrl(product)!}
                          alt={product.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="h-14 w-14 text-muted-foreground/60" />
                        </div>
                      )}
                      <Badge
                        variant={availableUnits(product) > 0 ? "secondary" : "destructive"}
                        className="absolute left-3 top-3 shadow-sm"
                      >
                        {availableUnits(product) > 0
                          ? `${availableUnits(product)} available`
                          : "Out of stock"}
                      </Badge>
                    </div>
                    <CardHeader className="p-4 pb-2">
                      {product.category && (
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                          {product.category.name}
                        </p>
                      )}
                      <CardTitle className="line-clamp-2 text-base leading-snug">
                        {product.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between p-4 pt-0">
                      <p className="mb-4 text-2xl font-bold">
                        {formatCurrency(product.price)}
                      </p>
                      {availableUnits(product) > 0 ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleQuantityChange(product.id, -1)}
                              disabled={!quantities[product.id] || quantities[product.id] <= 0}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="flex-1 text-center font-medium">
                              {quantities[product.id] || 0}
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleQuantityChange(product.id, 1)}
                              disabled={
                                (quantities[product.id] || 0) >= availableUnits(product)
                              }
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <Button
                            className="w-full"
                            onClick={() => handleAddToCart(product)}
                            disabled={!quantities[product.id] || quantities[product.id] <= 0}
                          >
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            Add to Cart
                          </Button>
                        </div>
                      ) : (
                        <Button variant="secondary" className="w-full" disabled>
                          Out of Stock
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}

