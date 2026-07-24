import express from "express";
import { seedSlots } from "./store";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();
seedSlots();

import { randomUUID } from "crypto";
import { ChatMsg } from "./types";
import { runAgent } from "./openai";

const app = express();
app.use(cors());
app.use(express.json());

// sessionId -> conversation history
const sessions = new Map<string, ChatMsg[]>();

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/chat", async (req, res) => {
  const { sessionId, message } = req.body as { sessionId?: string; message?: string };

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message is required" });
  }

  const id = sessionId || randomUUID();
  const history = sessions.get(id) ?? [];
  const nextInput: ChatMsg[] = [...history, { role: "user", content: message }];

  try {
    const { reply, messages } = await runAgent(nextInput);
    sessions.set(id, messages);

    res.json({ sessionId: id, reply });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});