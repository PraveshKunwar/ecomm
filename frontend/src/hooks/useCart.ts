"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./useAuth";
import { ordersService } from "@/src/services/orders.api";
import { productsService } from "@/src/services/products.api";
import { Cart, Product } from "@/src/types";
import { useToast } from "@/src/components/ui/use-toast";

const CART_ID_KEY = "cart_id";

export const useCart = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartItems, setCartItems] = useState<
    Array<{
      product: Product;
      quantity: number;
      unit_price: number;
    }>
  >([]);
  const [loading, setLoading] = useState(false);

  const getOrCreateCartId = (): string => {
    let cartId = localStorage.getItem(CART_ID_KEY);
    if (!cartId) {
      cartId = crypto.randomUUID();
      localStorage.setItem(CART_ID_KEY, cartId);
    }
    return cartId;
  };

  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      const cartId = getOrCreateCartId();
      const cartData = await ordersService.getCart(cartId);
      setCart(cartData);

      if (cartData.items && Array.isArray(cartData.items) && cartData.items.length > 0) {
        const itemsWithProducts = await Promise.all(
          cartData.items.map(async (item: any) => {
            try {
              const product = await productsService.getProduct(item.product_id);
              return {
                product,
                quantity: item.quantity || 1,
                unit_price: item.unit_price || product.price,
              };
            } catch (error) {
              console.error(`Failed to fetch product ${item.product_id}:`, error);
              return null;
            }
          })
        );
        setCartItems(itemsWithProducts.filter((item) => item !== null));
      } else {
        setCartItems([]);
      }
    } catch (error: unknown) {
      const err = error as { response?: { status?: number } };
      if (err.response?.status !== 404) {
        console.error("Failed to fetch cart:", error);
      }
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId: string, quantity: number = 1) => {
    try {
      setLoading(true);
      const cartId = getOrCreateCartId();
      await ordersService.addToCart(cartId, productId, quantity);
      await fetchCart();
      toast({
        title: "Added to cart",
        variant: "success",
        description: "Product added to your cart successfully",
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast({
        title: "Error",
        description: err.message || "Failed to add product to cart",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (productId: string) => {
    try {
      setLoading(true);
      const cartId = getOrCreateCartId();
      await ordersService.removeFromCart(cartId, productId);
      await fetchCart();
      toast({
        title: "Removed from cart",
        variant: "success",
        description: "Product removed from your cart",
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast({
        title: "Error",
        description: err.message || "Failed to remove product from cart",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    try {
      setLoading(true);
      const cartId = getOrCreateCartId();
      await ordersService.clearCart(cartId);
      setCart(null);
      setCartItems([]);
      toast({
        title: "Cart cleared",
        variant: "success",
        description: "Your cart has been cleared",
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast({
        title: "Error",
        description: err.message || "Failed to clear cart",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getTotalItems = () => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  };

  const getTotalAmount = () => {
    return cartItems.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );
  };

  return {
    cart,
    cartItems,
    loading,
    addToCart,
    removeFromCart,
    clearCart,
    fetchCart,
    getTotalItems,
    getTotalAmount,
  };
};

