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
import { PRODUCTS_SERVICE_URL } from "@/src/utils/constants";
import Link from "next/link";

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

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
        params.category_id = parseInt(selectedCategory, 10);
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
    if (product.stock_quantity < quantity) {
      toast({
        title: "Insufficient stock",
        description: `Only ${product.stock_quantity} items available`,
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
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Store</h1>
              <p className="text-muted-foreground mt-1">
                Browse and shop our products
              </p>
            </div>
            <Link href="/cart">
              <Button variant="outline" className="relative">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Cart
                {getTotalItems() > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center"
                  >
                    {getTotalItems()}
                  </Badge>
                )}
              </Button>
            </Link>
          </div>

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
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center justify-center py-20">
                  <Package className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No products found</p>
                  {search && (
                    <Button variant="outline" onClick={() => setSearch("")}>
                      Clear search
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="h-full flex flex-col hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="aspect-square w-full bg-muted rounded-lg mb-4 overflow-hidden relative">
                        {(() => {
                          const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
                          const imageUrl = primaryImage 
                            ? `${PRODUCTS_SERVICE_URL.replace(/\/$/, '')}${primaryImage.url}`
                            : null;
                          
                          return imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={primaryImage?.alt_text || product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              {product.description ? (
                                <div className="p-4 text-center text-sm text-muted-foreground">
                                  {product.description.substring(0, 100)}
                                  {product.description.length > 100 ? "..." : ""}
                                </div>
                              ) : (
                                <Package className="h-16 w-16 text-muted-foreground" />
                              )}
                            </div>
                          );
                        })()}
                      </div>
                      <CardTitle className="text-lg line-clamp-2">
                        {product.name}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant={product.stock_quantity > 0 ? "default" : "destructive"}>
                          {product.stock_quantity > 0
                            ? `${product.stock_quantity} in stock`
                            : "Out of stock"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-between pt-0">
                      <div className="mb-4">
                        <p className="text-2xl font-bold">{formatCurrency(product.price)}</p>
                        {product.category && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {typeof product.category === 'string' ? product.category : product.category.name}
                          </p>
                        )}
                      </div>
                      {product.stock_quantity > 0 ? (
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
                                (quantities[product.id] || 0) >= product.stock_quantity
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
                        <Button className="w-full" disabled>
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

