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

  const { date, days } = parsed.data;

  // Range mode: multiple days in one call, capped at 7 regardless of input.
  if (days) {
    const cappedDays = Math.min(days, 7);
    const start = date ? new Date(date) : new Date();
    const results: { date: string; inRange: boolean; availableSlots: ReturnType<typeof getAvailableSlots> }[] = [];

    for (let i = 0; i < cappedDays; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      const inRange = isDateInRange(dateStr);
      results.push({
        date: dateStr,
        inRange,
        availableSlots: inRange ? getAvailableSlots(dateStr) : [],
      });
    }

    return JSON.stringify({ range: true, days: cappedDays, results });
  }

  // Single-date mode (existing behavior, with fallback if no date given)
  let resolvedDate = date;
  if (!resolvedDate) {
    const start = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const candidate = d.toISOString().split("T")[0];
      if (getAvailableSlots(candidate).length > 0) {
        resolvedDate = candidate;
        break;
      }
    }
    resolvedDate = resolvedDate ?? new Date().toISOString().split("T")[0];
  }

  const inRange = isDateInRange(resolvedDate);
  const slots = inRange ? getAvailableSlots(resolvedDate) : [];
  return JSON.stringify({ date: resolvedDate, inRange, availableSlots: slots });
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