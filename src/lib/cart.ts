import { useSyncExternalStore } from "react";

export interface CartItem { variant_id: string; quantity: number }
const KEY = "dew-cart-v1";
const EMPTY: CartItem[] = [];
let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw)
      ? raw.filter((i): i is CartItem => typeof i?.variant_id === "string" && Number.isInteger(i?.quantity) && i.quantity > 0)
      : [];
  } catch {
    cache = [];
  }
  return cache;
}
function write(items: CartItem[]) {
  cache = items;
  try { window.localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable: keep the cart in memory */ }
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; listener(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}

export const cart = {
  add(variantId: string, quantity = 1, max = 10) {
    const items = read();
    const existing = items.find((i) => i.variant_id === variantId);
    const next = Math.min((existing?.quantity ?? 0) + quantity, max, 10);
    write(existing ? items.map((i) => (i.variant_id === variantId ? { ...i, quantity: next } : i)) : [...items, { variant_id: variantId, quantity: next }]);
  },
  set(variantId: string, quantity: number) {
    write(quantity <= 0 ? read().filter((i) => i.variant_id !== variantId) : read().map((i) => (i.variant_id === variantId ? { ...i, quantity: Math.min(quantity, 10) } : i)));
  },
  remove(variantId: string) { write(read().filter((i) => i.variant_id !== variantId)); },
  clear() { write([]); },
};

/** Cart contents; empty during server rendering and until the browser has loaded. */
export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
