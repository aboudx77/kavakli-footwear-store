import { EU_SHOE_SIZES, type EuShoeSize } from '@/types/catalog';

export interface CartItem {
  readonly variantId: string;
  readonly productId: string;
  readonly slugTr: string;
  readonly slugEn: string;
  readonly nameTr: string;
  readonly nameEn: string;
  readonly colorTr: string;
  readonly colorEn: string;
  readonly size: EuShoeSize;
  readonly unitPrice: number;
  readonly image: string;
  readonly maxStock: number;
  readonly quantity: number;
}

export type AddToCartPayload = Omit<CartItem, 'quantity'> & {
  readonly quantity?: number;
};

export interface VariantStockSnapshot {
  readonly variantId: string;
  readonly available: boolean;
  readonly stockQuantity: number;
  readonly unitPrice?: number;
}

const VALID_EU_SIZES = new Set<string>(EU_SHOE_SIZES);

function isValidCartItemRecord(raw: unknown): raw is CartItem {
  if (typeof raw !== 'object' || raw === null) return false;
  const candidate = raw as Record<string, unknown>;

  return (
    typeof candidate.variantId === 'string' &&
    candidate.variantId.length > 0 &&
    typeof candidate.productId === 'string' &&
    candidate.productId.length > 0 &&
    typeof candidate.slugTr === 'string' &&
    typeof candidate.slugEn === 'string' &&
    typeof candidate.nameTr === 'string' &&
    typeof candidate.nameEn === 'string' &&
    typeof candidate.colorTr === 'string' &&
    typeof candidate.colorEn === 'string' &&
    typeof candidate.size === 'string' &&
    VALID_EU_SIZES.has(candidate.size) &&
    typeof candidate.image === 'string' &&
    candidate.image.length > 0 &&
    typeof candidate.unitPrice === 'number' &&
    Number.isFinite(candidate.unitPrice) &&
    candidate.unitPrice >= 0 &&
    typeof candidate.maxStock === 'number' &&
    Number.isFinite(candidate.maxStock) &&
    candidate.maxStock > 0 &&
    typeof candidate.quantity === 'number' &&
    Number.isFinite(candidate.quantity) &&
    candidate.quantity > 0
  );
}

/**
 * Safely parses stored cart JSON, rejecting corrupted objects and clamping
 * quantities cleanly to each variant's maxStock limit.
 */
export function parseStoredCartJson(raw: string | null): readonly CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const sanitized: CartItem[] = [];
    for (const entry of parsed) {
      if (!isValidCartItemRecord(entry)) continue;
      const maxStock = Math.max(1, Math.floor(entry.maxStock));
      const clampedQty = Math.min(
        maxStock,
        Math.max(1, Math.floor(entry.quantity))
      );
      sanitized.push({
        ...entry,
        maxStock,
        quantity: clampedQty,
      });
    }
    return sanitized;
  } catch {
    return [];
  }
}

export function applyAddCartItem(
  current: readonly CartItem[],
  payload: AddToCartPayload
): { nextItems: readonly CartItem[]; addedSnapshot: CartItem | null } {
  if (!Number.isFinite(payload.maxStock) || payload.maxStock <= 0) {
    return { nextItems: current, addedSnapshot: null };
  }

  const maxStock = Math.floor(payload.maxStock);
  const rawQty = payload.quantity ?? 1;
  if (!Number.isFinite(rawQty) || rawQty <= 0) {
    return { nextItems: current, addedSnapshot: null };
  }
  const qtyToAdd = Math.max(1, Math.floor(rawQty));

  const idx = current.findIndex((item) => item.variantId === payload.variantId);
  if (idx >= 0) {
    const existing = current[idx];
    const nextQty = Math.min(maxStock, existing.quantity + qtyToAdd);
    const updatedItem: CartItem = {
      ...existing,
      unitPrice: payload.unitPrice,
      image: payload.image,
      maxStock,
      quantity: nextQty,
    };
    const nextItems = [...current];
    nextItems[idx] = updatedItem;
    return { nextItems, addedSnapshot: updatedItem };
  }

  const createdItem: CartItem = {
    ...payload,
    maxStock,
    quantity: Math.min(maxStock, qtyToAdd),
  };
  return { nextItems: [...current, createdItem], addedSnapshot: createdItem };
}

export function applyUpdateCartQuantity(
  current: readonly CartItem[],
  variantId: string,
  quantity: number
): readonly CartItem[] {
  if (!Number.isFinite(quantity)) return current;
  const targetQty = Math.floor(quantity);

  if (targetQty <= 0) {
    return current.filter((item) => item.variantId !== variantId);
  }

  return current.map((item) =>
    item.variantId === variantId
      ? { ...item, quantity: Math.min(item.maxStock, targetQty) }
      : item
  );
}

/**
 * Reconciles persisted client cart items against authoritative live stock & pricing.
 * Drops unavailable/out-of-stock stale variants without crashing and clamps quantities.
 */
export function reconcileCartItems(
  current: readonly CartItem[],
  snapshots: readonly VariantStockSnapshot[]
): {
  nextItems: readonly CartItem[];
  changed: boolean;
  adjustedOrRemoved: boolean;
} {
  if (snapshots.length === 0 || current.length === 0) {
    return { nextItems: current, changed: false, adjustedOrRemoved: false };
  }

  const byVariant = new Map<string, VariantStockSnapshot>(
    snapshots.map((snap) => [snap.variantId, snap])
  );

  let changed = false;
  let adjustedOrRemoved = false;
  const nextItems: CartItem[] = [];

  for (const item of current) {
    const live = byVariant.get(item.variantId);
    if (!live) {
      nextItems.push(item);
      continue;
    }

    const safeStock = Math.max(0, Math.floor(live.stockQuantity));
    if (!live.available || safeStock <= 0) {
      changed = true;
      adjustedOrRemoved = true;
      continue;
    }

    const nextQty = Math.min(item.quantity, safeStock);
    const nextPrice =
      live.unitPrice !== undefined &&
      Number.isFinite(live.unitPrice) &&
      live.unitPrice >= 0
        ? live.unitPrice
        : item.unitPrice;

    if (nextQty < item.quantity) {
      adjustedOrRemoved = true;
    }

    if (
      nextQty !== item.quantity ||
      safeStock !== item.maxStock ||
      nextPrice !== item.unitPrice
    ) {
      changed = true;
      nextItems.push({
        ...item,
        maxStock: safeStock,
        quantity: nextQty,
        unitPrice: nextPrice,
      });
    } else {
      nextItems.push(item);
    }
  }

  return {
    nextItems: changed ? nextItems : current,
    changed,
    adjustedOrRemoved,
  };
}
