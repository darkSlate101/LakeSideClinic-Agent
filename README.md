# Lakeside Dental Clinic — Chat Booking Agent

A chat assistant that books and cancels appointments at a fictional dental clinic, using
the OpenAI SDK directly (no agent framework) with a hand-rolled tool-calling loop.

## Stack

- **Server:** Node.js + TypeScript, Express, OpenAI SDK, Zod (validation), Vitest (tests)
- **Client:** React + TypeScript, Vite
- **Data:** In-memory store, seeded with 7 days of slots on server start

## Running the app

### 1. Server

```bash
cd server
npm install
```

Create a `.env` file in `server/`:

```
OPENAI_API_KEY=your_key_here
PORT=3001
```

```bash
npm run dev
```

Server starts on `http://localhost:3001`. Health check: `GET /health`.

### 2. Client

```bash
cd client
npm install
npm run dev
```

Client starts on Vite's default port (usually `http://localhost:5173`) and talks to the
server at `http://localhost:3001/chat` (hardcoded in `App.tsx`, `API_URL`).

### 3. Tests

```bash
cd server
npm test
```

Covers the store layer: booking, double-booking rejection, cancel, and slot release on cancel.

## Architecture

```
client/          React chat UI — single component, no state management library
  src/App.tsx    Message list, input box, calls POST /chat, session id round-trips

server/
  src/index.ts   Express app — one route (POST /chat), session map (id -> message history)
  src/openai.ts  System prompt, tool definitions, the tool-calling loop (runAgent)
  src/tools.ts   Tool implementations — validate args, call store, return JSON strings
  src/store.ts   In-memory data — slots, appointments, seeding, date-range check
  src/types.ts   Zod schemas for slots/appointments/tool args + inferred TS types
```

### Request flow

1. Client POSTs `{ sessionId, message }` to `/chat`.
2. `index.ts` looks up (or creates) the session's message history, appends the new
   user message, and calls `runAgent`.
3. `runAgent` (in `openai.ts`) sends the conversation + system prompt + tool
   definitions to the OpenAI API.
4. If the model responds with tool calls, the loop executes them via `executeTool`
   (which dispatches into `tools.ts`), appends the tool results as `role: "tool"`
   messages, and calls OpenAI again with the updated context.
5. This repeats (capped by `MAX_TURNS`) until the model responds with plain text,
   which is returned to the client as `reply`.
6. The full updated message history is stored back in the session map, keyed by
   `sessionId`.

### Tools

| Tool | Purpose | Notes |
|---|---|---|
| `get_available_slots` | Returns open slots for a date, or a capped 7-day range | `date` and `days` are both optional; omitting `date` defaults to the next day with openings |
| `book_appointment` | Books a specific slot by id | Requires name + phone; check-and-set to prevent double-booking |
| `cancel_appointment` | Cancels a booking by appointment id | Frees the underlying slot |

See `BRIEF.md` for the reasoning behind these design choices.