import { useEffect, useRef, useState } from "react";
import { useShop } from "@/context/ShopContext";
import { TOOL_SPECS, type ShopApi, type ToolResultContent, type ToolSpec } from "./tools";

/**
 * ============================================================
 * WebMCP registration (Imperative API)
 * ============================================================
 * Tools are registered with `document.modelContext.registerTool(...)`.
 * If `document.modelContext` is unavailable the app keeps working as a
 * normal shopping site — nothing throws.
 */

export type McpStatus = "pending" | "registered" | "unsupported" | "error";

interface ModelContextLike {
  registerTool?: (...args: unknown[]) => unknown;
  unregisterTool?: (name: string) => unknown;
}

function getModelContext(): ModelContextLike | null {
  if (typeof document === "undefined") return null;
  const mc = (document as unknown as { modelContext?: ModelContextLike }).modelContext;
  return mc && typeof mc.registerTool === "function" ? mc : null;
}

/**
 * Names this page has already registered. Guards against duplicate
 * registrations from React StrictMode double-effects, fast refresh, or
 * two mounted providers when the API itself offers no dedupe.
 */
const registeredNames = new Set<string>();


export function toolErrorResult(message: string): ToolResultContent {
  return {
    content: [{ type: "text", text: JSON.stringify({ ok: false, error: message }, null, 2) }],
    structuredContent: { ok: false, error: message },
    isError: true,
  };
}

/** Executes a tool spec: validate → run real logic → log activity → structured result. */
export function executeTool(
  spec: ToolSpec,
  rawInput: unknown,
  shop: ShopApi,
  actor: "agent" | "human" = "agent",
): ToolResultContent {
  const parsed = spec.validator.safeParse(rawInput ?? {});
  if (!parsed.success) {
    const message = `Invalid input for ${spec.name}: ${parsed.error.issues
      .map((i) => `${i.path.join(".") || "input"} — ${i.message}`)
      .join("; ")}`;
    shop.logActivity({ actor, tool: spec.name, summary: message, input: rawInput, ok: false });
    return toolErrorResult(message);
  }

  try {
    const result = spec.run(parsed.data, shop);
    shop.logActivity({
      actor,
      tool: spec.name,
      summary: result.summary,
      input: parsed.data,
      ok: result.ok,
    });
    const payload = {
      ok: result.ok,
      summary: result.summary,
      ...(result.ok ? {} : { error: result.summary }),
      ...(result.data as object),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
      isError: !result.ok,
    };
  } catch (error) {
    const message =
      error instanceof Error ? `${spec.name} failed: ${error.message}` : `${spec.name} failed.`;
    shop.logActivity({ actor, tool: spec.name, summary: message, input: rawInput, ok: false });
    return toolErrorResult(message);
  }
}

export interface McpRegistration {
  status: McpStatus;
  registeredTools: string[];
  error: string | null;
}

/**
 * Registers the eight ShopMate tools once, on the client.
 * Handlers read live state through a ref so the agent always
 * operates on the current cart and catalog view.
 */
export function useWebMCPRegistration(): McpRegistration {
  const shop = useShop();
  const shopRef = useRef<ShopApi>(shop);
  shopRef.current = shop;

  const [registration, setRegistration] = useState<McpRegistration>({
    status: "pending",
    registeredTools: [],
    error: null,
  });

  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext?.registerTool) {
      setRegistration({
        status: "unsupported",
        registeredTools: [],
        error: "document.modelContext is not available in this browser.",
      });
      return;
    }

    const disposers: Array<() => void> = [];
    const registered: string[] = [];

    for (const spec of TOOL_SPECS) {
      // Already registered by this page (StrictMode remount / second provider):
      // report it as registered instead of registering a duplicate.
      if (registeredNames.has(spec.name)) {
        registered.push(spec.name);
        continue;
      }

      const handler = async (args: unknown) => executeTool(spec, args, shopRef.current, "agent");

      const descriptor = {
        name: spec.name,
        title: spec.title,
        description: spec.description,
        inputSchema: spec.inputSchema,
        annotations: spec.annotations,
        // `execute` is the imperative-API handler key; `handler` mirrors it for
        // polyfills that read that name instead.
        execute: handler,
        handler,
      };

      try {
        let result: unknown;
        try {
          // Preferred single-descriptor form.
          result = modelContext.registerTool(descriptor);
        } catch {
          // Alternate (name, config, handler) form used by some polyfills.
          result = modelContext.registerTool(
            spec.name,
            {
              title: spec.title,
              description: spec.description,
              inputSchema: spec.inputSchema,
              annotations: spec.annotations,
            },
            handler,
          );
        }
        registered.push(spec.name);
        registeredNames.add(spec.name);

        // Cleanup path, in preference order: returned disposer function →
        // returned { unregister } → document.modelContext.unregisterTool(name).
        if (typeof result === "function") {
          disposers.push(() => {
            (result as () => void)();
            registeredNames.delete(spec.name);
          });
        } else if (
          result &&
          typeof (result as { unregister?: () => void }).unregister === "function"
        ) {
          disposers.push(() => {
            (result as { unregister: () => void }).unregister();
            registeredNames.delete(spec.name);
          });
        } else if (typeof modelContext.unregisterTool === "function") {
          disposers.push(() => {
            modelContext.unregisterTool?.(spec.name);
            registeredNames.delete(spec.name);
          });
        } else {
          // API exposes no teardown: keep the name claimed so a remount does
          // not register the same tool twice.
          disposers.push(() => {});
        }
      } catch (error) {
        setRegistration({
          status: "error",
          registeredTools: registered,
          error: error instanceof Error ? error.message : "Tool registration failed.",
        });
        return;
      }
    }

    setRegistration({ status: "registered", registeredTools: registered, error: null });

    return () => {
      for (const dispose of disposers) {
        try {
          dispose();
        } catch {
          // ignore teardown errors
        }
      }
    };

    // Registration happens once; handlers read live state via shopRef.
  }, []);

  return registration;
}
