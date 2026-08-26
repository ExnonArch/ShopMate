import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import { Search, SlidersHorizontal, X, Star, PackageOpen } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductCard } from "@/components/ProductCard";
import { useShop } from "@/context/ShopContext";
import { searchProducts, compareProducts } from "@/lib/shop-engine";
import {
  AVAILABILITY_LABEL,
  CATEGORIES,
  PRODUCTS_BY_ID,
  formatPrice,
  type Product,
} from "@/data/products";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Product catalog — ShopMate" },
      {
        name: "description",
        content:
          "Browse ShopMate's local catalog of electronics, stationery, home, accessories, travel, fitness and school products with search, filters and comparison.",
      },
      { property: "og:title", content: "Product catalog — ShopMate" },
      {
        property: "og:description",
        content:
          "Search, filter, compare and add products to a budget-aware cart that WebMCP agents can also control.",
      },
    ],
  }),
  component: Catalog,
});

const MAX_PRICE = 200;

function Catalog() {
  const shop = useShop();
  const { view, setView, resetView, compareIds } = shop;
  const [detail, setDetail] = useState<Product | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(t);
  }, []);

  const results = useMemo(
    () =>
      searchProducts({
        query: view.query,
        category: view.category === "all" ? undefined : view.category,
        maxPrice: view.maxPrice ?? undefined,
        minRating: view.minRating || undefined,
        availableOnly: view.availableOnly,
        sort: view.sort,
      }),
    [view],
  );

  const comparison = useMemo(
    () => (compareIds.length >= 2 ? compareProducts(compareIds) : null),
    [compareIds],
  );

  function handleAdd(product: Product) {
    const res = shop.addItem(product.id, 1);
    shop.logActivity({
      actor: "human",
      tool: "add_to_cart",
      summary: res.message,
      input: { productId: product.id, quantity: 1 },
      ok: res.ok,
    });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  const activeFilters =
    (view.query ? 1 : 0) +
    (view.category !== "all" ? 1 : 0) +
    (view.maxPrice !== null ? 1 : 0) +
    (view.minRating > 0 ? 1 : 0) +
    (view.availableOnly ? 1 : 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <header className="animate-fade-up mb-8">
        <h1 className="text-3xl font-semibold">Product catalog</h1>
        <p className="mt-2 text-muted-foreground">
          The same catalog agents query through <code className="font-mono text-xs">search_products</code>{" "}
          and <code className="font-mono text-xs">filter_products</code>. Agent tool calls update these
          controls live.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            variant={view.category === "all" ? "default" : "outline"}
            size="sm"
            className="hover-lift rounded-full"
            onClick={() => setView({ category: "all" })}
          >
            All
          </Button>
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              variant={view.category === c ? "default" : "outline"}
              size="sm"
              className="hover-lift rounded-full"
              onClick={() => setView({ category: c })}
            >
              {c}
            </Button>
          ))}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        {/* Filters */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="gap-5 p-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">Filters</h2>
              {activeFilters > 0 && (
                <Button variant="ghost" size="sm" className="ml-auto h-7 gap-1" onClick={resetView}>
                  <X className="size-3" /> Reset
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="q">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="q"
                  value={view.query}
                  onChange={(e) => setView({ query: e.target.value })}
                  placeholder="backpack, notebook…"
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={view.category} onValueChange={(v) => setView({ category: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>
                Max price:{" "}
                <span className="font-normal text-muted-foreground">
                  {view.maxPrice === null ? "any" : formatPrice(view.maxPrice)}
                </span>
              </Label>
              <Slider
                value={[view.maxPrice ?? MAX_PRICE]}
                min={5}
                max={MAX_PRICE}
                step={5}
                onValueChange={([v]) => setView({ maxPrice: v === MAX_PRICE ? null : (v ?? null) })}
              />
            </div>

            <div className="space-y-3">
              <Label>
                Minimum rating:{" "}
                <span className="font-normal text-muted-foreground">
                  {view.minRating === 0 ? "any" : `${view.minRating.toFixed(1)}★`}
                </span>
              </Label>
              <Slider
                value={[view.minRating]}
                min={0}
                max={5}
                step={0.5}
                onValueChange={([v]) => setView({ minRating: v ?? 0 })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="avail">In stock only</Label>
              <Switch
                id="avail"
                checked={view.availableOnly}
                onCheckedChange={(v) => setView({ availableOnly: v })}
              />
            </div>
          </Card>

          {comparison && (
            <Card className="gap-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Comparison</h2>
                <Button variant="ghost" size="sm" onClick={() => shop.setCompareIds([])}>
                  Clear
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{comparison.summary}</p>
              <ul className="space-y-2 text-xs">
                {comparison.items.map((i) => (
                  <li key={i.id} className="rounded-lg border border-border p-2">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-muted-foreground">
                      {formatPrice(i.price)} · {i.rating}★ · value {i.valueScore}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {i.id === comparison.cheapestId && <Badge variant="secondary">Cheapest</Badge>}
                      {i.id === comparison.highestRatedId && (
                        <Badge variant="secondary">Top rated</Badge>
                      )}
                      {i.id === comparison.bestValueId && <Badge>Best value</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>

        {/* Results */}
        <section>
          {activeFilters > 0 && (
            <div className="animate-fade-up mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Active
              </span>
              {view.query && (
                <FilterChip label={`"${view.query}"`} onClear={() => setView({ query: "" })} />
              )}
              {view.category !== "all" && (
                <FilterChip label={view.category} onClear={() => setView({ category: "all" })} />
              )}
              {view.maxPrice !== null && (
                <FilterChip
                  label={`under ${formatPrice(view.maxPrice)}`}
                  onClear={() => setView({ maxPrice: null })}
                />
              )}
              {view.minRating > 0 && (
                <FilterChip
                  label={`${view.minRating.toFixed(1)}★ and up`}
                  onClear={() => setView({ minRating: 0 })}
                />
              )}
              {view.availableOnly && (
                <FilterChip label="in stock" onClear={() => setView({ availableOnly: false })} />
              )}
              <Button variant="ghost" size="sm" className="h-7" onClick={resetView}>
                Clear all
              </Button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {results.length} product{results.length === 1 ? "" : "s"}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <Label htmlFor="sort" className="text-sm text-muted-foreground">
                Sort
              </Label>
              <Select
                value={view.sort}
                onValueChange={(v) => setView({ sort: v as typeof view.sort })}
              >
                <SelectTrigger id="sort" className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevance</SelectItem>
                  <SelectItem value="price_asc">Price: low to high</SelectItem>
                  <SelectItem value="price_desc">Price: high to low</SelectItem>
                  <SelectItem value="rating_desc">Rating</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {!ready ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="gap-3 p-0">
                  <Skeleton className="aspect-[4/3] w-full rounded-b-none" />
                  <div className="space-y-2 p-4">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : results.length === 0 ? (
            <Card className="items-center gap-3 p-12 text-center">
              <PackageOpen className="size-8 text-muted-foreground" />
              <h2 className="text-lg font-semibold">No products match these filters</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try a broader search term, raise the price limit, or lower the minimum rating.
              </p>
              <Button variant="outline" onClick={resetView}>
                Reset filters
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((product, i) => (
                <div
                  key={`${product.id}-${view.sort}`}
                  className="animate-fade-up"
                  style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                >
                  <ProductCard
                    product={product}
                    inCompare={compareIds.includes(product.id)}
                    onAdd={() => handleAdd(product)}
                    onCompare={() => shop.toggleCompare(product.id)}
                    onOpen={() => setDetail(product)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{detail.name}</DialogTitle>
                <DialogDescription>
                  {detail.category} · <span className="font-mono text-xs">{detail.id}</span>
                </DialogDescription>
              </DialogHeader>
              <img
                src={detail.image}
                alt={detail.name}
                loading="lazy"
                width={768}
                height={768}
                className="aspect-[16/9] w-full rounded-xl object-cover"
              />
              <p className="text-sm text-muted-foreground">{detail.description}</p>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-lg font-semibold">{formatPrice(detail.price)}</span>
                <span className="flex items-center gap-1">
                  <Star className="size-4 fill-warning text-warning" />
                  {detail.rating.toFixed(1)} ({detail.reviewCount.toLocaleString()})
                </span>
                <Badge variant="secondary">{AVAILABILITY_LABEL[detail.availability]}</Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                {detail.tags.map((t) => (
                  <Badge key={t} variant="outline" className="font-mono text-[10px]">
                    {t}
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={detail.availability === "out_of_stock"}
                  onClick={() => {
                    handleAdd(detail);
                    setDetail(null);
                  }}
                >
                  Add to cart
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    shop.toggleCompare(detail.id);
                    setDetail(null);
                  }}
                >
                  {compareIds.includes(detail.id) ? "Remove from compare" : "Compare"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Small removable chip describing one active catalog filter. */
function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="hover-lift inline-flex items-center gap-1 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium transition-colors hover:bg-secondary"
    >
      {label}
      <X className="size-3" />
    </button>
  );
}
