# ShopMate 🛍️

> **Shop smarter. Let your agent do the busywork.**

ShopMate is an **agent-native shopping web app** built for the **OpenAI WebMCP Challenge**. Humans can browse, search, compare, and manage a shopping basket normally, while WebMCP-compatible agents can use structured tools exposed directly by the website to perform the same actions reliably.

The goal is to explore a future of the web where **people and AI agents can work together inside the same application**.

> **WebMCP is the core of ShopMate.** The website exposes real shopping tools through `document.modelContext.registerTool(...)`, and those tools operate on the same live catalog and basket state used by the human UI.

---

## ✨ Why ShopMate?

Traditional shopping websites are designed primarily around human clicks and forms. An agent trying to help a user often has to interpret the interface and guess how to complete actions.

ShopMate exposes those actions as **structured WebMCP tools**.

Instead of an agent guessing which controls to use, it can call tools such as:

```text
search_products
filter_products
compare_products
add_to_cart
remove_from_cart
update_quantity
get_cart
optimize_cart
```

This makes the interaction more direct, reliable, and observable while keeping the human in control.

---

## 🎯 Example

A user can ask an agent:

> “Find school supplies under $100, compare the best options, and add suitable products to my basket.”

The agent can then:

```text
search_products
      ↓
filter_products
      ↓
compare_products
      ↓
add_to_cart
      ↓
get_cart
```

The ShopMate UI updates using the **same live state** the human sees.

The user can then say:

> “Remove anything over $20 and optimize the basket.”

The agent can continue using the site's tools:

```text
filter_products
      ↓
remove_from_cart
      ↓
optimize_cart
      ↓
get_cart
```

This is the core human + agent workflow ShopMate demonstrates.

---

## 🖥️ Pages

### 1. Home — `/`

Introduces ShopMate and the concept of agent-native shopping.

Includes:

- Hero section
- Human + agent explanation
- Example prompts
- Feature highlights
- WebMCP explanation
- Trust/safety information
- Start Shopping CTA

### 2. Product Catalog — `/products`

A local product catalog with:

- Search
- Category filtering
- Price filtering
- Rating filtering
- Sorting
- Product details
- Compare
- Add to basket
- Availability indicators

The catalog contains approximately 50 products across:

- Electronics
- Stationery
- Home
- Accessories
- Travel
- Fitness
- School

### 3. Smart Basket — `/basket`

The basket provides:

- Product lines
- Quantity controls
- Remove/replace actions
- Budget setting
- Remaining budget
- Total calculation
- Over-budget warnings
- Optimization suggestions

Basket state is shared with the WebMCP tools.

### 4. WebMCP Demo — `/webmcp`

The WebMCP dashboard shows:

- All registered tools
- Tool descriptions
- Input schema summaries
- Read-only/state-changing indicators
- Registration status
- Real tool activity
- Human + agent workflow

Activity entries are generated from **actual tool executions**, not simulated demo data.

### 5. Relations — `/relations`

The Connections page visualizes the architecture:

```text
User
  ↓
ShopMate UI
  ↓
WebMCP Tool Layer
  ↓
Shopping State
  ↓
Product Catalog
```

And:

```text
AI Assistant
  ↓
Server-side Gemini
  ↓
GEMINI_API_KEY
```

And:

```text
WebMCP-capable Agent
  ↓
ShopMate WebMCP Tools
  ↓
Catalog / Basket / Comparison State
```

---

## 🔧 WebMCP Implementation

WebMCP is implemented directly inside ShopMate.

The project registers tools through:

```js
document.modelContext.registerTool(...)
```

It does **not** use `navigator.modelContext`.

The WebMCP implementation lives in:

```text
src/webmcp/
```

### Registered Tools

| Tool | Purpose | Type |
|---|---|---|
| `search_products` | Search the product catalog | Read-only |
| `filter_products` | Filter products by constraints | Read-only |
| `compare_products` | Compare selected products | Read-only |
| `add_to_cart` | Add a product to the basket | State-changing |
| `remove_from_cart` | Remove a product | State-changing |
| `update_quantity` | Change item quantity | State-changing |
| `get_cart` | Read current basket state | Read-only |
| `optimize_cart` | Optimize the basket against a budget | State-changing |

Each tool includes:

- Name
- Title
- Description
- JSON input schema
- Input validation
- Appropriate tool annotations
- Structured output
- Error handling

Zod validates tool input before execution.

### Shared Application State

Both the human interface and WebMCP tools use the same application logic and state.

```text
Human UI ─────────┐
                  ├──> ShopMate State ───> Catalog / Basket
WebMCP Tools ─────┘
```

This prevents the WebMCP implementation from becoming a separate demo layer.

### Registration Safety

The WebMCP registration is designed to:

- Avoid duplicate registrations
- Work safely with React StrictMode
- Handle navigation and refresh
- Clean up registrations where supported
- Gracefully detect browsers without WebMCP support

When `document.modelContext` is unavailable, ShopMate remains usable as a normal shopping application.

---

## 🤖 ShopMate Assistant

