import { TOOL_SPECS, type ToolSpec } from "@/webmcp/tools";

/**
 * Maps the EXISTING WebMCP tool specs to Gemini function declarations.
 * Pure translation — no tool logic is duplicated here. The registered
 * specs in @/webmcp/tools remain the single source of truth.
 */

/** Gemini rejects some JSON-Schema keywords; drop them recursively. */
function sanitize(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(sanitize);
  if (!schema || typeof schema !== "object") return schema;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema as Record<string, unknown>)) {
    if (key === "additionalProperties") continue;
    out[key] = sanitize(value);
  }
  return out;
}

export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export function toFunctionDeclarations(
  specs: ToolSpec[] = TOOL_SPECS,
): GeminiFunctionDeclaration[] {
  return specs.map((spec) => ({
    name: spec.name,
    description: spec.description,
    parameters: sanitize(spec.inputSchema) as Record<string, unknown>,
  }));
}

/** True when a tool mutates state in a way worth confirming with the human. */
export function isDestructive(spec: ToolSpec, input?: unknown): boolean {
  if (spec.annotations.destructiveHint) return true;
  if (spec.name !== "update_quantity" || !input || typeof input !== "object") return false;
  return (input as Record<string, unknown>)["quantity"] === 0;
}
