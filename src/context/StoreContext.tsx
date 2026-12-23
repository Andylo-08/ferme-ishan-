import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCategories, fetchSettings } from '../lib/api';
import { isProductAvailable } from '../lib/constants';
import type { CartItem, Category, FarmSettings, Product } from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

const DEFAULT_SETTINGS: FarmSettings = {
  id: 'default',
  farm_name: 'FERME ISHAN',
  logo_url: null,
  phone_primary: '+227 96 88 71 39',
  phone_secondary: '+227 97 08 26 43',
  whatsapp_primary: '+227 96 88 71 39',
  whatsapp_secondary: '+227 97 08 26 43',
  location: 'Niamey, Niger, à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey)',
  payment_methods: ['NITA', 'AMANA', 'Espèces'],
  delivery_information:
    'Livraison à domicile à Niamey, selon les modalités et frais confirmés avec la ferme sur WhatsApp. Retrait sur place à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey).',
  opening_hours: null,
  social_links: {},
};

const CART_STORAGE_KEY = 'ferme_ishan_cart_v1';

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && item.product && typeof item.product.id === 'string' && typeof item.quantity === 'number' && item.quantity > 0
    );
  } catch {
    return [];
  }
}

interface StoreContextValue {
  settings: FarmSettings;
  categories: Category[];
  loadingMeta: boolean;
  refreshSettings: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  hasPriceOnRequestItems: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => boolean;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<FarmSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(loadStoredCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await fetchSettings();
      if (data) setSettings(data);
    } catch {
      // Keep default official settings if fetch fails transiently
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch {
      // Keep current state
    }
  }, []);

  useEffect(() => {
    Promise.all([refreshSettings(), refreshCategories()]).finally(() => setLoadingMeta(false));
  }, [refreshSettings, refreshCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = true): boolean => {
      if (!isProductAvailable(product)) {
        notify('Ce produit est actuellement épuisé.', 'error');
        return false;
      }
      const safeQty = Math.max(1, Math.floor(quantity));
      let blocked = false;
      let maxAllowed: number | null = null;

      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        const currentQty = existing ? existing.quantity : 0;
        const desiredQty = currentQty + safeQty;

        if (product.track_stock && product.stock_quantity !== null && desiredQty > product.stock_quantity) {
          blocked = true;
          maxAllowed = product.stock_quantity;
          return prev;
        }

        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id ? { product, quantity: desiredQty } : item
          );
        }
        return [...prev, { product, quantity: desiredQty }];
      });

      if (blocked) {
        notify(`Stock maximum disponible atteint (${maxAllowed} ${product.sale_unit}).`, 'error');
        return false;
      }

      notify(`« ${product.name} » ajouté au panier.`, 'success');
      if (openDrawer) setCartOpen(true);
      return true;
    },
    [notify]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      const nextQty = Math.floor(quantity);
      if (nextQty <= 0) {
        setCart((prev) => prev.filter((i) => i.product.id !== productId));
        return;
      }
      let exceededMax: number | null = null;
      setCart((prev) =>
        prev.map((item) => {
          if (item.product.id !== productId) return item;
          if (
            item.product.track_stock &&
            item.product.stock_quantity !== null &&
            nextQty > item.product.stock_quantity
          ) {
            exceededMax = item.product.stock_quantity;
            return { ...item, quantity: item.product.stock_quantity };
          }
          return { ...item, quantity: nextQty };
        })
      );
      if (exceededMax !== null) {
        notify(`Quantité limitée au stock disponible (${exceededMax}).`, 'error');
      }
    },
    [notify]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const { cartCount, cartSubtotal, hasPriceOnRequestItems } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let unknown = false;
    for (const item of cart) {
      count += item.quantity;
      if (item.product.price_on_request || item.product.price === null) {
        unknown = true;
      } else {
        subtotal += item.product.price * item.quantity;
      }
    }
    return { cartCount: count, cartSubtotal: subtotal, hasPriceOnRequestItems: unknown };
  }, [cart]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        loadingMeta,
        refreshSettings,
        refreshCategories,
        cart,
        cartCount,
        cartSubtotal,
        hasPriceOnRequestItems,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore doit être utilisé dans StoreProvider');
  return ctx;
}
