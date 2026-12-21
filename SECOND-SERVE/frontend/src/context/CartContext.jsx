import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'ss_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((food, quantity = 1) => {
    let added = 0;
    setItems((prev) => {
      const existing = prev.find((i) => i.food_listing_id === food.id);
      const maxStock = food.quantity_available;
      if (maxStock <= 0) return prev;

      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + quantity);
        added = nextQty - existing.quantity;
        return prev.map((i) =>
          i.food_listing_id === food.id
            ? {
                ...i,
                quantity: nextQty,
                max_quantity: maxStock,
                discounted_price: food.discounted_price,
                original_price: food.original_price,
              }
            : i
        );
      }

      const initialQty = Math.min(maxStock, Math.max(1, quantity));
      added = initialQty;
      return [
        ...prev,
        {
          food_listing_id: food.id,
          name: food.name,
          restaurant_id: food.restaurant_id,
          restaurant_name: food.restaurant_name,
          restaurant_area: food.restaurant_area,
          restaurant_address: food.restaurant_address,
          unit_label: food.unit_label,
          image_url: food.image_url,
          original_price: food.original_price,
          discounted_price: food.discounted_price,
          estimated_weight_kg: food.estimated_weight_kg || 0.5,
          pickup_start: food.pickup_start,
          pickup_end: food.pickup_end,
          consume_by: food.consume_by,
          max_quantity: maxStock,
          quantity: initialQty,
        },
      ];
    });
    return added;
  }, []);

  const updateQuantity = useCallback((foodListingId, nextQty) => {
    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((i) => i.food_listing_id !== foodListingId);
      }
      return prev.map((i) =>
        i.food_listing_id === foodListingId
          ? { ...i, quantity: Math.min(i.max_quantity, nextQty) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((foodListingId) => {
    setItems((prev) => prev.filter((i) => i.food_listing_id !== foodListingId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const lineOrig = item.original_price * item.quantity;
        const lineNow = item.discounted_price * item.quantity;
        return {
          count: acc.count + item.quantity,
          originalTotal: acc.originalTotal + lineOrig,
          subtotal: acc.subtotal + lineNow,
          savings: acc.savings + (lineOrig - lineNow),
          weightKg: acc.weightKg + (item.estimated_weight_kg || 0.5) * item.quantity,
        };
      },
      { count: 0, originalTotal: 0, subtotal: 0, savings: 0, weightKg: 0 }
    );
  }, [items]);

  return (
    <CartContext.Provider
      value={{ items, totals, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
