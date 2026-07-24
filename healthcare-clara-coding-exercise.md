# Coding Exercise — Full Stack Engineer

**Duration:** 90 minutes, over screenshare
**You'll build:** a chat agent that books appointments for a fictional clinic

## The Task

Build a small web app where a user chats with an AI assistant that helps them book, and cancel, appointments at "Lakeside Dental Clinic." The assistant should handle scheduling conversations the way a good receptionist would.

## Requirements

**Stack**

- Node.js + TypeScript backend (Express or similar)
- React frontend with a simple chat UI
- OpenAI API as the LLM (we'll give you an API key at the start)
- Use the OpenAI SDK directly — no agent frameworks (LangChain, Vercel AI SDK agents, etc.)

**The agent must have these tools**

- `get_available_slots(date)` — returns open slots for a given date
- `book_appointment(slotId, name, phone)` — books a slot
- `cancel_appointment(appointmentId)` — cancels a booking

**Data**

- An in-memory store is fine. Seed it with slots for the next 7 days. Make some days fully booked.

## Format

| Time | What happens |
|---|---|
| 0–10 min | You read this brief and ask us anything about the spec |
| 10–65 min | You build. Use any AI coding tools you like (Claude Code, Cursor, Codex — encouraged) |
| 65–90 min | Live demo: we chat with your running agent |

## Ground Rules

- AI tools, docs, and Google are all allowed — we want to see how you actually work.
- You own all decisions. "The AI wrote it that way" is not an answer we accept, in the interview or on the team.
- It's fine not to finish everything. A smaller thing that works beats a bigger thing that doesn't.

## What We're Looking For

- A working agent with a correct tool-calling loop
- Sensible decisions about what the LLM handles vs. what your code handles
- How the agent behaves when the conversation doesn't go the happy path
- Code we could imagine maintaining

Good luck — we're looking forward to it.

OpenAI key: REDACTED
