import { createServerFn } from "@tanstack/react-start";
import {
  handleAssistant,
  parseAssistantInput,
  type AssistantResponse,
  type GeminiErrorCode,
} from "./gemini.server";

export type AssistantErrorCode = GeminiErrorCode;
export type { AssistantResponse };

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator(parseAssistantInput)
  .handler(async ({ data }): Promise<AssistantResponse> => {
    const apiKey = process.env["GEMINI_API_KEY"]?.trim();
    const model = process.env["GEMINI_MODEL"]?.trim() || "gemini-3.6-flash";
    return handleAssistant(data, apiKey, model);
  });