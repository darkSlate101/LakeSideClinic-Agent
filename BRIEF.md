# Decision Brief

Short version of what I decided, and why, for anyone reviewing this.

## What the LLM handles vs. what code handles

The model owns conversation: understanding what the patient wants, deciding which
tool to call and with what arguments, confirming details before booking, and phrasing
replies. It never touches data directly and never invents IDs — every slot ID and
appointment ID it uses must come from a tool result, enforced by the system prompt.

The code owns everything that must be correct: date math, validation, the actual
booking state (`isBooked` check-and-set to prevent double-booking), and the boundaries
of what's askable (7-day window, capped range queries). If the model hallucinates or
misbehaves, the worst it can do is call a tool with bad arguments — which Zod rejects
before it touches the store.

## `get_available_slots(date)` — made `date` optional, added a capped `days` param

The spec defines this as a single-date tool. Two real conversational patterns broke that:

1. **"What's available?" with no date given.** The model had no way to answer without
   asking the patient for a date first — bad receptionist behavior. Fix: `date` is
   optional; when omitted, the tool scans forward from today (within the 7-day window)
   and returns the first day with openings, server-side, in one call.
2. **"What's available this week?"** The model was calling the single-date tool once
   per day (5+ round-trips), occasionally exceeding the turn budget and failing outright.
   Fix: added an optional `days` param (max 7, enforced server-side regardless of what's
   requested) so a range query resolves in one tool call.

I didn't build support for arbitrary future dates (e.g. "book me two months out") —
that contradicts the spec's 7-day seed window and would mean rewriting the booking-window
logic and seed data for a case that wasn't asked for.

## Turn budget

`MAX_TURNS` is a safety cap on the tool-calling loop, not a feature. Range queries
made this matter more (each day was a separate turn before the `days` fix); after
resolving that, the default cap is enough for any realistic conversation.

## Today's date is injected into the prompt

The model has no clock. Without telling it the current date explicitly, relative
terms ("today", "tomorrow") were computed from stale training data and came out wrong.
The system prompt is rebuilt per-request with the server's actual current date.

## What I left alone

- **In-memory store, no persistence** — matches the spec ("an in-memory store is fine").
- **No conversational polish beyond correctness** — e.g. the model doesn't proactively
  volunteer "which day is fully booked" unless asked well; that's a UX nicety, not a
  correctness bug, and wasn't worth tool/prompt complexity for this scope.
- **Session storage is a plain in-memory `Map`** with no eviction — acceptable for an
  exercise; would need TTL/cleanup for anything long-running.

## Error handling

Tool failures (bad args, slot not found, already booked) return a JSON `{ error }`
string back to the model as a normal tool result — not a thrown exception. This lets
the model recover conversationally ("that slot's taken, want another time?") instead
of the whole request failing. Actual API failures (OpenAI down, network error) do
throw, and are caught once at the `runAgent` boundary with a generic retry, then a
graceful fallback message — the patient never sees a stack trace.

## Known limitation

Session history and the slot store both reset on server restart. Fine for this exercise;
would need real persistence (DB) for production.

## If this were a production system

Out of scope for this exercise, but worth naming to show where this would need to
evolve past a single in-memory Node process:

- **Queue-backed booking** — under real concurrency, two patients could race for the
  same slot between "available" and "confirmed." A queue (or at least DB-level
  optimistic locking) would replace the in-memory check-and-set.
- **SSE for status updates** — instead of the client polling per message, push
  booking confirmations, cancellations, or slot changes in real time.
- **Human-in-the-loop for edge cases** — not every request should auto-resolve.
  Insurance disputes, repeated no-shows, or unusual cancellation patterns should
  route to a human queue rather than let the model decide unilaterally.
- **Persistent store** — swap the in-memory `Map`s for a real database so state
  survives restarts and scales past one process.

None of this changes the core loop or tool contracts here — it's additive
infrastructure around the same agent design.