'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { calculateLineTotal, roundCurrency } from '@/lib/utils/pricing';
import {
  applyAddCartItem,
  applyUpdateCartQuantity,
  parseStoredCartJson,
  reconcileCartItems,
  type AddToCartPayload,
  type CartItem,
  type VariantStockSnapshot,
} from './utils';

export type {
  AddToCartPayload,
  CartItem,
  VariantStockSnapshot,
} from './utils';

const CART_STORAGE_KEY = 'kavakli_cart_v1';

interface CartContextValue {
  readonly items: readonly CartItem[];
  readonly totalCount: number;
  readonly subtotal: number;
  readonly isBagOpen: boolean;
  readonly toastItem: CartItem | null;
  readonly stockNotice: boolean;
  readonly addItem: (payload: AddToCartPayload) => void;
  readonly updateQuantity: (variantId: string, quantity: number) => void;
  readonly removeItem: (variantId: string) => void;
  readonly clearCart: () => void;
  readonly reconcileStock: () => Promise<void>;
  readonly openBag: () => void;
  readonly closeBag: () => void;
  readonly dismissToast: () => void;
  readonly dismissStockNotice: () => void;
}

const EMPTY_CART: readonly CartItem[] = [];
let cachedRawJson: string | null = null;
let cachedParsedItems: readonly CartItem[] = EMPTY_CART;
const listeners = new Set<() => void>();

function notifyCartListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readCartSnapshot(): readonly CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRawJson) return cachedParsedItems;
    cachedRawJson = raw;
    if (!raw) {
      cachedParsedItems = EMPTY_CART;
      return cachedParsedItems;
    }
    const parsed = parseStoredCartJson(raw);
    cachedParsedItems = parsed.length > 0 ? parsed : EMPTY_CART;
    return cachedParsedItems;
  } catch {
    cachedRawJson = null;
    cachedParsedItems = EMPTY_CART;
    return EMPTY_CART;
  }
}

function writeCartSnapshot(nextItems: readonly CartItem[]): void {
  const serialized = JSON.stringify(nextItems);
  cachedRawJson = serialized;
  cachedParsedItems = nextItems.length > 0 ? nextItems : EMPTY_CART;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota exceptions
    }
  }
  notifyCartListeners();
}

function subscribeToCart(callback: () => void): () => void {
  listeners.add(callback);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(callback);
    };
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY) {
      cachedRawJson = null;
      cachedParsedItems = EMPTY_CART;
      callback();
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', handleStorage);
  };
}

function getServerCartSnapshot(): readonly CartItem[] {
  return EMPTY_CART;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const items = useSyncExternalStore(
    subscribeToCart,
    readCartSnapshot,
    getServerCartSnapshot
  );
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [toastItem, setToastItem] = useState<CartItem | null>(null);
  const [stockNotice, setStockNotice] = useState(false);
  const isReconcilingRef = useRef(false);

  useEffect(() => {
    if (!toastItem) return;
    const timer = window.setTimeout(() => setToastItem(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastItem]);

  const reconcileStock = useCallback(async () => {
    const current = readCartSnapshot();
    if (current.length === 0 || isReconcilingRef.current) return;

    isReconcilingRef.current = true;
    try {
      const res = await fetch('/api/cart/reconcile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variantIds: current.map((item) => item.variantId),
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        snapshots?: readonly VariantStockSnapshot[];
      };
      if (!Array.isArray(data.snapshots)) return;

      const latest = readCartSnapshot();
      const { nextItems, changed, adjustedOrRemoved } = reconcileCartItems(
        latest,
        data.snapshots
      );
      if (changed) {
        writeCartSnapshot(nextItems);
      }
      if (adjustedOrRemoved) {
        setStockNotice(true);
      }
    } catch {
      // Offline / transient network errors never wipe valid client bag state
    } finally {
      isReconcilingRef.current = false;
    }
  }, []);

  const addItem = useCallback((payload: AddToCartPayload) => {
    const current = readCartSnapshot();
    const { nextItems, addedSnapshot } = applyAddCartItem(current, payload);
    if (!addedSnapshot) return;
    setStockNotice(false);
    writeCartSnapshot(nextItems);
    setToastItem(addedSnapshot);
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    const current = readCartSnapshot();
    const next = applyUpdateCartQuantity(current, variantId, quantity);
    writeCartSnapshot(next);
  }, []);

  const removeItem = useCallback((variantId: string) => {
    const current = readCartSnapshot();
    writeCartSnapshot(current.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setStockNotice(false);
    writeCartSnapshot(EMPTY_CART);
  }, []);

  const openBag = useCallback(() => {
    setToastItem(null);
    setIsBagOpen(true);
    void reconcileStock();
  }, [reconcileStock]);

  const closeBag = useCallback(() => {
    setIsBagOpen(false);
  }, []);

  const dismissToast = useCallback(() => {
    setToastItem(null);
  }, []);

  const dismissStockNotice = useCallback(() => {
    setStockNotice(false);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      roundCurrency(
        items.reduce(
          (sum, item) =>
            sum + calculateLineTotal(item.unitPrice, item.quantity),
          0
        )
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        isBagOpen,
        toastItem,
        stockNotice,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        reconcileStock,
        openBag,
        closeBag,
        dismissToast,
        dismissStockNotice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
