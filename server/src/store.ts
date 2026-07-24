import { randomUUID } from "crypto";
import { Slot, Appointment } from "./types";

const slots = new Map<string, Slot>();
const appointments = new Map<string, Appointment>();

const CLINIC_HOURS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"];
const FULLY_BOOKED_DAY_OFFSETS = new Set([2, 5]); // e.g. day 3 and day 6 are fully booked

const SEEDED_DAYS = 7;
let seedStartDate = "";

export function isDateInRange(date: string): boolean {
  const start = new Date(seedStartDate);
  const target = new Date(date);
  const diffDays = Math.round((target.getTime() - start.getTime()) / 86400000);
  return diffDays >= 0 && diffDays < SEEDED_DAYS;
}

export function seedSlots(): void {
  const today = new Date();
  seedStartDate = today.toISOString().split("T")[0];

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const date = new Date(today);
    date.setDate(today.getDate() + dayOffset);
    const dateStr = date.toISOString().split("T")[0];

    for (const time of CLINIC_HOURS) {
      const id = randomUUID();
      slots.set(id, {
        id,
        date: dateStr,
        time,
        isBooked: FULLY_BOOKED_DAY_OFFSETS.has(dayOffset),
      });
    }
  }
}

export function resetStore(): void {
  slots.clear();
  appointments.clear();
  seedSlots();
}

export function getAvailableSlots(date: string): Slot[] {
  return Array.from(slots.values()).filter(
    (s) => s.date === date && !s.isBooked
  );
}

export function bookSlot(
  slotId: string,
  name: string,
  phone: string
): { success: true; appointment: Appointment } | { success: false; error: string } {
  const slot = slots.get(slotId);
  if (!slot) return { success: false, error: "Slot not found." };
  if (slot.isBooked) return { success: false, error: "Slot already booked." };

  slot.isBooked = true; // check-and-set: mutate only after both checks pass

  const appointment: Appointment = {
    id: randomUUID(),
    slotId,
    patientName: name,
    patientPhone: phone,
  };
  appointments.set(appointment.id, appointment);

  return { success: true, appointment };
}

export function cancelAppointment(
  appointmentId: string
): { success: true } | { success: false; error: string } {
  const appointment = appointments.get(appointmentId);
  if (!appointment) return { success: false, error: "Appointment not found." };

  const slot = slots.get(appointment.slotId);
  if (slot) slot.isBooked = false;

  appointments.delete(appointmentId);
  return { success: true };
}