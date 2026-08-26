import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/Reveal";
import { useShop } from "@/context/ShopContext";
import { valueScore } from "@/lib/shop-engine";
import { PRODUCTS, formatPrice, type Product } from "@/data/products";

/** Top-rated, best-value in-stock products, addable straight to the cart. */
export function FeaturedPicks() {
  const shop = useShop();

  const picks = useMemo(
    () =>
      PRODUCTS.filter((p) => p.availability !== "out_of_stock")
        .slice()
        .sort((a, b) => b.rating - a.rating || valueScore(b) - valueScore(a))
        .slice(0, 4),
    [],
  );

  function add(product: Product) {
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

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-16">
      <Reveal className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Featured picks</h2>
          <p className="mt-2 text-muted-foreground">
            The highest-rated, best-value items in the catalog right now.
          </p>
        </div>
        <Button asChild variant="outline" className="hover-lift gap-2">
          <Link to="/products">
            See everything <ArrowRight className="size-4" />
          </Link>
        </Button>
      </Reveal>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {picks.map((product, i) => (
          <Reveal key={product.id} delay={i * 90}>
            <Card className="card-lift group h-full gap-0 overflow-hidden p-0">
              <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
                <img
                  src={product.image}
                  alt={`${product.category} product: ${product.name}`}
                  loading="lazy"
                  width={768}
                  height={768}
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <Badge className="absolute left-3 top-3 gap-1">
                  <Star className="size-3 fill-current" />
                  {product.rating.toFixed(1)}
                </Badge>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {product.category}
                </p>
                <h3 className="text-sm font-semibold leading-snug">{product.name}</h3>
                <p className="text-base font-semibold">{formatPrice(product.price)}</p>
                <Button
                  size="sm"
                  className="hover-lift mt-auto gap-1"
                  onClick={() => add(product)}
                >
                  <Plus className="size-3.5" /> Add to cart
                </Button>
              </div>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
