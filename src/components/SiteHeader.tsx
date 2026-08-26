import { Link } from "@tanstack/react-router";
import { ShoppingCart, Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useShop } from "@/context/ShopContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Catalog" },
  { to: "/cart", label: "Cart" },
  { to: "/webmcp", label: "WebMCP" },
  { to: "/relations", label: "Connections" },
] as const;

export function SiteHeader() {
  const { itemCount } = useShop();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto grid h-20 w-full max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4">
        <Link
          to="/"
          className="hover-lift flex items-center gap-2"
          aria-label="ShopMate home"
        >
          <img
            src="/favicon.png"
            alt=""
            width={128}
            height={128}
            className="h-14 w-auto"
          />
          <span className="text-2xl font-bold tracking-tight text-primary">
            ShopMate
          </span>
        </Link>

        {/* Centered navigation */}
        <nav className="hidden items-center justify-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="relative rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all duration-200 after:absolute after:bottom-1 after:left-3 after:right-3 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform after:duration-300 hover:-translate-y-0.5 hover:bg-secondary hover:text-foreground hover:after:scale-x-100"
              activeProps={{
                className:
                  "bg-secondary text-foreground shadow-[var(--shadow-soft)] after:scale-x-100",
              }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-1">
          <ThemeToggle />
          <Button asChild variant="outline" size="sm" className="hover-lift relative gap-2">
            <Link to="/cart">
              <ShoppingCart className="size-4 transition-transform duration-300 group-hover:scale-110" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <Badge
                  key={itemCount}
                  className="animate-bump ml-1 h-5 min-w-5 justify-center px-1.5"
                >
                  {itemCount}
                </Badge>
              )}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation"
            onClick={() => setOpen((v) => !v)}
          >
            <Menu className="size-4" />
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "overflow-hidden border-t border-border/70 transition-all duration-300 md:hidden",
          open ? "max-h-80 opacity-100" : "max-h-0 border-t-0 opacity-0",
        )}
      >
        <nav className="mx-auto flex max-w-6xl flex-col p-2 text-center">
          {NAV.map((item, i) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${i * 45}ms` }}
              className="animate-fade-up rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
