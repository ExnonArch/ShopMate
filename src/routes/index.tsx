import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Search,
  Scale,
  Wallet,
  Hand,
  ShieldCheck,
  Plug,
  Bot,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HeroBanner } from "@/components/HeroBanner";
import { StatsBand } from "@/components/StatsBand";
import { FeaturedPicks } from "@/components/FeaturedPicks";
import { Reveal } from "@/components/Reveal";
import { openShopBuddy } from "@/lib/shopbuddy";
import { useShop } from "@/context/ShopContext";
import { CATALOG_SIZE, TOOL_SPECS } from "@/webmcp/tools";
import { CATEGORIES, CATEGORY_IMAGES } from "@/data/products";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ShopMate — Shop smarter, let your agent do the busywork" },
      {
        name: "description",
        content:
          "ShopMate is an agent-native shopping site. Browse a 58-product catalog yourself, or let a WebMCP agent search, compare, and build a budget-aware cart for you.",
      },
      { property: "og:title", content: "ShopMate — Agent-native shopping" },
      {
        property: "og:description",
        content:
          "Humans browse, agents call real WebMCP tools. Search, compare, and optimize a shopping cart against a budget.",
      },
    ],
  }),
  component: Home,
});

const FEATURES = [
  {
    icon: Search,
    title: "Agent-powered search",
    body: "Agents call search_products and filter_products; the catalog page updates in front of you with the exact same results.",
  },
  {
    icon: Scale,
    title: "Smart comparison",
    body: "compare_products ranks items by price, rating, and value-for-money so trade-offs are explicit, not guesswork.",
  },
  {
    icon: Wallet,
    title: "Budget-aware cart",
    body: "Set a budget and optimize_cart swaps, trims, and drops items to fit it while keeping category coverage.",
  },
  {
    icon: Hand,
    title: "Human control",
    body: "Every agent action is logged and reversible. You can edit or undo anything from the cart page.",
  },
];

const EXAMPLES = [
  "Build me a school shopping cart under $100 with a backpack, notebook, water bottle, and headphones.",
  "Find the best-value wireless earbuds under $50 and compare them with the premium option.",
  "Remove anything over $20 from my cart and show me what's left.",
  "Keep my cart under $75 but don't drop the backpack.",
];

const STEPS = [
  {
    n: "01",
    t: "Browse or ask",
    b: "Use the catalog filters yourself, or ask ShopBuddy / a WebMCP agent in plain language.",
  },
  {
    n: "02",
    t: "Tools run for real",
    b: "The agent calls validated tools on this page. No screenshots, no scraping, no simulation.",
  },
  {
    n: "03",
    t: "You approve",
    b: "Review the cart, tweak quantities, undo anything, then optimize against your budget.",
  },
];

