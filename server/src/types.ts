import { z } from "zod";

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

export const MessageSchema = z.object({
  role: z.enum(["user", "assistant", "system", "tool"]),
  content: z.string(),
});
export type Message = z.infer<typeof MessageSchema>;

// Tool argument schemas (validated at call-time before touching store)
export const GetAvailableSlotsArgsSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
});

export const BookAppointmentArgsSchema = z.object({
  slotId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(7),
});

export const CancelAppointmentArgsSchema = z.object({
  appointmentId: z.string().min(1),
});