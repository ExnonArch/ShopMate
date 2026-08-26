import { z } from "zod";
import {
  PRODUCTS,
  PRODUCTS_BY_ID,
  CATEGORIES,
  formatPrice,
  type Product,
} from "@/data/products";
import {
  budgetStatus,
  cartLines,
  cartTotal,
  compareProducts,
  findAlternative,
  searchProducts,
} from "@/lib/shop-engine";
import type { useShop } from "@/context/ShopContext";

/**
 * ============================================================
 * ShopMate WebMCP tool definitions
 * ============================================================
 * Every tool below runs REAL application logic against the same
 * state the human UI uses. Registered with
 * `document.modelContext.registerTool(...)` in ./useWebMCP.ts
 */

export type ShopApi = ReturnType<typeof useShop>;

export interface ToolResultContent {
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: unknown;
  isError?: boolean;
}

export interface ToolSpec {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  schemaSummary: string;
  annotations: {
    title: string;
    readOnlyHint: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint: boolean;
  };
  validator: z.ZodTypeAny;
  run: (input: unknown, shop: ShopApi) => { summary: string; data: unknown; ok: boolean };
}

const productView = (p: Product) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  currency: p.currency,
  rating: p.rating,
  reviewCount: p.reviewCount,
  availability: p.availability,
  tags: p.tags,
});

function cartSnapshot(shop: ShopApi) {
  const total = cartTotal(shop.items);
  const status = budgetStatus(total, shop.budget);
  return {
    items: cartLines(shop.items).map((l) => ({
      productId: l.productId,
      name: l.product.name,
      unitPrice: l.product.price,
      quantity: l.quantity,
      lineTotal: l.lineTotal,
      category: l.product.category,
    })),
    itemCount: shop.items.reduce((s, i) => s + i.quantity, 0),
    total,
    currency: "USD",
    budget: shop.budget,
    remaining: shop.budget === null ? null : Number((shop.budget - total).toFixed(2)),
    budgetStatus: status,
  };
}

const categoryEnumHint = CATEGORIES.join(" | ");

