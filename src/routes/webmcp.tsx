import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Play, CheckCircle2, XCircle, Bot, User, Trash2, Radio, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useShop } from "@/context/ShopContext";
import { useMcp } from "@/webmcp/McpProvider";
import { executeTool } from "@/webmcp/useWebMCP";
import { TOOL_SPECS, type ToolSpec } from "@/webmcp/tools";
import { cn } from "@/lib/utils";
import { AgentPanel } from "@/components/AgentPanel";


export const Route = createFileRoute("/webmcp")({
  head: () => ({
    meta: [
      { title: "WebMCP demo — ShopMate" },
      {
        name: "description",
        content:
          "Inspect the eight WebMCP tools ShopMate registers on document.modelContext, run them from a live playground, and watch the agent activity timeline.",
      },
      { property: "og:title", content: "WebMCP demo — ShopMate" },
      {
        property: "og:description",
        content: "Live WebMCP tool dashboard, JSON playground and agent activity timeline.",
      },
    ],
  }),
  component: WebMcpDemo,
});

const SAMPLE_INPUT: Record<string, unknown> = {
  search_products: { query: "backpack", limit: 5 },
  filter_products: { category: "electronics", maxPrice: 60, minRating: 4 },
  compare_products: { productIds: ["p-001", "p-002"] },
  add_to_cart: { productId: "p-001", quantity: 1 },
  remove_from_cart: { productId: "p-001" },
  update_quantity: { productId: "p-001", quantity: 3 },
  get_cart: {},
  optimize_cart: { budget: 100 },
};

