import {
  PRODUCTS,
  PRODUCTS_BY_ID,
  type Product,
  type Category,
  CATEGORIES,
} from "@/data/products";

/**
 * Pure shopping logic shared by the human UI and the WebMCP tool layer.
 * Both call the exact same functions, so an agent action and a click
 * produce identical results.
 */

export interface SearchOptions {
  query?: string | undefined;
  category?: string | undefined;
  maxPrice?: number | undefined;
  minPrice?: number | undefined;
  minRating?: number | undefined;
  availableOnly?: boolean | undefined;
  sort?: "relevance" | "price_asc" | "price_desc" | "rating_desc" | undefined;
  limit?: number | undefined;
}

export function normalizeCategory(value?: string): Category | undefined {
  if (!value) return undefined;
  return CATEGORIES.find((c) => c.toLowerCase() === value.trim().toLowerCase());
}

export function relevanceScore(product: Product, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const terms = q.split(/\s+/).filter(Boolean);
  let score = 0;
  for (const term of terms) {
    if (product.name.toLowerCase().includes(term)) score += 6;
    if (product.tags.some((t) => t.includes(term))) score += 4;
    if (product.category.toLowerCase().includes(term)) score += 3;
    if (product.description.toLowerCase().includes(term)) score += 2;
  }
  return score;
}

export function searchProducts(options: SearchOptions, source: Product[] = PRODUCTS): Product[] {
  const category = normalizeCategory(options.category);
  const query = options.query?.trim() ?? "";

  let results = source.filter((p) => {
    if (category && p.category !== category) return false;
    if (options.maxPrice !== undefined && p.price > options.maxPrice) return false;
    if (options.minPrice !== undefined && p.price < options.minPrice) return false;
    if (options.minRating !== undefined && p.rating < options.minRating) return false;
    if (options.availableOnly && p.availability === "out_of_stock") return false;
    if (query && relevanceScore(p, query) === 0) return false;
    return true;
  });

  const sort = options.sort ?? (query ? "relevance" : "rating_desc");
  results = [...results].sort((a, b) => {
    switch (sort) {
      case "price_asc":
        return a.price - b.price;
      case "price_desc":
        return b.price - a.price;
      case "rating_desc":
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      default:
        return (
          relevanceScore(b, query) - relevanceScore(a, query) ||
          b.rating - a.rating
        );
    }
  });

  return options.limit ? results.slice(0, options.limit) : results;
}

export interface ComparisonRow {
  id: string;
  name: string;
  category: string;
  price: number;
  rating: number;
  reviewCount: number;
  availability: string;
  tags: string[];
  valueScore: number;
}

export interface ComparisonResult {
  items: ComparisonRow[];
  missingIds: string[];
  cheapestId: string | null;
  highestRatedId: string | null;
  bestValueId: string | null;
  summary: string;
}

/** Value = rating per dollar, scaled for readability. */
export function valueScore(product: Product): number {
  return Number(((product.rating / Math.max(product.price, 1)) * 100).toFixed(2));
}

export function compareProducts(productIds: string[]): ComparisonResult {
  const found: Product[] = [];
  const missingIds: string[] = [];
  for (const id of productIds) {
    const p = PRODUCTS_BY_ID[id];
    if (p) found.push(p);
    else missingIds.push(id);
  }

  const items: ComparisonRow[] = found.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    rating: p.rating,
    reviewCount: p.reviewCount,
    availability: p.availability,
    tags: p.tags,
    valueScore: valueScore(p),
  }));

  const cheapest = items.reduce<ComparisonRow | null>(
    (acc, i) => (!acc || i.price < acc.price ? i : acc),
    null,
  );
  const highestRated = items.reduce<ComparisonRow | null>(
    (acc, i) => (!acc || i.rating > acc.rating ? i : acc),
    null,
  );
  const bestValue = items.reduce<ComparisonRow | null>(
    (acc, i) => (!acc || i.valueScore > acc.valueScore ? i : acc),
    null,
  );

  const summary = items.length
    ? `Compared ${items.length} product(s). Cheapest: ${cheapest?.name}. Highest rated: ${highestRated?.name}. Best value: ${bestValue?.name}.`
    : "No matching products to compare.";

  return {
    items,
    missingIds,
    cheapestId: cheapest?.id ?? null,
    highestRatedId: highestRated?.id ?? null,
    bestValueId: bestValue?.id ?? null,
    summary,
  };
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CartLineView extends CartLine {
  product: Product;
  lineTotal: number;
}

export function cartLines(items: CartLine[]): CartLineView[] {
  return items
    .map((item) => {
      const product = PRODUCTS_BY_ID[item.productId];
      if (!product) return null;
      return { ...item, product, lineTotal: Number((product.price * item.quantity).toFixed(2)) };
    })
    .filter((x): x is CartLineView => x !== null);
}

