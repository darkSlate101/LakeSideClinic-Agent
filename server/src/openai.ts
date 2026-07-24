import OpenAI from "openai";
import { ChatMsg } from "./types";
import { runGetAvailableSlots, runBookAppointment, runCancelAppointment } from "./tools";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function buildSystemPrompt(): string {
  const today = new Date().toISOString().split("T")[0]; // e.g. "2026-07-24"
  return `You are a friendly, efficient receptionist at Lakeside Dental Clinic.
    Today's date is ${today}. Use this as the source of truth for "today", "tomorrow",
    and any relative date the patient mentions — do not guess or assume a different date.
    Help patients book or cancel appointments. Always confirm details (date, time, name, phone)
    before booking. If a requested day is fully booked, say so and offer to check another day.
    Never invent slot IDs or appointment IDs — always get them from tool results. Keep replies short and natural. 
    If get_available_slots returns inRange: false, tell the patient that date is outside the clinic's 7-day booking 
    window instead of saying it's fully booked.
    If the patient asks for available slots without naming a date, call get_available_slots with no date argument
    at all — do not ask them for a date first. The tool will return the next day that has openings.`;
}

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_available_slots",
      description:
        "Get open appointment slots. Use 'date' for a single day. Use 'days' " +
        "(max 7) to check a range of consecutive days starting today or from " +
        "'date' if given — use this for requests like 'this week' or 'next few days'.",
      parameters: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description: "Optional. Start date in YYYY-MM-DD format.",
          },
          days: {
            type: "integer",
            description: "Optional. Number of consecutive days to check, max 7.",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "book_appointment",
      description: "Book an appointment for a specific slot.",
      parameters: {
        type: "object",
        properties: {
          slotId: { type: "string" },
          name: { type: "string" },
          phone: { type: "string" },
        },
        required: ["slotId", "name", "phone"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cancel_appointment",
      description: "Cancel an existing appointment.",
      parameters: {
        type: "object",
        properties: {
          appointmentId: { type: "string" },
        },
        required: ["appointmentId"],
      },
    },
  },
];

function executeTool(name: string, rawArgs: unknown): string {
  switch (name) {
    case "get_available_slots":
      return runGetAvailableSlots(rawArgs);
    case "book_appointment":
      return runBookAppointment(rawArgs);
    case "cancel_appointment":
      return runCancelAppointment(rawArgs);
    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}

async function callOpenAIWithRetry(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  retries = 2
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  try {
    return await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      tools,
    });
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 500));
      return callOpenAIWithRetry(messages, retries - 1);
    }
    throw err;
  }
}

export async function runAgent(
  history: ChatMsg[]
): Promise<{ reply: string; messages: ChatMsg[] }> {
  const messages: ChatMsg[] = [{ role: "system", content: buildSystemPrompt() }, ...history];

  const MAX_TURNS = 5;

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await callOpenAIWithRetry(messages);
    const choice = response.choices[0].message;

    if (!choice.tool_calls || choice.tool_calls.length === 0) {
      messages.push(choice);
      const reply = choice.content ?? "Sorry, I couldn't process that. Could you rephrase?";
      return { reply, messages: messages.slice(1) };
    }

    messages.push(choice);

    for (const toolCall of choice.tool_calls) {
      if (toolCall.type !== "function") continue; // skip non-function tool types

      let args: unknown;
      try {
        args = JSON.parse(toolCall.function.arguments);
      } catch {
        args = {};
      }
      const result = executeTool(toolCall.function.name, args);
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result,
      });
    }
  }

  return {
    reply: "Sorry, something went wrong processing your request. Could you try again?",
    messages: messages.slice(1),
  };
}