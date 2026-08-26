import { useState, useRef, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Send, X, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useShop } from "@/context/ShopContext";
import { useMcp } from "@/webmcp/McpProvider";
import { askAssistant } from "@/lib/assistant.functions";
import { SHOPBUDDY_OPEN_EVENT } from "@/lib/shopbuddy";
import { searchProducts } from "@/lib/shop-engine";
import { PRODUCTS, formatPrice } from "@/data/products";
import { TOOL_SPECS } from "@/webmcp/tools";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "model";
  text: string;
  error?: boolean;
}

const SUGGESTIONS = [
  "What is in my cart right now?",
  "Recommend a backpack under $60",
  "What can WebMCP agents do here?",
];

export function AssistantWidget() {
  const shop = useShop();
  const mcp = useMcp();
  const ask = useServerFn(askAssistant);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "model",
      text: "Hi, I'm ShopBuddy. I answer only from this site's real catalog, cart and agent activity. Ask me about products, your budget, or WebMCP.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  // Lets any part of the app open ShopBuddy (see openShopBuddy()).
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(SHOPBUDDY_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SHOPBUDDY_OPEN_EVENT, onOpen);
  }, []);

  function buildContext(question: string) {
    const relevant = searchProducts({ query: question, limit: 12 });
    const catalogSlice = (relevant.length ? relevant : PRODUCTS.slice(0, 12)).map(
      (p) =>
        `${p.id} | ${p.name} | ${p.category} | ${formatPrice(p.price)} | ${p.rating}★ (${p.reviewCount}) | ${p.availability} | tags: ${p.tags.join(",")}`,
    );

    const cart = shop.lines.length
      ? shop.lines
          .map((l) => `${l.product.id} ${l.product.name} × ${l.quantity} = ${formatPrice(l.lineTotal)}`)
          .join("\n")
      : "(empty)";

    const activity = shop.activity.length
      ? shop.activity
          .slice(0, 8)
          .map((a) => `${a.actor}:${a.tool} — ${a.summary}${a.ok ? "" : " [failed]"}`)
          .join("\n")
      : "(no tool activity yet)";

    return [
      `CATALOG SIZE: ${PRODUCTS.length} products across 7 categories.`,
      `RELEVANT CATALOG ROWS:\n${catalogSlice.join("\n")}`,
      `BASKET:\n${cart}`,
      `BASKET TOTAL: ${formatPrice(shop.total)} | ITEMS: ${shop.itemCount}`,
      `BUDGET: ${shop.budget === null ? "not set" : formatPrice(shop.budget)} | STATUS: ${shop.status} | REMAINING: ${
        shop.remaining === null ? "n/a" : formatPrice(shop.remaining)
      }`,
      `WEBMCP STATUS: ${mcp.status} | TOOLS: ${TOOL_SPECS.map((t) => t.name).join(", ")}`,
      `RECENT TOOL ACTIVITY:\n${activity}`,
    ].join("\n\n");
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setInput("");
    const history = [...messages, { role: "user" as const, text: question }];
    setMessages(history);
    setBusy(true);
    try {
      const response = await ask({
        data: {
          messages: history
            .filter((m) => !m.error)
            .slice(-10)
            .map((m) => ({ role: m.role, text: m.text })),
          context: buildContext(question),
        },
      });
      setMessages((prev) => [
        ...prev,
        { role: "model", text: response.text, error: !response.ok },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "The assistant request failed to reach the server. Check your connection and try again.",
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <Button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 h-12 gap-2 rounded-full px-5 shadow-lg"
        >
          <Bot className="size-4" /> ShopBuddy
        </Button>
      )}

      {open && (
        <Card className="fixed bottom-5 right-5 z-50 flex h-[32rem] w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-0 overflow-hidden p-0 shadow-xl">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Bot className="size-4" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">ShopBuddy</p>
              <p className="text-[11px] text-muted-foreground">Grounded in live ShopMate data</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <X className="size-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="flex flex-col gap-3 p-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm",
                    m.role === "user"
                      ? "self-end bg-primary text-primary-foreground"
                      : m.error
                        ? "self-start border border-destructive/40 bg-destructive/10 text-foreground"
                        : "self-start bg-secondary text-secondary-foreground",
                  )}
                >
                  {m.error && <AlertTriangle className="mb-1 inline size-3.5 text-destructive" />}{" "}
                  {m.text}
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 self-start rounded-2xl bg-secondary px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" /> Thinking…
                </div>
              )}
              <div ref={endRef} />
            </div>
          </ScrollArea>

          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => void send(s)}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex items-center gap-2 border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products or your cart…"
              aria-label="Message ShopBuddy"
            />
            <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send">
              <Send className="size-4" />
            </Button>
          </form>
        </Card>
      )}
    </>
  );
}
