import {
  GetAvailableSlotsArgsSchema,
  BookAppointmentArgsSchema,
  CancelAppointmentArgsSchema,
} from "./types";
import { getAvailableSlots, bookSlot, cancelAppointment, isDateInRange } from "./store";

export function runGetAvailableSlots(rawArgs: unknown): string {
  const parsed = GetAvailableSlotsArgsSchema.safeParse(rawArgs);
  if (!parsed.success) {
    return JSON.stringify({ error: "Invalid arguments: date must be YYYY-MM-DD." });
  }

  const inRange = isDateInRange(parsed.data.date);
  const slots = inRange ? getAvailableSlots(parsed.data.date) : [];
  return JSON.stringify({ date: parsed.data.date, inRange, availableSlots: slots });
}

export function runBookAppointment(rawArgs: unknown): string {
  const parsed = BookAppointmentArgsSchema.safeParse(rawArgs);
  if (!parsed.success) {
    return JSON.stringify({ error: "Invalid arguments: slotId, name, and phone are required." });
  }

  const { slotId, name, phone } = parsed.data;
  const result = bookSlot(slotId, name, phone);

  if (!result.success) {
    return JSON.stringify({ error: result.error });
  }
  return JSON.stringify({ success: true, appointment: result.appointment });
}

export function runCancelAppointment(rawArgs: unknown): string {
  const parsed = CancelAppointmentArgsSchema.safeParse(rawArgs);
  if (!parsed.success) {
    return JSON.stringify({ error: "Invalid arguments: appointmentId is required." });
  }

  const result = cancelAppointment(parsed.data.appointmentId);
  if (!result.success) {
    return JSON.stringify({ error: result.error });
  }
  return JSON.stringify({ success: true });
}