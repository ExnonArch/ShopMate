import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  budgetStatus,
  cartItemCount,
  cartLines,
  cartTotal,
  optimizeCart as runOptimize,
  type CartLine,
  type OptimizeResult,
} from "@/lib/shop-engine";
import { PRODUCTS_BY_ID } from "@/data/products";

const STORAGE_KEY = "shopmate.cart.v1";

export interface CatalogView {
  query: string;
  category: string;
  maxPrice: number | null;
  minRating: number;
  availableOnly: boolean;
  sort: "relevance" | "price_asc" | "price_desc" | "rating_desc";
}

export const DEFAULT_VIEW: CatalogView = {
  query: "",
  category: "all",
  maxPrice: null,
  minRating: 0,
  availableOnly: false,
  sort: "relevance",
};

export type ActorKind = "agent" | "human";

export interface ActivityEvent {
  id: string;
  at: number;
  actor: ActorKind;
  tool: string;
  summary: string;
  input?: unknown;
  ok: boolean;
}

interface ShopState {
  items: CartLine[];
  budget: number | null;
  view: CatalogView;
  compareIds: string[];
  activity: ActivityEvent[];
  hydrated: boolean;
}

interface ShopActions {
  addItem: (productId: string, quantity?: number) => { ok: boolean; message: string };
  removeItem: (productId: string) => { ok: boolean; message: string };
  setQuantity: (productId: string, quantity: number) => { ok: boolean; message: string };
  clearCart: () => void;
  setBudget: (budget: number | null) => void;
  setView: (patch: Partial<CatalogView>) => void;
  resetView: () => void;
  toggleCompare: (productId: string) => void;
  setCompareIds: (ids: string[]) => void;
  optimize: (budget: number) => OptimizeResult;
  logActivity: (event: Omit<ActivityEvent, "id" | "at">) => void;
  clearActivity: () => void;
}

interface ShopDerived {
  lines: ReturnType<typeof cartLines>;
  total: number;
  itemCount: number;
  status: ReturnType<typeof budgetStatus>;
  remaining: number | null;
}

type ShopContextValue = ShopState & ShopActions & ShopDerived;

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [budget, setBudgetState] = useState<number | null>(null);
  const [view, setViewState] = useState<CatalogView>(DEFAULT_VIEW);
  const [compareIds, setCompareIdsState] = useState<string[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const seq = useRef(0);

  // Hydrate from localStorage on the client only (SSR safe).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CartLine[]; budget?: number | null };
        if (Array.isArray(parsed.items)) {
          setItems(
            parsed.items.filter(
              (i) => typeof i?.productId === "string" && PRODUCTS_BY_ID[i.productId] && i.quantity > 0,
            ),
          );
        }
        if (typeof parsed.budget === "number" || parsed.budget === null) {
          setBudgetState(parsed.budget ?? null);
        }
      }
    } catch {
      // corrupted storage: start clean rather than crash
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, budget }));
    } catch {
      // storage full or blocked: cart still works for this session
    }
  }, [items, budget, hydrated]);

  // Live mirror of the cart so tool handlers can read the current lines
  // synchronously, without waiting for a state updater to run.
  const itemsRef = useRef(items);
  itemsRef.current = items;


  const logActivity = useCallback((event: Omit<ActivityEvent, "id" | "at">) => {
    seq.current += 1;
    const entry: ActivityEvent = { ...event, id: `evt-${seq.current}`, at: Date.now() };
    setActivity((prev) => [entry, ...prev].slice(0, 60));
  }, []);

  const clearActivity = useCallback(() => setActivity([]), []);

  const addItem = useCallback<ShopActions["addItem"]>((productId, quantity = 1) => {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return { ok: false, message: `Unknown product id "${productId}".` };
    if (product.availability === "out_of_stock")
      return { ok: false, message: `${product.name} is out of stock.` };
    const qty = Math.max(1, Math.min(99, Math.round(quantity)));
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing)
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.min(99, i.quantity + qty) } : i,
        );
      return [...prev, { productId, quantity: qty }];
    });
    return { ok: true, message: `Added ${qty} × ${product.name} to the cart.` };
  }, []);

  const removeItem = useCallback<ShopActions["removeItem"]>((productId) => {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return { ok: false, message: `Unknown product id "${productId}".` };
    // Read presence from the live ref, not from inside the state updater:
    // updaters can run after this function returns (and twice in StrictMode).
    const existed = itemsRef.current.some((i) => i.productId === productId);
    if (!existed) return { ok: false, message: `${product.name} was not in the cart.` };
    setItems((prev) => prev.filter((i) => i.productId !== productId));
    return { ok: true, message: `Removed ${product.name} from the cart.` };
  }, []);


  const setQuantity = useCallback<ShopActions["setQuantity"]>((productId, quantity) => {
    const product = PRODUCTS_BY_ID[productId];
    if (!product) return { ok: false, message: `Unknown product id "${productId}".` };
    const qty = Math.round(quantity);
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return { ok: true, message: `Removed ${product.name} (quantity set to 0).` };
    }
    const clamped = Math.min(99, qty);
    setItems((prev) => {
      const exists = prev.some((i) => i.productId === productId);
      if (!exists) return [...prev, { productId, quantity: clamped }];
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i));
    });
    return { ok: true, message: `${product.name} quantity set to ${clamped}.` };
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const setBudget = useCallback((value: number | null) => {
    setBudgetState(value === null || Number.isNaN(value) ? null : Math.max(0, value));
  }, []);

  const setView = useCallback((patch: Partial<CatalogView>) => {
    setViewState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetView = useCallback(() => setViewState(DEFAULT_VIEW), []);

  const toggleCompare = useCallback((productId: string) => {
    setCompareIdsState((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId].slice(-4),
    );
  }, []);

  const setCompareIds = useCallback((ids: string[]) => setCompareIdsState(ids.slice(0, 6)), []);

  const optimize = useCallback<ShopActions["optimize"]>(
    (targetBudget) => {
      const result = runOptimize(items, targetBudget);
      setItems(result.items);
      setBudgetState(targetBudget);
      return result;
    },
    [items],
  );

  const derived = useMemo<ShopDerived>(() => {
    const total = cartTotal(items);
    return {
      lines: cartLines(items),
      total,
      itemCount: cartItemCount(items),
      status: budgetStatus(total, budget),
      remaining: budget === null ? null : Number((budget - total).toFixed(2)),
    };
  }, [items, budget]);

  const value = useMemo<ShopContextValue>(
    () => ({
      items,
      budget,
      view,
      compareIds,
      activity,
      hydrated,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      setBudget,
      setView,
      resetView,
      toggleCompare,
      setCompareIds,
      optimize,
      logActivity,
      clearActivity,
      ...derived,
    }),
    [
      items,
      budget,
      view,
      compareIds,
      activity,
      hydrated,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      setBudget,
      setView,
      resetView,
      toggleCompare,
      setCompareIds,
      optimize,
      logActivity,
      clearActivity,
      derived,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside <ShopProvider>");
  return ctx;
}
