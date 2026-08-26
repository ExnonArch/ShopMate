import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Loader2, CheckCircle2, XCircle, ShieldAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useShop } from "@/context/ShopContext";
import { executeTool } from "@/webmcp/useWebMCP";
import { TOOL_SPECS } from "@/webmcp/tools";
import { toFunctionDeclarations, isDestructive } from "@/lib/agent-tools";
import { runAgentTurn } from "@/lib/agent.functions";
import { cn } from "@/lib/utils";

const EXAMPLE_PROMPT = "Find school supplies under $50 and add the best option to my basket.";
const MAX_STEPS = 8;

interface GeminiPart {
  text?: string;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: unknown };
  functionResponse?: { name: string; response: unknown };
}
interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

interface TimelineStep {
  id: string;
  tool: string;
  args: unknown;
  result: string;
  ok: boolean;
}

type AgentStatus = "idle" | "thinking" | "calling" | "waiting" | "done" | "error";

const STATUS_LABEL: Record<AgentStatus, string> = {
  idle: "Idle — enter a request and press Run Agent.",
  thinking: "Thinking — deciding which WebMCP tool to call…",
  calling: "Calling a WebMCP tool…",
  waiting: "Waiting for your confirmation…",
  done: "Done.",
  error: "Stopped with an error.",
};