function Home() {
  const shop = useShop();
  const navigate = useNavigate();

  function openCategory(category: string) {
    shop.setView({ category, query: "" });
    void navigate({ to: "/products" });
  }

  const STATS = [
    { value: CATALOG_SIZE, label: "products in the local catalog" },
    { value: CATEGORIES.length, label: "shopping categories" },
    { value: TOOL_SPECS.length, label: "live WebMCP tools" },
    { value: 0, label: "accounts, payments, trackers" },
  ];

  return (
    <div>
      <HeroBanner />

      <StatsBand stats={STATS} />

      {/* Shop by category */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <Reveal className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Shop by category</h2>
            <p className="mt-2 text-muted-foreground">
              Jump straight into a filtered catalog — the same filter an agent would set.
            </p>
          </div>
          <Button asChild variant="outline" className="hover-lift gap-2">
            <Link to="/products">
              All products <ArrowRight className="size-4" />
            </Link>
          </Button>
        </Reveal>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <button
              key={c}
              type="button"
              onClick={() => openCategory(c)}
              style={{ animationDelay: `${i * 70}ms` }}
              className="card-lift animate-fade-up group relative overflow-hidden rounded-2xl border border-border text-left"
            >
              <img
                src={CATEGORY_IMAGES[c]}
                alt={`${c} category`}
                loading="lazy"
                width={768}
                height={768}
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-background/85 px-4 py-3 text-sm font-semibold backdrop-blur transition-colors group-hover:bg-background">
                {c}
                <ArrowRight className="size-4 -translate-x-1 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <FeaturedPicks />

      {/* How it works */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold">How ShopMate works</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 90}>
                <Card className="card-lift h-full gap-2 p-6">
                  <span className="font-mono text-sm text-primary">{s.n}</span>
                  <h3 className="text-base font-semibold">{s.t}</h3>
                  <p className="text-sm text-muted-foreground">{s.b}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Human + agent */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="grid gap-8 md:grid-cols-2">
          <Reveal>
            <h2 className="text-2xl font-semibold">Two shoppers, one cart</h2>
            <p className="mt-3 text-muted-foreground">
              Most shopping sites are built for eyes and clicks. ShopMate is built for both people
              and agents: the same catalog, filters, and cart are available as a UI for humans and as
              callable tools for machines. Nothing is simulated — when an agent calls a tool, the
              page you are looking at changes.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              <li>• You stay in control: review, edit, or undo any agent change.</li>
              <li>• Agents work in structured data, not screenshots or scraped HTML.</li>
              <li>• Every tool call is recorded on the WebMCP activity timeline.</li>
            </ul>
            <Button asChild variant="outline" className="hover-lift mt-6 gap-2">
              <Link to="/cart">
                Open your cart <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>

          <Card className="card-lift p-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <MessageSquare className="size-4 text-primary" /> Try asking your agent
            </h3>
            <ul className="mt-4 space-y-3">
              {EXAMPLES.map((example, i) => (
                <li
                  key={example}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className="hover-lift animate-fade-up rounded-xl border border-border bg-secondary/50 px-4 py-3 text-sm"
                >
                  “{example}”
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold">What ShopMate does well</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={i * 80}>
                <Card className="card-lift group h-full gap-3 p-6">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ShopBuddy */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <Card className="surface-gradient animate-pan flex-row items-center gap-6 p-8 md:p-10">
          <span className="animate-float hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:flex">
            <Bot className="size-7" />
          </span>
          <div>
            <h2 className="text-2xl font-semibold">Meet ShopBuddy</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              ShopBuddy is the built-in assistant in the bottom-right corner. It answers only from
              this site's real catalog, cart, and agent activity — ask it what's in your cart, which
              backpack fits your budget, or what WebMCP agents can do here.
            </p>
            <Button className="hover-lift mt-5 gap-2" onClick={openShopBuddy}>
              <MessageSquare className="size-4" /> Chat with ShopBuddy
            </Button>
          </div>
        </Card>
      </section>

      {/* WebMCP explainer */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16">
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
          <Reveal>
            <Badge variant="secondary" className="mb-3 gap-1">
              <Plug className="size-3.5" /> What is WebMCP?
            </Badge>
            <h2 className="text-2xl font-semibold">
              A website that can be called, not just clicked
            </h2>
            <p className="mt-3 text-muted-foreground">
              WebMCP lets a page publish structured tools to an AI agent running in the browser.
              ShopMate registers its tools with{" "}
              <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                document.modelContext.registerTool()
              </code>
              . Each tool has a JSON Schema, validated inputs, a read-only or state-changing
              annotation, and a handler that runs the site's real logic.
            </p>
            <p className="mt-3 text-muted-foreground">
              If the browser does not support WebMCP, ShopMate simply behaves like a normal shop —
              progressive enhancement, never a hard dependency.
            </p>
            <Button asChild variant="outline" className="hover-lift mt-5 gap-2">
              <Link to="/webmcp">
                Explore the tool dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>

          <Card className="card-lift p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Registered tools
            </h3>
            <ul className="mt-4 grid gap-2 font-mono text-xs">
              {TOOL_SPECS.map((tool, i) => (
                <li
                  key={tool.name}
                  style={{ animationDelay: `${i * 50}ms` }}
                  className="animate-fade-up flex items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-secondary"
                >
                  <span>{tool.name}</span>
                  <Badge variant={tool.annotations.readOnlyHint ? "secondary" : "default"}>
                    {tool.annotations.readOnlyHint ? "read" : "write"}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Trust */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-16">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-success" />
            <h2 className="text-2xl font-semibold">Trust &amp; safety by design</h2>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                t: "No accounts, no payments",
                b: "ShopMate never asks for identity or card details. There is nothing an agent could spend.",
              },
              {
                t: "Server-side AI keys",
                b: "The Gemini key lives only in server environment variables and is never shipped to the browser.",
              },
              {
                t: "Every action is auditable",
                b: "Tool calls are validated, logged with their inputs, and shown on the activity timeline.",
              },
            ].map(({ t, b }, i) => (
              <Reveal key={t} delay={i * 80}>
                <Card className="card-lift h-full gap-2 p-6">
                  <h3 className="text-base font-semibold">{t}</h3>
                  <p className="text-sm text-muted-foreground">{b}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <Card className="surface-gradient animate-pan relative overflow-hidden p-10 text-center">
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-5">
            <h2 className="text-3xl font-semibold text-foreground drop-shadow-sm">
              Ready to build a cart?
            </h2>
            <p className="text-lg text-foreground/90 drop-shadow-sm">
              Open the catalog and start adding items, or point a WebMCP agent at this page and ask
              it for school supplies under $100.
            </p>
            <Button asChild size="lg" className="hover-lift animate-pulse-ring gap-2">
              <Link to="/products">
                Browse the catalog <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="pointer-events-none absolute inset-0 bg-background/40" aria-hidden="true" />
        </Card>
      </section>
    </div>
  );
}