ShopMate includes a global **ShopMate Assistant**.

The assistant uses **Google Gemini** through a server-side function and can:

- Explain products
- Compare products
- Explain basket contents
- Explain budget status
- Help refine shopping requirements
- Explain recent actions
- Answer questions using current ShopMate data

The assistant is grounded in the local product catalog and current basket state.

It is instructed not to invent:

- Products
- Prices
- Ratings
- Availability

### Environment Variables

Server-side configuration:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.6-flash
```

The Gemini API key is never exposed through frontend code or `VITE_` variables.

---

## 🔐 Data & Privacy

ShopMate does not use:

- A database
- Supabase
- User accounts
- Authentication
- Payment processing

Product data is local to the application.

Basket and preference state are stored in the user's browser using `localStorage`. Recent agent activity is session-based.

No payment or purchase transaction is performed.

---

## 🛠️ Technology Stack

- React
- TypeScript
- TanStack Start
- Tailwind CSS
- Zod
- WebMCP
- Google Gemini API
- Browser `localStorage`
- Local product dataset

---

## 📁 Project Structure

```text
src/
├── data/
│   └── products.ts
├── lib/
│   ├── shop-engine.ts
│   └── assistant.functions.ts
├── webmcp/
│   ├── tools.ts
│   └── useWebMCP.ts
├── routes/
│   ├── index.tsx
│   ├── products.tsx
│   ├── basket.tsx
│   ├── webmcp.tsx
│   └── relations.tsx
└── ...
```

---

## 🚀 Local Development

### Requirements

- Node.js 20+
- npm

### Install

```bash
npm install
```

### Configure Gemini

Create a local `.env` file:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
```

Never commit the real `.env` file or a real API key.

### Start Development

```bash
npm run dev
```

Open the URL shown by the development server.

### Production Build

```bash
npm run build
```

---

## 🌐 WebMCP Testing

A standard browser preview may not expose `document.modelContext`.

For WebMCP testing, use a WebMCP-capable environment.

The official challenge instructions recommend either:

- ChatGPT desktop app with its in-app browser, which supports WebMCP
- Google Chrome 149 or later with WebMCP testing enabled

In Chrome, the WebMCP testing flag is:

```text
chrome://flags/#enable-webmcp-testing
```

After enabling WebMCP, open the **deployed ShopMate URL** and verify that the eight tools are discoverable by the agent.

The official challenge requires judges to access the working project through a WebMCP-capable browser.

---

## ✅ Verification

The ShopMate WebMCP implementation has been verified for:

- 8/8 WebMCP tools
- Correct tool schemas
- Correct read-only/state-changing annotations
- Zod validation
- Real catalog and basket state changes
- Real activity logging
- Duplicate-safe registration
- React StrictMode compatibility
- Navigation/refresh registration stability
- Graceful WebMCP fallback
- Basket persistence
- Mobile layout
- Production build
- No WebMCP console errors

The live deployment should still be tested in a WebMCP-capable browser before submission.

---

## 🏗️ Architecture

```text
                      ┌──────────────────────┐
                      │        User          │
                      └──────────┬───────────┘
                                 │
                                 ▼
                      ┌──────────────────────┐
                      │    ShopMate UI       │
                      └──────────┬───────────┘
                                 │
                   ┌─────────────┴─────────────┐
                   │                           │
                   ▼                           ▼
        ┌────────────────────┐       ┌───────────────────┐
        │ WebMCP Tool Layer  │       │ ShopMate Assistant│
        └─────────┬──────────┘       └─────────┬─────────┘
                  │                            │
                  ▼                            ▼
        ┌────────────────────┐       ┌───────────────────┐
        │  Shopping State    │       │ Server-side       │
        │ Basket / Compare   │       │ Gemini API        │
        └─────────┬──────────┘       └───────────────────┘
                  │
                  ▼
        ┌────────────────────┐
        │ Product Catalog    │
        └────────────────────┘
```

---

## 🌍 Why WebMCP?

ShopMate is designed specifically around the idea that websites should become useful tools for agents.

A traditional shopping website gives an agent a visual interface to interpret.

ShopMate gives an agent **structured, named actions** that correspond directly to real application capabilities.

That makes the agent's actions more predictable while keeping the human visible in the loop.

---

## 🏆 The WebMCP Challenge

ShopMate was built for the **OpenAI WebMCP Challenge**.

The challenge asks developers to explore a future web where humans and agents can interact, collaborate, and create together.

ShopMate focuses on:

**Human control → Structured agent actions → Shared application state → Transparent results**

Official requirements include a working live URL, a public source repository with an open-source license, a description explaining the WebMCP use case, and a public YouTube demo under three minutes.

---

## 📜 License

ShopMate is released under the **MIT License**. See the [`LICENSE`](./LICENSE) file.

---

## 👤 Project

**ShopMate**

*Shop smarter. Let your agent do the busywork.*

Built as a solo WebMCP project.
"# ShopMate" 
"# ShopMate" 
"# ShopMate" 
"# ShopMate" 
"# ShopMate-AI" 
