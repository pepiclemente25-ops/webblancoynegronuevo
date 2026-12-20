"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { ShopProduct, CartItem } from "@/types/content";

interface CartContextType {
  items: CartItem[];
  addToCart: (product: ShopProduct, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  /** Compras online abiertas. Lo decide la dueña desde el TPV (pestaña P.WEB). */
  comprasActivas: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Las compras online se abren y cierran desde el TPV (pestaña P.WEB): ver /api/compras-estado.
// Mientras no se sabe, están cerradas.

const LOCAL_STORAGE_KEY = "blanco_negro_cart_v1";

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [comprasActivas, setComprasActivas] = useState(false);

  useEffect(() => {
    let cancelado = false;
    fetch("/api/compras-estado", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { activas: false }))
      .then((d) => {
        if (!cancelado) setComprasActivas(Boolean(d?.activas));
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  // Cargar carrito desde localStorage al iniciar
  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("No se pudo leer el carrito local:", e);
    }
  }, []);

  // Guardar en localStorage cada vez que cambie
  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn("No se pudo guardar el carrito local:", e);
    }
  }, [items, isMounted]);

  const addToCart = (product: ShopProduct, quantity = 1) => {
    if (!comprasActivas) return;
    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        isCartOpen,
        setIsCartOpen,
        comprasActivas,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de un CartProvider");
  }
  return context;
}
