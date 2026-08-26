import { Star, Plus, GitCompare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AVAILABILITY_LABEL, formatPrice, type Product } from "@/data/products";

interface Props {
  product: Product;
  inCompare: boolean;
  onAdd: () => void;
  onCompare: () => void;
  onOpen: () => void;
}

export function ProductCard({ product, inCompare, onAdd, onCompare, onOpen }: Props) {
  const soldOut = product.availability === "out_of_stock";

  return (
    <Card className="card-lift group flex h-full flex-col overflow-hidden p-0">
      <button
        type="button"
        onClick={onOpen}
        className="group relative aspect-[4/3] overflow-hidden bg-secondary text-left"
        aria-label={`View details for ${product.name}`}
      >
        <img
          src={product.image}
          alt={`${product.category} product: ${product.name}`}
          loading="lazy"
          width={768}
          height={768}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <Badge
          variant={soldOut ? "destructive" : "secondary"}
          className={cn(
            "absolute left-3 top-3",
            product.availability === "low_stock" && "bg-warning text-warning-foreground",
            product.availability === "in_stock" && "bg-success text-success-foreground",
          )}
        >
          {AVAILABILITY_LABEL[product.availability]}
        </Badge>
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {product.category}
            </p>
            <h3 className="text-sm font-semibold leading-snug">{product.name}</h3>
          </div>
          <p className="whitespace-nowrap text-base font-semibold">{formatPrice(product.price)}</p>
        </div>

        <p className="line-clamp-2 text-xs text-muted-foreground">{product.description}</p>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3.5 fill-warning text-warning" />
          <span className="font-medium text-foreground">{product.rating.toFixed(1)}</span>
          <span>({product.reviewCount.toLocaleString()})</span>
          <span className="ml-auto font-mono text-[10px]">{product.id}</span>
        </div>

        <div className="mt-auto flex gap-2 pt-1">
          <Button
            size="sm"
            className="hover-lift flex-1 gap-1 active:scale-95"
            onClick={onAdd}
            disabled={soldOut}
          >
            <Plus className="size-3.5 transition-transform duration-300 group-hover:rotate-90" /> Add
          </Button>
          <Button
            size="sm"
            variant={inCompare ? "default" : "outline"}
            className="hover-lift active:scale-95"
            onClick={onCompare}
            aria-pressed={inCompare}
            aria-label="Toggle compare"
          >
            <GitCompare className="size-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
