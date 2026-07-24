import OpenAI from "openai";
import { Message } from "./types";
import { runGetAvailableSlots, runBookAppointment, runCancelAppointment } from "./tools";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a friendly, efficient receptionist at Lakeside Dental Clinic.
Help patients book or cancel appointments. Always confirm details (date, time, name, phone)
before booking. If a requested day is fully booked, say so and offer to check another day.
Never invent slot IDs or appointment IDs — always get them from tool results. Keep replies short and natural.`;

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_available_slots",
      description: "Get open appointment slots for a specific date.",
      parameters: {
        type: "object",
        properties: {
          date: { type: "string", description: "Date in YYYY-MM-DD format" },
        },
        required: ["date"],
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

export async function runAgent(history: Message[]): Promise<string> {
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content } as OpenAI.Chat.Completions.ChatCompletionMessageParam)),
  ];

  const MAX_TURNS = 5;

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await callOpenAIWithRetry(messages);
    const choice = response.choices[0].message;

    if (!choice.tool_calls || choice.tool_calls.length === 0) {
      return choice.content ?? "Sorry, I couldn't process that. Could you rephrase?";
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

  return "Sorry, something went wrong processing your request. Could you try again?";
}