import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDown,
  Bot,
  Boxes,
  Database,
  KeyRound,
  Layers,
  MessagesSquare,
  ServerCog,
  ShoppingCart,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useShop } from "@/context/ShopContext";
import { useMcp } from "@/webmcp/McpProvider";
import { TOOL_SPECS, CATALOG_SIZE } from "@/webmcp/tools";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/relations")({
  head: () => ({
    meta: [
      { title: "Connections & architecture — ShopMate" },
      {
        name: "description",
        content:
          "See how ShopMate connects humans, WebMCP agents, the tool layer, shopping state, the local catalog and the server-side Gemini assistant.",
      },
      { property: "og:title", content: "Connections & architecture — ShopMate" },
      {
        property: "og:description",
        content:
          "An interactive map of ShopMate's WebMCP tool layer, shopping state, local catalog and server-side Gemini bridge.",
      },
    ],
  }),
  component: RelationsPage,
});

interface NodeSpec {
  id: string;
  icon: LucideIcon;
  label: string;
  kind: string;
  detail: string;
  where: string;
  live?: string;
}

function FlowColumn({
  title,
  subtitle,
  nodes,
  accent,
  active,
  onHover,
}: {
  title: string;
  subtitle: string;
  nodes: NodeSpec[];
  accent: "primary" | "accent" | "muted";
  active: string | null;
  onHover: (id: string | null) => void;
}) {
  const ring =
    accent === "primary"
      ? "ring-primary/40 bg-primary/5"
      : accent === "accent"
        ? "ring-accent/50 bg-accent/10"
        : "ring-border bg-secondary/40";

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div>
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-col items-stretch">
        {nodes.map((node, i) => {
          const isActive = active === node.id;
          const Icon = node.icon;
          return (
            <div key={node.id} className="flex flex-col items-stretch">
              <button
                type="button"
                onMouseEnter={() => onHover(node.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(node.id)}
                onBlur={() => onHover(null)}
                onClick={() => onHover(isActive ? null : node.id)}
                aria-expanded={isActive}
                className={cn(
                  "group rounded-2xl px-4 py-3 text-left ring-1 transition-all duration-300",
                  ring,
                  isActive
                    ? "-translate-y-0.5 shadow-lg ring-2 ring-primary/60"
                    : "hover:-translate-y-0.5 hover:shadow-md",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary ring-1 ring-border">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug">{node.label}</p>
                    <p className="text-xs text-muted-foreground">{node.kind}</p>
                  </div>
                  {node.live && (
                    <Badge variant="secondary" className="ml-auto shrink-0 text-[11px]">
                      {node.live}
                    </Badge>
                  )}
                </div>

                <div
                  className={cn(
                    "grid overflow-hidden transition-all duration-300",
                    isActive ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="min-h-0">
                    <p className="text-xs leading-relaxed text-muted-foreground">{node.detail}</p>
                    <p className="mt-2 font-mono text-[11px] text-primary">{node.where}</p>
                  </div>
                </div>
              </button>

              {i < nodes.length - 1 && (
                <div className="flex h-7 items-center justify-center">
                  <ArrowDown
                    className={cn(
                      "size-4 transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground/50",
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function RelationsPage() {
  const shop = useShop();
  const mcp = useMcp();
  const [active, setActive] = useState<string | null>(null);

  const agentEvents = shop.activity.filter((e) => e.actor === "agent").length;
  const registered = mcp.status === "registered" ? mcp.registeredTools.length : 0;

  const humanFlow: NodeSpec[] = [
    {
      id: "user",
      icon: User,
      label: "Human shopper",
      kind: "Browser session",
      detail:
        "Browses the catalog, sets a budget and stays in control. Every agent action is visible and reversible in the UI.",
      where: "src/routes/index.tsx",
    },
    {
      id: "ui",
      icon: ShoppingCart,
      label: "ShopMate UI",
      kind: "TanStack Start routes",
      detail:
        "Five routes — home, catalog, cart, WebMCP demo and this connections map — all rendering from the same shared state.",
      where: "src/routes/*.tsx",
    },
    {
      id: "tools",
      icon: Wrench,
      label: "WebMCP tool layer",
      kind: "document.modelContext.registerTool",
      detail:
        "Eight tools with JSON Schema inputs, Zod validation, read-only vs state-changing annotations and structured results.",
      where: "src/webmcp/tools.ts · src/webmcp/useWebMCP.ts",
      live: `${TOOL_SPECS.length} tools`,
    },
    {
      id: "state",
      icon: Layers,
      label: "Shopping state",
      kind: "React context + localStorage",
      detail:
        "Cart lines, budget, catalog view, comparison selection and the activity log. Persisted so the cart survives a refresh.",
      where: "src/context/ShopContext.tsx",
      live: `${shop.itemCount} in cart`,
    },
    {
      id: "catalog",
      icon: Database,
      label: "Local product catalog",
      kind: "Static TypeScript dataset",
      detail:
        "No database and no external shopping API — the catalog ships with the app and every price, rating and stock flag is local.",
      where: "src/data/products.ts",
      live: `${CATALOG_SIZE} products`,
    },
  ];

  const agentFlow: NodeSpec[] = [
    {
      id: "agent",
      icon: Bot,
      label: "WebMCP-aware agent",
      kind: "Browser agent / MCP host",
      detail:
        "Discovers ShopMate's tools from the page itself. No API keys, no bespoke integration — the site is the interface.",
      where: "Chrome with WebMCP enabled",
      live: mcp.status === "registered" ? "connected" : mcp.status,
    },
    {
      id: "agent-tools",
      icon: Sparkles,
      label: "ShopMate WebMCP tools",
      kind: "search · filter · compare · cart · optimize",
      detail:
        "Each call validates input, runs the same logic the buttons run, logs a real activity event and returns structured JSON.",
      where: "src/webmcp/tools.ts",
      live: `${registered} registered`,
    },
    {
      id: "agent-state",
      icon: Boxes,
      label: "Catalog · cart · comparison state",
      kind: "Same state the human sees",
      detail:
        "Tool calls mutate the shared context, so the visible UI re-renders the instant an agent acts. Nothing is simulated.",
      where: "src/context/ShopContext.tsx",
      live: `${agentEvents} agent events`,
    },
  ];

  const assistantFlow: NodeSpec[] = [
    {
      id: "assistant",
      icon: MessagesSquare,
      label: "ShopBuddy",
      kind: "Floating chat widget",
      detail:
        "Sends the conversation plus a snapshot of real ShopMate state — catalog matches, cart lines, budget, recent tool activity.",
      where: "src/components/AssistantWidget.tsx",
    },
    {
      id: "server",
      icon: ServerCog,
      label: "Server-side Gemini function",
      kind: "createServerFn (POST)",
      detail:
        "The only place that talks to Gemini. Grounds the model in the supplied context and maps failures to safe, specific messages.",
      where: "src/lib/assistant.functions.ts",
    },
    {
      id: "key",
      icon: KeyRound,
      label: "GEMINI_API_KEY from .env",
      kind: "Server environment only",
      detail:
        "Read inside the handler with process.env. Never a VITE_ variable, never in the client bundle, never in localStorage.",
      where: ".env · .env.example",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <header className="max-w-3xl">
        <Badge variant="secondary" className="mb-4">
          Architecture
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          How everything in ShopMate connects
        </h1>
        <p className="mt-3 text-muted-foreground">
          Three planes share one state store: the human UI, the WebMCP tool layer agents call, and
          the server-side Gemini assistant. Hover or tap any node to see what it does and where the
          code lives.
        </p>
      </header>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <FlowColumn
          title="Human shopping plane"
          subtitle="User → UI → tools → state → catalog"
          nodes={humanFlow}
          accent="primary"
          active={active}
          onHover={setActive}
        />
        <FlowColumn
          title="Agent plane"
          subtitle="Agent → WebMCP tools → shopping state"
          nodes={agentFlow}
          accent="accent"
          active={active}
          onHover={setActive}
        />
        <FlowColumn
          title="Assistant plane"
          subtitle="Chat → server function → Gemini key"
          nodes={assistantFlow}
          accent="muted"
          active={active}
          onHover={setActive}
        />
      </div>

      <Card className="mt-10 p-6">
        <h2 className="text-lg font-semibold tracking-tight">Where the planes meet</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          The WebMCP tool layer and the human UI call the exact same functions in{" "}
          <code className="font-mono text-xs text-primary">src/lib/shop-engine.ts</code> and commit
          to the same context. That single shared state is what makes an agent action visible on
          screen immediately, and what lets the assistant describe your cart without inventing
          anything.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              k: "Shared state, not a mirror",
              v: "Agents and humans mutate one store — no sync layer, no divergence.",
            },
            {
              k: "Grounded assistant",
              v: "Gemini only ever sees real catalog, cart and activity data from the app.",
            },
            {
              k: "Portable by design",
              v: "No database, no auth, no vendor AI gateway. Static catalog plus one server function.",
            },
          ].map((item) => (
            <div key={item.k} className="rounded-2xl bg-secondary/50 p-4 ring-1 ring-border">
              <p className="text-sm font-semibold">{item.k}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.v}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/webmcp">Open the WebMCP dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/products">Browse the catalog</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
