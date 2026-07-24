import { describe, it, expect, beforeEach } from "vitest";
import { resetStore, getAvailableSlots, bookSlot, cancelAppointment } from "../store";

const today = () => new Date().toISOString().split("T")[0];

describe("store", () => {
  beforeEach(() => resetStore());

  it("books an open slot and removes it from availability", () => {
    const slot = getAvailableSlots(today())[0];
    const res = bookSlot(slot.id, "Jane Doe", "1234567890");
    expect(res.success).toBe(true);
    expect(getAvailableSlots(today()).find((s) => s.id === slot.id)).toBeUndefined();
  });

  it("fails to double-book the same slot", () => {
    const slot = getAvailableSlots(today())[0];
    bookSlot(slot.id, "Jane Doe", "1234567890");
    const res = bookSlot(slot.id, "John Roe", "0987654321");
    expect(res.success).toBe(false);
  });

  it("fails to cancel a nonexistent appointment", () => {
    const res = cancelAppointment("does-not-exist");
    expect(res.success).toBe(false);
  });

  it("cancel frees the slot for rebooking", () => {
    const slot = getAvailableSlots(today())[0];
    const booked = bookSlot(slot.id, "Jane Doe", "1234567890");
    if (!booked.success) throw new Error("setup failed");
    cancelAppointment(booked.appointment.id);
    expect(getAvailableSlots(today()).find((s) => s.id === slot.id)).toBeDefined();
  });
});