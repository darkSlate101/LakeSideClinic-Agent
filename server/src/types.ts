import { z } from "zod";
import OpenAI from "openai";

export type ChatMsg = OpenAI.Chat.Completions.ChatCompletionMessageParam;

export const SlotSchema = z.object({
  id: z.string(),
  date: z.string(), // YYYY-MM-DD
  time: z.string(), // HH:mm
  isBooked: z.boolean(),
});
export type Slot = z.infer<typeof SlotSchema>;

export const AppointmentSchema = z.object({
  id: z.string(),
  slotId: z.string(),
  patientName: z.string(),
  patientPhone: z.string(),
});
export type Appointment = z.infer<typeof AppointmentSchema>;

// Tool argument schemas (validated at call-time before touching store)
export const GetAvailableSlotsArgsSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  days: z.number().int().min(1).max(7).optional(), // range mode, capped
});

export const BookAppointmentArgsSchema = z.object({
  slotId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(7),
});

export const CancelAppointmentArgsSchema = z.object({
  appointmentId: z.string().min(1),
});