export const TOOL_SPECS: ToolSpec[] = [
  {
    name: "search_products",
    title: "Search products",
    description:
      "Search the ShopMate product catalog by text query and optional category. Returns matching products with id, name, price, rating, availability and tags. The catalog page visibly updates to show the same results.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free-text search across name, tags and description." },
        category: { type: "string", description: `Optional category: ${categoryEnumHint}` },
        limit: { type: "number", description: "Optional maximum number of results (default 20)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    schemaSummary: "query: string (required), category?: string, limit?: number",
    annotations: {
      title: "Search products",
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({
      query: z.string().min(1, "query must not be empty"),
      category: z.string().optional(),
      limit: z.number().int().positive().max(50).optional(),
    }),
    run: (input, shop) => {
      const { query, category, limit } = input as { query: string; category?: string; limit?: number };
      const results = searchProducts({ query, category, limit: limit ?? 20, sort: "relevance" });
      shop.setView({ query, category: category ?? "all", sort: "relevance" });
      return {
        ok: true,
        summary: `Searched for "${query}"${category ? ` in ${category}` : ""} — ${results.length} match(es).`,
        data: { count: results.length, products: results.map(productView) },
      };
    },
  },
  {
    name: "filter_products",
    title: "Filter products",
    description:
      "Filter products by maximum price, minimum rating, category, and availability. Applies the same filters to the visible catalog page so the human sees exactly what the agent sees.",
    inputSchema: {
      type: "object",
      properties: {
        maxPrice: { type: "number", description: "Maximum unit price in USD." },
        minRating: { type: "number", description: "Minimum star rating, 0-5." },
        category: { type: "string", description: `Optional category: ${categoryEnumHint}` },
        availableOnly: { type: "boolean", description: "Exclude out-of-stock products." },
      },
      additionalProperties: false,
    },
    schemaSummary: "maxPrice?: number, minRating?: number, category?: string, availableOnly?: boolean",
    annotations: {
      title: "Filter products",
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({
      maxPrice: z.number().positive().optional(),
      minRating: z.number().min(0).max(5).optional(),
      category: z.string().optional(),
      availableOnly: z.boolean().optional(),
    }),
    run: (input, shop) => {
      const opts = input as {
        maxPrice?: number;
        minRating?: number;
        category?: string;
        availableOnly?: boolean;
      };
      const results = searchProducts({ ...opts, sort: "price_asc" });
      shop.setView({
        maxPrice: opts.maxPrice ?? null,
        minRating: opts.minRating ?? 0,
        category: opts.category ?? "all",
        availableOnly: opts.availableOnly ?? false,
        sort: "price_asc",
      });
      return {
        ok: true,
        summary: `Filtered catalog (${[
          opts.maxPrice !== undefined ? `≤ ${formatPrice(opts.maxPrice)}` : null,
          opts.minRating !== undefined ? `≥ ${opts.minRating}★` : null,
          opts.category ?? null,
          opts.availableOnly ? "in stock only" : null,
        ]
          .filter(Boolean)
          .join(", ") || "no constraints"}) — ${results.length} match(es).`,
        data: { count: results.length, products: results.map(productView) },
      };
    },
  },
  {
    name: "compare_products",
    title: "Compare products",
    description:
      "Compare selected products by price, rating, category, tags, and value-for-money (rating per dollar). Highlights the cheapest, highest rated, and best value option and fills the comparison tray in the UI.",
    inputSchema: {
      type: "object",
      properties: {
        productIds: {
          type: "array",
          items: { type: "string" },
          minItems: 2,
          description: "Product ids to compare, e.g. [\"p-001\", \"p-003\"].",
        },
      },
      required: ["productIds"],
      additionalProperties: false,
    },
    schemaSummary: "productIds: string[] (min 2)",
    annotations: {
      title: "Compare products",
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({ productIds: z.array(z.string().min(1)).min(2).max(6) }),
    run: (input, shop) => {
      const { productIds } = input as { productIds: string[] };
      const result = compareProducts(productIds);
      shop.setCompareIds(result.items.map((i) => i.id));
      return {
        ok: result.items.length > 0,
        summary: result.summary,
        data: result,
      };
    },
  },
  {
    name: "add_to_cart",
    title: "Add product to cart",
    description:
      "Add a product to the ShopMate cart by product id and quantity. Rejects unknown ids and out-of-stock products. The cart page and header counter update immediately.",
    inputSchema: {
      type: "object",
      properties: {
        productId: { type: "string", description: "Catalog product id, e.g. \"p-042\"." },
        quantity: { type: "number", description: "Quantity to add, 1-99." },
      },
      required: ["productId", "quantity"],
      additionalProperties: false,
    },
    schemaSummary: "productId: string, quantity: number (1-99)",
    annotations: {
      title: "Add product to cart",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    validator: z.object({
      productId: z.string().min(1),
      quantity: z.number().int().min(1).max(99),
    }),
    run: (input, shop) => {
      const { productId, quantity } = input as { productId: string; quantity: number };
      const res = shop.addItem(productId, quantity);
      return {
        ok: res.ok,
        summary: res.message,
        data: { ok: res.ok, message: res.message, product: PRODUCTS_BY_ID[productId] ? productView(PRODUCTS_BY_ID[productId]!) : null },
      };
    },
  },
  {
    name: "remove_from_cart",
    title: "Remove product from cart",
    description:
      "Remove a product from the ShopMate cart by product id. Returns whether the item was present and the resulting cart totals.",
    inputSchema: {
      type: "object",
      properties: { productId: { type: "string", description: "Catalog product id to remove." } },
      required: ["productId"],
      additionalProperties: false,
    },
    schemaSummary: "productId: string",
    annotations: {
      title: "Remove product from cart",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({ productId: z.string().min(1) }),
    run: (input, shop) => {
      const { productId } = input as { productId: string };
      const res = shop.removeItem(productId);
      return { ok: res.ok, summary: res.message, data: { ok: res.ok, message: res.message } };
    },
  },
  {
    name: "update_quantity",
    title: "Update cart quantity",
    description:
      "Change the quantity of a product in the ShopMate cart. Setting a quantity of 0 removes the line entirely.",
    inputSchema: {
      type: "object",
      properties: {
        productId: { type: "string", description: "Catalog product id." },
        quantity: { type: "number", description: "New quantity, 0-99. 0 removes the item." },
      },
      required: ["productId", "quantity"],
      additionalProperties: false,
    },
    schemaSummary: "productId: string, quantity: number (0-99)",
    annotations: {
      title: "Update cart quantity",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({
      productId: z.string().min(1),
      quantity: z.number().int().min(0).max(99),
    }),
    run: (input, shop) => {
      const { productId, quantity } = input as { productId: string; quantity: number };
      const res = shop.setQuantity(productId, quantity);
      return { ok: res.ok, summary: res.message, data: { ok: res.ok, message: res.message } };
    },
  },
  {
    name: "get_cart",
    title: "Get cart",
    description:
      "Return the current cart contents, line totals, item count, currency, budget, remaining budget, and budget status (under, near, over, or no_budget).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    schemaSummary: "no input",
    annotations: {
      title: "Get cart",
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    validator: z.object({}).passthrough(),
    run: (_input, shop) => {
      const snap = cartSnapshot(shop);
      return {
        ok: true,
        summary: `Cart has ${snap.itemCount} item(s) totalling ${formatPrice(snap.total)}${
          snap.budget !== null ? ` against a ${formatPrice(snap.budget)} budget (${snap.budgetStatus})` : ""
        }.`,
        data: snap,
      };
    },
  },
  {
    name: "optimize_cart",
    title: "Optimize cart for budget",
    description:
      "Optimize the cart against a target budget while preserving useful quality and category coverage. Swaps expensive lines for cheaper same-category alternatives, reduces quantities, then drops the worst value items only as a last resort. Applies the changes to the live cart.",
    inputSchema: {
      type: "object",
      properties: { budget: { type: "number", description: "Target cart budget in USD." } },
      required: ["budget"],
      additionalProperties: false,
    },
    schemaSummary: "budget: number (> 0)",
    annotations: {
      title: "Optimize cart for budget",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
    validator: z.object({ budget: z.number().positive() }),
    run: (input, shop) => {
      const { budget } = input as { budget: number };
      if (shop.items.length === 0) {
        return { ok: false, summary: "Cart is empty; nothing to optimize.", data: { budget, changes: [] } };
      }
      const result = shop.optimize(budget);
      return { ok: true, summary: result.message, data: result };
    },
  },
];

/** Suggestion helper used by the cart page (shares tool logic). */
export function alternativeSuggestions(shop: ShopApi) {
  return cartLines(shop.items)
    .map((line) => {
      const alt = findAlternative(line.product);
      if (!alt) return null;
      return {
        current: line.product,
        alternative: alt,
        saving: Number(((line.product.price - alt.price) * line.quantity).toFixed(2)),
      };
    })
    .filter((x): x is { current: Product; alternative: Product; saving: number } => x !== null)
    .sort((a, b) => b.saving - a.saving);
}

export const CATALOG_SIZE = PRODUCTS.length;
