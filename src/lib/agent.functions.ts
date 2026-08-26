import { createServerFn } from "@tanstack/react-start";
import {
  handleAgentTurn,
  parseAgentInput,
  type AgentTurn,
  type GeminiErrorCode,
} from "./gemini.server";

export type AgentErrorCode = GeminiErrorCode;
export type { AgentTurn };

export const runAgentTurn = createServerFn({ method: "POST" })
  .inputValidator(parseAgentInput)
  .handler(async ({ data }): Promise<AgentTurn> => {
    const apiKey = process.env["GEMINI_API_KEY"]?.trim();
    const model = process.env["GEMINI_MODEL"]?.trim() || "gemini-3.6-flash";
    return handleAgentTurn(data, apiKey, model);
  });