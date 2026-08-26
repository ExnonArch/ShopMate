import { z } from "zod";

const assistantMessageSchema = z.object({
  role: z.enum(["user", "model"]),
  text: z.string().min(1).max(4000),
});

const agentPartSchema = z.object({
  text: z.string().optional(),
  thoughtSignature: z.string().optional(),
  functionCall: z.object({ name: z.string(), args: z.unknown().optional() }).optional(),
  functionResponse: z.object({ name: z.string(), response: z.unknown() }).optional(),
});

const agentInputSchema = z.object({
  contents: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        parts: z.array(agentPartSchema).min(1),
      }),
    )
    .min(1)
    .max(40),
  tools: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        parameters: z.record(z.unknown()),
      }),
    )
    .min(1)
    .max(32),
});

const assistantInputSchema = z.object({
  messages: z.array(assistantMessageSchema).min(1).max(20),
  context: z.string().max(12000),
});

export type GeminiErrorCode =
  | "missing_api_key"
  | "invalid_api_key"
  | "permission_denied"
  | "model_unavailable"
  | "rate_limited"
  | "server_error"
  | "network_error"
  | "bad_request";

export interface AssistantResponse {
  ok: boolean;
  text: string;
  errorCode?: GeminiErrorCode;
  model?: string;
}

export interface AgentTurn {
  ok: boolean;
  text?: string;
  functionCall?: { name: string; argsJson: string };
  modelPartsJson?: string;
  errorCode?: GeminiErrorCode;
  model?: string;
}

const ASSISTANT_PROMPT = `You are "ShopBuddy", the in-app helper for ShopMate, an agent-native shopping site.

Hard rules:
- Only use the ShopMate data provided in the CONTEXT block. Never invent products, prices, ratings, availability, or cart contents.
- If the answer is not in the context, say plainly that you do not have that information and suggest a search term or filter instead.
- Refer to products by their exact catalog name and id.
- Be concise by default: 2-5 short sentences or a compact list.
- You can explain how ShopMate's WebMCP tools work and describe recent agent actions from the context.
- You cannot change the cart yourself; tell the user which button to press or which WebMCP tool an agent would call.`;

const AGENT_PROMPT = `You are the ShopMate autonomous shopping agent running on the /webmcp page.

You act by calling the ShopMate WebMCP tools provided as functions. Those tools are the only way to read the catalog or change the basket. Never invent products, prices, ratings or cart contents.

Rules:
- Call one tool at a time, read its JSON result, then decide the next call.
- Use real product ids returned by previous tool results.
- Do not repeat a failing tool call with the same arguments.
- If the user declines an action, respect it and finish politely.
- When complete, reply with 1-3 short sentences describing what you did and the new basket total when known.`;

const ERROR_MESSAGES: Record<GeminiErrorCode, string> = {
  missing_api_key: "Gemini is not configured yet. Add your GEMINI_API_KEY securely and try again.",
  invalid_api_key: "The Gemini API key was rejected. Replace GEMINI_API_KEY with a valid Google AI Studio key.",
  permission_denied: "Gemini denied this request. Check that the key can use the Generative Language API.",
  model_unavailable: "The configured Gemini model is unavailable for this key. Check GEMINI_MODEL.",
  rate_limited: "Gemini is still rate limiting requests after retrying. Wait for the limit to reset, then try again.",
  server_error: "Gemini had a temporary server error after retrying. Please try again shortly.",
  network_error: "Could not reach Gemini. Check your connection and try again.",
  bad_request: "Gemini could not process that request. Try rephrasing it.",
};

function classify(status: number, body: string): GeminiErrorCode {
  const lower = body.toLowerCase();
  if ((status === 400 && lower.includes("api key")) || status === 401) return "invalid_api_key";
  if (status === 403) return "permission_denied";
  if (status === 404) return "model_unavailable";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "server_error";
  return "bad_request";
}

function retryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.min(Math.max(seconds * 1000, 1000), 15000);
  }
  return 1500 * 2 ** attempt + Math.floor(Math.random() * 400);
}

async function requestGemini(
  body: Record<string, unknown>,
  apiKey: string | undefined,
  model: string,
) {
  if (!apiKey) return { ok: false as const, code: "missing_api_key" as const, model };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify(body),
        },
      );

      if (response.ok) {
        return { ok: true as const, json: (await response.json()) as unknown, model };
      }

      const responseBody = await response.text();
      const code = classify(response.status, responseBody);
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === 2) {
        console.error("[gemini] request failed", response.status, code, responseBody.slice(0, 1200));
        return { ok: false as const, code, model };
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelay(response, attempt)));
    } catch (error) {
      if (attempt === 2) {
        console.error("[gemini] network failure", error instanceof Error ? error.message : error);
        return { ok: false as const, code: "network_error" as const, model };
      }
      await new Promise((resolve) => setTimeout(resolve, 1500 * 2 ** attempt));
    }
  }

  return { ok: false as const, code: "server_error" as const, model };
}

export function parseAssistantInput(data: unknown) {
  return assistantInputSchema.parse(data);
}

export function parseAgentInput(data: unknown) {
  return agentInputSchema.parse(data);
}

export async function handleAssistant(
  data: z.infer<typeof assistantInputSchema>,
  apiKey: string | undefined,
  model: string,
): Promise<AssistantResponse> {
  const contents = data.messages.map((message) => ({
    role: message.role,
    parts: [{ text: message.text }],
  }));
  contents.unshift({
    role: "user",
    parts: [{ text: `CONTEXT (ShopMate live application data):\n${data.context}` }],
  });

  const result = await requestGemini(
    {
      contents,
      systemInstruction: { parts: [{ text: ASSISTANT_PROMPT }] },
      generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
    },
    apiKey,
    model,
  );
  if (!result.ok) {
    return { ok: false, text: ERROR_MESSAGES[result.code], errorCode: result.code, model: result.model };
  }

  const json = result.json as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) return { ok: false, text: "Gemini returned an empty response.", errorCode: "server_error", model: result.model };
  return { ok: true, text, model: result.model };
}

export async function handleAgentTurn(
  data: z.infer<typeof agentInputSchema>,
  apiKey: string | undefined,
  model: string,
): Promise<AgentTurn> {
  const result = await requestGemini(
    {
      contents: data.contents,
      systemInstruction: { parts: [{ text: AGENT_PROMPT }] },
      tools: [{ functionDeclarations: data.tools }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 900 },
    },
    apiKey,
    model,
  );
  if (!result.ok) {
    return { ok: false, text: ERROR_MESSAGES[result.code], errorCode: result.code, model: result.model };
  }

  const json = result.json as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          thoughtSignature?: string;
          functionCall?: { name?: string; args?: Record<string, unknown> };
        }>;
      };
    }>;
  };
  const parts = json.candidates?.[0]?.content?.parts ?? [];
  const call = parts.find((part) => part.functionCall?.name)?.functionCall;
  const text = parts.map((part) => part.text ?? "").join("").trim();
  if (call?.name) {
    return {
      ok: true,
      model: result.model,
      functionCall: { name: call.name, argsJson: JSON.stringify(call.args ?? {}) },
      modelPartsJson: JSON.stringify(parts),
      ...(text ? { text } : {}),
    };
  }
  if (!text) return { ok: false, text: "Gemini returned an empty response.", errorCode: "server_error", model: result.model };
  return { ok: true, text, model: result.model };
}