function WebMcpDemo() {
  const shop = useShop();
  const mcp = useMcp();
  const [selected, setSelected] = useState<ToolSpec>(TOOL_SPECS[0]!);
  const [input, setInput] = useState(JSON.stringify(SAMPLE_INPUT[TOOL_SPECS[0]!.name] ?? {}, null, 2));
  const [output, setOutput] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  function pick(spec: ToolSpec) {
    setSelected(spec);
    setInput(JSON.stringify(SAMPLE_INPUT[spec.name] ?? {}, null, 2));
    setOutput(null);
    setFailed(false);
  }

  function run() {
    let parsed: unknown;
    try {
      parsed = input.trim() === "" ? {} : JSON.parse(input);
    } catch {
      setFailed(true);
      setOutput("Input is not valid JSON.");
      return;
    }
    const result = executeTool(selected, parsed, shop, "human");
    setFailed(Boolean(result.isError));
    setOutput(result.content[0]?.text ?? "");
  }

  const statusMeta = {
    pending: { label: "Detecting browser support…", cls: "bg-secondary text-secondary-foreground" },
    registered: { label: "Tools registered", cls: "bg-success text-success-foreground" },
    unsupported: { label: "Browser has no WebMCP host", cls: "bg-warning text-warning-foreground" },
    error: { label: "Registration failed", cls: "bg-destructive text-destructive-foreground" },
  }[mcp.status];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold">WebMCP</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          ShopMate registers eight tools on{" "}
          <code className="font-mono text-xs">document.modelContext</code> so a browser-side AI agent
          can search, compare and manage the cart with the exact logic the UI uses. Everything below
          is live: running a tool here changes the real application state.
        </p>
      </header>

      <Card className="mb-8 gap-0 overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-4 p-5">
          <span
            className={cn(
              "relative flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/60",
              mcp.status === "registered" && "border-success/40 bg-success/10",
            )}
          >
            <Radio
              className={cn(
                "size-4.5",
                mcp.status === "registered" ? "text-success" : "text-muted-foreground",
              )}
            />
            {mcp.status === "registered" && (
              <span className="animate-pulse-ring absolute inset-0 rounded-full" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={statusMeta.cls}>{statusMeta.label}</Badge>
              <span className="text-sm text-muted-foreground">
                {mcp.registeredTools.length} of {TOOL_SPECS.length} tools registered
              </span>
            </div>
            <div
              className="mt-3 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={TOOL_SPECS.length}
              aria-valuenow={mcp.registeredTools.length}
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-700 ease-out",
                  mcp.status === "registered" ? "bg-success" : "bg-primary/60",
                )}
                style={{
                  width: `${Math.max(4, (mcp.registeredTools.length / TOOL_SPECS.length) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        {mcp.error && (
          <p className="border-t border-border/70 bg-muted/40 px-5 py-3 text-xs leading-relaxed text-muted-foreground">
            {mcp.error} The playground below still executes the same handlers directly, so the demo
            works in any browser.
          </p>
        )}
      </Card>


      <AgentPanel />

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Registered tools</h2>
          {TOOL_SPECS.map((spec) => {
            const active = spec.name === selected.name;
            return (
              <Card
                key={spec.name}
                role="button"
                tabIndex={0}
                onClick={() => pick(spec)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick(spec)}
                className={cn(
                  "cursor-pointer gap-2 p-4 transition-colors",
                  active ? "border-primary ring-1 ring-primary/40" : "hover:border-primary/50",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <code className="font-mono text-sm font-semibold text-primary">{spec.name}</code>
                  {spec.annotations.readOnlyHint ? (
                    <Badge variant="secondary">read-only</Badge>
                  ) : (
                    <Badge variant="outline">writes state</Badge>
                  )}
                  {spec.annotations.destructiveHint && (
                    <Badge variant="destructive">destructive</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{spec.description}</p>
                <p className="font-mono text-xs text-muted-foreground">{spec.schemaSummary}</p>
              </Card>
            );
          })}
        </section>

        <section className="space-y-6">
          <Card className="gap-3 p-5">
            <h2 className="text-lg font-semibold">Playground</h2>
            <p className="text-sm text-muted-foreground">
              Call <code className="font-mono text-xs">{selected.name}</code> with JSON arguments. Input
              is validated with the same Zod schema the agent path uses.
            </p>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={7}
              spellCheck={false}
              className="font-mono text-xs"
              aria-label="Tool input JSON"
            />
            <div className="flex flex-wrap gap-2">
              <Button className="w-fit gap-2" onClick={run}>
                <Play className="size-4" /> Run tool
              </Button>
              <Button
                variant="outline"
                className="w-fit gap-2"
                onClick={() => pick(selected)}
              >
                <RotateCcw className="size-4" /> Refresh
              </Button>
            </div>
            {output !== null && (
              <>
                <Separator />
                <div className="flex items-center gap-2 text-sm font-medium">
                  {failed ? (
                    <XCircle className="size-4 text-destructive" />
                  ) : (
                    <CheckCircle2 className="size-4 text-success" />
                  )}
                  {failed ? "Tool returned an error" : "Tool result"}
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs">
                  {output}
                </pre>
              </>
            )}
          </Card>

          <Card className="gap-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Activity timeline</h2>
              {shop.activity.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1"
                  onClick={() => shop.clearActivity()}
                >
                  <Trash2 className="size-3.5" /> Clear
                </Button>
              )}
            </div>
            {shop.activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No tool calls yet. Run a tool above or ask the assistant to shop for you.
              </p>
            ) : (
              <ScrollArea className="h-80 pr-3">
                <ol className="space-y-3">
                  {shop.activity.map((event) => (
                    <li key={event.id} className="flex gap-3">
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                          event.actor === "agent"
                            ? "bg-primary/15 text-primary"
                            : "bg-secondary text-secondary-foreground",
                        )}
                      >
                        {event.actor === "agent" ? (
                          <Bot className="size-4" />
                        ) : (
                          <User className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <code className="font-mono text-xs font-semibold">{event.tool}</code>
                          <span className="text-xs text-muted-foreground">
                            {new Date(event.at).toLocaleTimeString()}
                          </span>
                          {!event.ok && <Badge variant="destructive">error</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{event.summary}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </ScrollArea>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