export function cartTotal(items: CartLine[]): number {
  return Number(cartLines(items).reduce((sum, l) => sum + l.lineTotal, 0).toFixed(2));
}

export function cartItemCount(items: CartLine[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

export type BudgetStatus = "no_budget" | "under" | "near" | "over";

export function budgetStatus(total: number, budget: number | null): BudgetStatus {
  if (budget === null || budget <= 0) return "no_budget";
  if (total > budget) return "over";
  if (total >= budget * 0.85) return "near";
  return "under";
}

/** Cheaper product in the same category with acceptable quality. */
export function findAlternative(product: Product, maxPrice?: number): Product | null {
  const candidates = PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      p.category === product.category &&
      p.availability !== "out_of_stock" &&
      p.price < product.price &&
      (maxPrice === undefined || p.price <= maxPrice) &&
      p.rating >= Math.min(product.rating - 0.6, 4.0),
  );
  if (!candidates.length) return null;
  return candidates.sort((a, b) => valueScore(b) - valueScore(a))[0] ?? null;
}

export interface OptimizeChange {
  action: "swapped" | "reduced_quantity" | "removed";
  productId: string;
  productName: string;
  replacementId?: string;
  replacementName?: string;
  saved: number;
}

export interface OptimizeResult {
  budget: number;
  originalTotal: number;
  newTotal: number;
  saved: number;
  withinBudget: boolean;
  changes: OptimizeChange[];
  items: CartLine[];
  message: string;
}

/**
 * Greedy budget optimisation:
 * 1. swap expensive lines for cheaper same-category alternatives,
 * 2. reduce quantities above 1,
 * 3. drop the worst value-per-dollar lines last, keeping one item per category.
 */
export function optimizeCart(items: CartLine[], budget: number): OptimizeResult {
  const originalTotal = cartTotal(items);
  let working: CartLine[] = items.map((i) => ({ ...i }));
  const changes: OptimizeChange[] = [];

  const totalNow = () => cartTotal(working);

  // 1. swaps, most expensive line first
  const bySpend = () =>
    cartLines(working).sort((a, b) => b.lineTotal - a.lineTotal);

  for (const line of bySpend()) {
    if (totalNow() <= budget) break;
    const alt = findAlternative(line.product);
    if (!alt) continue;
    const saved = Number(((line.product.price - alt.price) * line.quantity).toFixed(2));
    // Swap the line onto the alternative. If that alternative is already in the
    // cart, merge the quantities instead of creating a duplicate line.
    const existingAlt = working.find((i) => i.productId === alt.id);
    if (existingAlt) {
      working = working
        .filter((i) => i.productId !== line.productId)
        .map((i) =>
          i.productId === alt.id
            ? { ...i, quantity: Math.min(99, i.quantity + line.quantity) }
            : i,
        );
    } else {
      working = working.map((i) =>
        i.productId === line.productId ? { ...i, productId: alt.id } : i,
      );
    }

    changes.push({
      action: "swapped",
      productId: line.product.id,
      productName: line.product.name,
      replacementId: alt.id,
      replacementName: alt.name,
      saved,
    });
  }

  // 2. quantity reductions
  for (const line of bySpend()) {
    if (totalNow() <= budget) break;
    if (line.quantity <= 1) continue;
    const newQty = 1;
    const saved = Number((line.product.price * (line.quantity - newQty)).toFixed(2));
    working = working.map((i) =>
      i.productId === line.productId ? { ...i, quantity: newQty } : i,
    );
    changes.push({
      action: "reduced_quantity",
      productId: line.product.id,
      productName: line.product.name,
      saved,
    });
  }

  // 3. removals, worst value first, keeping category coverage where possible
  while (totalNow() > budget) {
    const lines = cartLines(working);
    if (!lines.length) break;
    const categoryCounts = lines.reduce<Record<string, number>>((acc, l) => {
      acc[l.product.category] = (acc[l.product.category] ?? 0) + 1;
      return acc;
    }, {});
    const droppable = lines.filter((l) => (categoryCounts[l.product.category] ?? 0) > 1);
    const pool = droppable.length ? droppable : lines;
    const worst = pool.sort(
      (a, b) => valueScore(a.product) - valueScore(b.product) || b.lineTotal - a.lineTotal,
    )[0];
    if (!worst) break;
    working = working.filter((i) => i.productId !== worst.productId);
    changes.push({
      action: "removed",
      productId: worst.product.id,
      productName: worst.product.name,
      saved: worst.lineTotal,
    });
  }

  const newTotal = totalNow();
  return {
    budget,
    originalTotal,
    newTotal,
    saved: Number((originalTotal - newTotal).toFixed(2)),
    withinBudget: newTotal <= budget,
    changes,
    items: working,
    message: changes.length
      ? `Applied ${changes.length} change(s); total is now ${newTotal} (budget ${budget}).`
      : originalTotal <= budget
        ? "Cart already fits the budget; no changes needed."
        : "Could not reach the budget without emptying the cart.",
  };
}
