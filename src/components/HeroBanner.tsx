import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bot, Wallet, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CATALOG_SIZE, TOOL_SPECS } from "@/webmcp/tools";
import { CATEGORY_IMAGES, CATEGORIES } from "@/data/products";
import { cn } from "@/lib/utils";

const TICKER = [
  "search_products",
  "filter_products",
  "compare_products",
  "add_to_cart",
  "update_quantity",
  "remove_from_cart",
  "get_cart",
  "optimize_cart",
];

const ROTATING = [
  { icon: Search, text: "find the right product" },
  { icon: Wallet, text: "respect your budget" },
  { icon: Bot, text: "fill the cart for you" },
];

/** Animated, continuously moving hero banner for the ShopMate home page. */
export function HeroBanner() {
  const [phrase, setPhrase] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setPhrase((p) => (p + 1) % ROTATING.length), 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-border/70">
      {/* Moving background layers */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-blob absolute -left-24 -top-24 size-[28rem] rounded-full bg-primary/25 blur-3xl" />
        <div
          className="animate-blob absolute -right-20 top-10 size-[24rem] rounded-full bg-accent/25 blur-3xl"
          style={{ animationDelay: "-6s" }}
        />
        <div
          className="animate-blob absolute bottom-[-10rem] left-1/3 size-[22rem] rounded-full bg-success/20 blur-3xl"
          style={{ animationDelay: "-12s" }}
        />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
        <div className="animate-fade-up">
          <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
            Shop smarter.{" "}

            <span className="text-gradient animate-pan">Let your agent</span> do the busywork.
          </h1>

          {/* Rotating value props */}
          <ul className="mt-5 flex flex-wrap gap-2">
            {ROTATING.map(({ icon: Icon, text }, i) => (
              <li
                key={text}
                style={{ animationDelay: `${180 + i * 140}ms` }}
                className={cn(
                  "animate-fade-up hover-lift flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur transition-colors duration-500",
                  i === phrase
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-card/70",
                )}
              >
                <Icon className="size-3.5 text-primary" /> {text}
              </li>
            ))}
          </ul>

          <p className="mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
            ShopMate exposes its catalog and cart as structured tools. A person can browse normally
            while a WebMCP-compatible AI agent searches, compares, and builds a budget-aware cart —
            on the same screen, with the same state.
          </p>

          <div
            className="animate-fade-up mt-7 flex flex-wrap gap-3"
            style={{ animationDelay: "260ms" }}
          >
            <Button asChild size="lg" className="hover-lift animate-pulse-ring gap-2">
              <Link to="/products">
                Start shopping <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="hover-lift">
              <Link to="/webmcp">See the {TOOL_SPECS.length} agent tools</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {CATALOG_SIZE} local products · no accounts · no payments · no tracking
          </p>
        </div>

        {/* Moving product collage */}
        <div className="animate-soft-in relative" style={{ animationDelay: "120ms" }}>
          <div className="pause-on-hover relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
            <div className="flex gap-3 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
              <div className="animate-marquee flex shrink-0 gap-3">
                {[...CATEGORIES, ...CATEGORIES].map((c, i) => (
                  <figure key={`${c}-${i}`} className="w-40 shrink-0">
                    <img
                      src={CATEGORY_IMAGES[c]}
                      alt={`${c} products`}
                      loading="lazy"
                      width={768}
                      height={768}
                      className="aspect-[4/5] w-full rounded-2xl object-cover"
                    />
                    <figcaption className="mt-2 text-center text-xs font-medium text-muted-foreground">
                      {c}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Moving tool ticker */}
      <div className="pause-on-hover border-t border-border/70 bg-card/60 py-3">
        <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
          <div className="animate-marquee flex shrink-0 items-center gap-8 pr-8 font-mono text-xs text-muted-foreground">
            {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
              <span key={`${t}-${i}`} className="flex items-center gap-2 whitespace-nowrap">
                <span className="size-1.5 rounded-full bg-primary/70" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
