import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Minus, Plus, Trash2, Wand2, Repeat, Scissors, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useShop } from "@/context/ShopContext";
import { alternativeSuggestions } from "@/webmcp/tools";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Smart cart — ShopMate" },
      {
        name: "description",
        content:
          "Review your ShopMate cart, set a budget, and optimize it automatically. Agent tool calls update this cart in real time.",
      },
      { property: "og:title", content: "Smart cart — ShopMate" },
      {
        property: "og:description",
        content: "Budget-aware cart with optimization, alternatives, and live agent updates.",
      },
    ],
  }),
  component: Cart,
});

function Cart() {
  const shop = useShop();
  const { lines, total, budget, status, remaining } = shop;
  const [budgetInput, setBudgetInput] = useState(budget === null ? "" : String(budget));

  const suggestions = useMemo(() => alternativeSuggestions(shop).slice(0, 3), [shop]);
  const progress = budget && budget > 0 ? Math.min(100, (total / budget) * 100) : 0;

  const statusStyles: Record<typeof status, string> = {
    no_budget: "bg-secondary text-secondary-foreground",
    under: "bg-success text-success-foreground",
    near: "bg-warning text-warning-foreground",
    over: "bg-destructive text-destructive-foreground",
  };
  const statusLabel: Record<typeof status, string> = {
    no_budget: "No budget set",
    under: "Under budget",
    near: "Near budget",
    over: "Over budget",
  };

  function applyBudget() {
    const parsed = Number(budgetInput);
    if (budgetInput.trim() === "") {
      shop.setBudget(null);
      toast.info("Budget cleared.");
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter a budget greater than 0.");
      return;
    }
    shop.setBudget(parsed);
    toast.success(`Budget set to ${formatPrice(parsed)}.`);
  }

  function log(tool: string, summary: string, input: unknown, ok = true) {
    shop.logActivity({ actor: "human", tool, summary, input, ok });
  }

  function handleOptimize() {
    const target = budget ?? Number(budgetInput);
    if (!Number.isFinite(target) || target <= 0) {
      toast.error("Set a budget first, then optimize.");
      return;
    }
    if (!lines.length) {
      toast.error("Your cart is empty.");
      return;
    }
    const result = shop.optimize(target);
    log("optimize_cart", result.message, { budget: target });
    toast.success(result.message);
  }

  function handleRemoveExpensive() {
    const threshold = budget && budget > 0 ? budget * 0.35 : 20;
    const toRemove = lines.filter((l) => l.product.price > threshold);
    if (!toRemove.length) {
      toast.info(`Nothing above ${formatPrice(threshold)} in the cart.`);
      return;
    }
    for (const line of toRemove) {
      const res = shop.removeItem(line.productId);
      log("remove_from_cart", res.message, { productId: line.productId }, res.ok);
    }
    toast.success(`Removed ${toRemove.length} item(s) above ${formatPrice(threshold)}.`);
  }

  function handleSwap(currentId: string, alternativeId: string) {
    const line = lines.find((l) => l.productId === currentId);
    const qty = line?.quantity ?? 1;
    const removed = shop.removeItem(currentId);
    log("remove_from_cart", removed.message, { productId: currentId }, removed.ok);
    const added = shop.addItem(alternativeId, qty);
    log("add_to_cart", added.message, { productId: alternativeId, quantity: qty }, added.ok);
    toast.success(added.message);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <header className="animate-fade-up mb-8">
        <h1 className="text-3xl font-semibold">Smart cart</h1>
        <p className="mt-2 text-muted-foreground">
          The same cart state that agents read and mutate through{" "}
          <code className="font-mono text-xs">get_cart</code>,{" "}
          <code className="font-mono text-xs">add_to_cart</code> and{" "}
          <code className="font-mono text-xs">optimize_cart</code>.
        </p>
      </header>

      {lines.length === 0 ? (
        <Card className="animate-fade-up items-center gap-3 p-14 text-center">
          <ShoppingCart className="animate-float size-9 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Your cart is empty</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add products from the catalog, or ask a WebMCP agent to build a cart for you.
          </p>
          <Button asChild className="hover-lift">
            <Link to="/products">Browse the catalog</Link>
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <section className="space-y-3">
            {lines.map((line, idx) => (
              <Card
                key={line.productId}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="card-lift animate-fade-up flex-row items-center gap-4 p-4"
              >
                <img
                  src={line.product.image}
                  alt={line.product.name}
                  loading="lazy"

                  width={768}
                  height={768}
                  className="size-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{line.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {line.product.category} · {formatPrice(line.product.price)} each ·{" "}
                    <span className="font-mono">{line.product.id}</span>
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7"
                      aria-label="Decrease quantity"
                      onClick={() => {
                        const res = shop.setQuantity(line.productId, line.quantity - 1);
                        log("update_quantity", res.message, {
                          productId: line.productId,
                          quantity: line.quantity - 1,
                        });
                      }}
                    >
                      <Minus className="size-3" />
                    </Button>
                    <span className="w-6 text-center text-sm font-medium">{line.quantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7"
                      aria-label="Increase quantity"
                      onClick={() => {
                        const res = shop.setQuantity(line.productId, line.quantity + 1);
                        log("update_quantity", res.message, {
                          productId: line.productId,
                          quantity: line.quantity + 1,
                        });
                      }}
                    >
                      <Plus className="size-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-2 gap-1 text-destructive"
                      onClick={() => {
                        const res = shop.removeItem(line.productId);
                        log("remove_from_cart", res.message, { productId: line.productId }, res.ok);
                        toast.success(res.message);
                      }}
                    >
                      <Trash2 className="size-3.5" /> Remove
                    </Button>
                  </div>
                </div>
                <p className="whitespace-nowrap text-sm font-semibold">
                  {formatPrice(line.lineTotal)}
                </p>
              </Card>
            ))}

            {suggestions.length > 0 && (
              <Card className="gap-3 p-5">
                <h2 className="text-sm font-semibold">Optimization suggestions</h2>
                <ul className="space-y-2">
                  {suggestions.map((s) => (
                    <li
                      key={s.current.id}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-3 text-sm"
                    >
                      <span className="min-w-0 flex-1">
                        Swap <strong>{s.current.name}</strong> for{" "}
                        <strong>{s.alternative.name}</strong> ({s.alternative.rating}★) and save{" "}
                        {formatPrice(s.saving)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={() => handleSwap(s.current.id, s.alternative.id)}
                      >
                        <Repeat className="size-3.5" /> Replace
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </section>

          <aside className="space-y-4">
            <Card className="gap-4 p-5">
              <h2 className="text-sm font-semibold">Summary</h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated shipping</span>
                  <span>{total >= 50 ? "Free" : formatPrice(4.99)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between text-base font-semibold">
                  <span>Estimated total</span>
                  <span>{formatPrice(total >= 50 || total === 0 ? total : total + 4.99)}</span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="budget">Set budget (USD)</Label>
                <div className="flex gap-2">
                  <Input
                    id="budget"
                    inputMode="decimal"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    placeholder="100"
                  />
                  <Button variant="outline" onClick={applyBudget}>
                    Apply
                  </Button>
                </div>
              </div>

              <Badge className={cn("w-fit", statusStyles[status])}>{statusLabel[status]}</Badge>

              {budget !== null && (
                <div className="space-y-2">
                  <Progress value={progress} />
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(total)} of {formatPrice(budget)} used ·{" "}
                    {remaining !== null && remaining >= 0
                      ? `${formatPrice(remaining)} remaining`
                      : `${formatPrice(Math.abs(remaining ?? 0))} over budget`}
                  </p>
                  {status === "over" && (
                    <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs">
                      This cart is over budget. Run “Optimize cart” to bring it back in range.
                    </p>
                  )}
                </div>
              )}
            </Card>

            <Card className="gap-2 p-5">
              <h2 className="text-sm font-semibold">Actions</h2>
              <Button className="gap-2" onClick={handleOptimize}>
                <Wand2 className="size-4" /> Optimize cart
              </Button>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => {
                  if (!suggestions.length) {
                    toast.info("No cheaper same-category alternatives found.");
                    return;
                  }
                  const best = suggestions[0]!;
                  handleSwap(best.current.id, best.alternative.id);
                }}
              >
                <Repeat className="size-4" /> Find better alternative
              </Button>
              <Button variant="outline" className="gap-2" onClick={handleRemoveExpensive}>
                <Scissors className="size-4" /> Remove expensive items
              </Button>
              <Button
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  shop.clearCart();
                  shop.logActivity({
                    actor: "human",
                    tool: "clear_cart",
                    summary: "Cart cleared by the human shopper.",
                    ok: true,
                  });
                }}
              >
                Clear cart
              </Button>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