export function AgentPanel() {
  const shop = useShop();
  const shopRef = useRef(shop);
  shopRef.current = shop;
  const runTurn = useServerFn(runAgentTurn);

  const [prompt, setPrompt] = useState(EXAMPLE_PROMPT);
  const [status, setStatus] = useState<AgentStatus>("idle");
  const [steps, setSteps] = useState<TimelineStep[]>([]);
  const [finalText, setFinalText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmLabel, setConfirmLabel] = useState<string | null>(null);
  const confirmResolver = useRef<((ok: boolean) => void) | null>(null);

  const running = status === "thinking" || status === "calling" || status === "waiting";

  function askConfirmation(label: string) {
    setConfirmLabel(label);
    setStatus("waiting");
    return new Promise<boolean>((resolve) => {
      confirmResolver.current = resolve;
    });
  }

  function answerConfirmation(ok: boolean) {
    setConfirmLabel(null);
    confirmResolver.current?.(ok);
    confirmResolver.current = null;
  }

  function reset() {
    if (running) return;
    setPrompt("");
    setStatus("idle");
    setSteps([]);
    setFinalText(null);
    setFailed(false);
    setConfirmLabel(null);
    confirmResolver.current = null;
  }

  async function run() {
    const text = prompt.trim();
    if (!text || running) return;

    setSteps([]);
    setFinalText(null);
    setFailed(false);
    setStatus("thinking");

    const tools = toFunctionDeclarations();
    const contents: GeminiContent[] = [{ role: "user", parts: [{ text }] }];

    try {
      for (let step = 0; step < MAX_STEPS; step += 1) {
        setStatus("thinking");
        const turn = await runTurn({ data: { contents, tools } });

        if (!turn.ok) {
          setFailed(true);
          setStatus("error");
          setFinalText(turn.text ?? "The agent failed.");
          return;
        }

        if (!turn.functionCall) {
          setStatus("done");
          setFinalText(turn.text ?? "Done.");
          return;
        }

        const { name, argsJson } = turn.functionCall;
        let args: unknown = {};
        try {
          args = JSON.parse(argsJson) as unknown;
        } catch {
          args = {};
        }

        const spec = TOOL_SPECS.find((s) => s.name === name);
        let resultPayload: unknown;
        let resultText: string;
        let ok = false;

        if (!spec) {
          resultText = `Unknown tool "${name}".`;
          resultPayload = { ok: false, error: resultText };
        } else if (isDestructive(spec, args) && !(await askConfirmation(describeConfirm(spec.name, args)))) {
          resultText = "The user declined this action.";
          resultPayload = { ok: false, error: resultText };
        } else {
          setStatus("calling");
          const result = executeTool(spec, args, shopRef.current, "agent");
          resultText = result.content[0]?.text ?? "";
          resultPayload = result.structuredContent ?? { ok: !result.isError };
          ok = !result.isError;
        }

        setSteps((prev) => [
          ...prev,
          { id: `${name}-${step}-${Date.now()}`, tool: name, args, result: resultText, ok },
        ]);

        let modelParts: GeminiPart[] = [{ functionCall: { name, args } }];
        if (turn.modelPartsJson) {
          try {
            const parsedParts = JSON.parse(turn.modelPartsJson) as unknown;
            if (Array.isArray(parsedParts)) modelParts = parsedParts as GeminiPart[];
          } catch {
            // The reconstructed call remains a safe fallback for models without signatures.
          }
        }
        contents.push({ role: "model", parts: modelParts });
        contents.push({
          role: "user",
          parts: [{ functionResponse: { name, response: resultPayload } }],
        });
      }

      setStatus("done");
      setFinalText("Reached the maximum number of agent steps. Review the timeline above.");
    } catch (error) {
      setFailed(true);
      setStatus("error");
      setFinalText(
        error instanceof Error ? `Agent stopped: ${error.message}` : "The agent stopped unexpectedly.",
      );
    }
  }

  return (
    <Card className="mb-8 gap-6 p-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="size-7" />
        </span>
        <h2 className="text-2xl font-semibold">Natural language agent</h2>
      </div>
      <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
        Describe what you want in plain English. Gemini decides which WebMCP tools to call and
        runs them against live ShopMate data.
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={EXAMPLE_PROMPT}
          aria-label="Agent request"
          disabled={running}
          onKeyDown={(e) => {
            if (e.key === "Enter") void run();
          }}
        />
        <Button className="gap-2 sm:w-auto" onClick={() => void run()} disabled={running}>
          {running ? <Loader2 className="size-4 animate-spin" /> : <Bot className="size-4" />}
          Run Agent
        </Button>
        <Button variant="outline" className="gap-2 sm:w-auto" onClick={reset} disabled={running}>
          <RotateCcw className="size-4" />
          Refresh
        </Button>
      </div>
      <button
        type="button"
        className="w-fit text-left text-xs text-muted-foreground underline-offset-4 hover:underline"
        onClick={() => setPrompt(EXAMPLE_PROMPT)}
        disabled={running}
      >
        Example: “{EXAMPLE_PROMPT}”
      </button>

      <div className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            "size-2 rounded-full",
            status === "error"
              ? "bg-destructive"
              : status === "done"
                ? "bg-success"
                : running
                  ? "animate-pulse bg-primary"
                  : "bg-muted-foreground/50",
          )}
        />
        <span className="text-muted-foreground">{STATUS_LABEL[status]}</span>
      </div>

      {confirmLabel && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
          <ShieldAlert className="size-4 shrink-0 text-warning" />
          <span className="min-w-0 flex-1">{confirmLabel}</span>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => answerConfirmation(true)}>
              Continue
            </Button>
            <Button size="sm" variant="outline" onClick={() => answerConfirmation(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <>
          <Separator />
          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step.id} className="rounded-xl border border-border bg-muted/30 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{index + 1}</Badge>
                  <code className="font-mono text-sm font-semibold text-primary">{step.tool}</code>
                  {step.ok ? (
                    <CheckCircle2 className="size-4 text-success" />
                  ) : (
                    <XCircle className="size-4 text-destructive" />
                  )}
                </div>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-background/70 p-2 font-mono text-[11px]">
                  {JSON.stringify(step.args, null, 2)}
                </pre>
                <pre className="mt-2 max-h-44 overflow-auto rounded-lg bg-background/70 p-2 font-mono text-[11px]">
                  {step.result}
                </pre>
              </li>
            ))}
          </ol>
        </>
      )}

      {finalText && (
        <p
          className={cn(
            "rounded-xl border p-3 text-sm",
            failed
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-success/40 bg-success/10",
          )}
        >
          {finalText}
        </p>
      )}
    </Card>
  );
}

function describeConfirm(tool: string, args: unknown): string {
  const record = (args ?? {}) as Record<string, unknown>;
  const productId = typeof record["productId"] === "string" ? record["productId"] : null;
  if (tool === "remove_from_cart") {
    return `The agent wants to remove ${productId ?? "a product"} from your basket. Continue?`;
  }
  return `The agent wants to run ${tool}${productId ? ` on ${productId}` : ""}. Continue?`;
}
