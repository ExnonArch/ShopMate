# ShopMate: Natural Language Agent on /webmcp

This workspace is currently the blank starter template, so step 1 is importing your existing ShopMate project as-is. Step 2 adds the one requested feature and nothing else.

## Step 1 — Import ShopMate unchanged

Copy the uploaded project into the workspace (excluding git metadata and the archive's own `.project` folder), install its dependencies, and confirm the app boots with all 5 routes: `/`, `/products`, `/cart`, `/relations`, `/webmcp`. No edits to pages, catalog, cart logic, the 8 WebMCP tools, the JSON playground, or the Gemini server function.

Note: the Gemini key stays server-side (`GEMINI_API_KEY`, `GEMINI_MODEL`). I will add it as a server secret — no `VITE_` variable, never sent to the browser. You'll need to supply the key value.

## Step 2 — Add the Natural Language Agent

A new section on `/webmcp`, placed above the existing playground, with:

- A text input, pre-filled example prompt, and a "Run Agent" button
- Placeholder: "Find school supplies under $50 and add the best option to my basket."
- Agent status line (idle / thinking / calling tool / done / error)
- A tool execution timeline showing each tool name, the JSON arguments the agent chose, and the returned result
- A final natural-language result message

Everything else on the page stays exactly as it is.

### How the agent works

1. The prompt goes to a new server function that calls Gemini with function-calling enabled.
2. The tool declarations sent to Gemini are generated from the existing `TOOL_SPECS` — same names, schemas and descriptions. No tool is redefined or duplicated.
3. Gemini returns a tool call; the browser executes it through the existing `executeTool(spec, args, shop, ...)` path, so the real cart/catalog state changes and the existing activity log records it.
4. The tool result is sent back to the server function, which continues the loop until Gemini produces a final text answer or a safety cap (max ~8 steps) is reached.
5. Each step is appended to the timeline as it happens.

No search, filtering, comparison, basket or optimization logic is reimplemented — the agent only chooses which existing tool to call and with what arguments.

### Destructive action confirmation

Before executing a tool whose spec has `destructiveHint` (e.g. `remove_from_cart`), the UI pauses and shows an inline confirm bar: "The agent wants to remove <product>. Continue?" with Continue / Cancel. Read-only and additive tools run without interruption. Cancelling returns a "user declined" result to the agent so it can wrap up gracefully.

## Technical details

- New: `src/lib/agent.functions.ts` — server function `runAgentStep` (Gemini function-calling, key read inside the handler), reusing the same error-classification style as `assistant.functions.ts`.
- New: `src/lib/agent-tools.ts` — pure mapper from `TOOL_SPECS` to Gemini `functionDeclarations` (browser-safe, no duplicated logic).
- New: `src/components/AgentPanel.tsx` — the UI section (input, status, timeline, confirm bar, final message), mobile-friendly stacked layout.
- Edit: `src/routes/webmcp.tsx` — render `<AgentPanel />` above the existing grid. That is the only line-level change to existing files.
- `assistant.functions.ts`, `webmcp/tools.ts`, `webmcp/useWebMCP.ts`, `webmcp/McpProvider.tsx` and `ShopContext.tsx` are untouched.

## Verification

Run the 8 tools from the JSON playground, run two agent prompts (an add flow and a remove/optimize flow), confirm the cart page reflects the changes, confirm the activity timeline logs them, check the console for errors, and check the layout at mobile width.
