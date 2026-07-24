"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError, apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatCurrency } from "@/lib/format";
import type { Appointment, AvailableSlots, Service } from "@/lib/types";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
}

export default function AppointmentsPage() {
  const { user, authFetch } = useAuth();
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [slots, setSlots] = useState<AvailableSlots | null>(null);

  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Service[]>("/services")
      .then(setServices)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load services."));
  }, []);

  useEffect(() => {
    const service = services.find((s) => s.id === selectedServiceId) ?? null;
    if (!selectedServiceId || !service || service.duration_minutes == null) {
      setSlots(null);
      return;
    }
    apiFetch<AvailableSlots>(`/services/${selectedServiceId}/slots?date=${selectedDate}`)
      .then(setSlots)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load available slots."));
  }, [selectedServiceId, selectedDate, services]);

  async function loadMyAppointments() {
    try {
      setMyAppointments(await authFetch<Appointment[]>("/appointments"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load your appointments.");
    }
  }

  useEffect(() => {
    if (user) {
      void loadMyAppointments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function bookSlot(slotStart: string) {
    if (!user) {
      router.push("/login");
      return;
    }
    setError(null);
    try {
      await authFetch("/appointments", {
        method: "POST",
        body: JSON.stringify({ service_id: selectedServiceId, slot_start: slotStart }),
      });
      setSlots((prev) => (prev ? { ...prev, slots: prev.slots.filter((s) => s !== slotStart) } : prev));
      await loadMyAppointments();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to book this slot.");
    }
  }

  async function cancelAppointment(appointmentId: string) {
    setError(null);
    try {
      await authFetch(`/appointments/${appointmentId}/cancel`, { method: "POST" });
      await loadMyAppointments();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to cancel this appointment.");
    }
  }

  const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-3 font-display text-3xl text-charcoal">Book a Makeup Service</h1>
      <p className="mb-6 text-sm text-charcoal/70">
        Prefer to reach us directly?{" "}
        <a
          href="https://www.instagram.com/craft_contour"
          target="_blank"
          rel="noopener noreferrer"
          className="text-matte-gold hover:underline"
        >
          @craft_contour
        </a>{" "}
        or{" "}
        <a href="tel:+918431513874" className="text-matte-gold hover:underline">
          +91 8431513874
        </a>
      </p>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {services.length === 0 ? (
        <p className="text-charcoal/70">No services available right now.</p>
      ) : (
        <ul className="mb-8 grid gap-3 sm:grid-cols-2">
          {services.map((service) => (
            <li key={service.id}>
              <button
                onClick={() => setSelectedServiceId(service.id)}
                className={`w-full rounded border px-4 py-3 text-left ${
                  service.id === selectedServiceId
                    ? "border-matte-gold bg-warm-beige/20"
                    : "border-warm-beige"
                }`}
              >
                <div className="font-medium text-charcoal">{service.name}</div>
                <div className="text-sm text-charcoal/70">
                  {service.duration_minutes != null && `${service.duration_minutes} min · `}
                  {formatCurrency(service.price)}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selectedService && (
        <section className="mb-10">
          <h2 className="mb-3 font-display text-xl text-charcoal">Choose a time — {selectedService.name}</h2>

          {selectedService.duration_minutes == null ? (
            <p className="text-charcoal/70">
              This service isn&apos;t available for online booking yet. Please contact us directly to book
              — DM{" "}
              <a
                href="https://www.instagram.com/craft_contour"
                target="_blank"
                rel="noopener noreferrer"
                className="text-matte-gold hover:underline"
              >
                @craft_contour
              </a>{" "}
              or call{" "}
              <a href="tel:+918431513874" className="text-matte-gold hover:underline">
                +91 8431513874
              </a>
              .
            </p>
          ) : (
            <>
              <label className="mb-4 block text-sm text-charcoal">
                Date
                <input
                  type="date"
                  value={selectedDate}
                  min={todayIso()}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="mt-1 block rounded border border-warm-beige px-3 py-2"
                />
              </label>

              {!slots || slots.slots.length === 0 ? (
                <p className="text-charcoal/70">No available slots on this date.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {slots.slots.map((slot) => (
                    <li key={slot}>
                      <button
                        onClick={() => bookSlot(slot)}
                        className="rounded border border-warm-beige px-3 py-2 text-sm hover:border-matte-gold"
                      >
                        {formatTime(slot)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {user && (
        <section>
          <h2 className="mb-3 font-display text-xl text-charcoal">Your Appointments</h2>
          {myAppointments.length === 0 ? (
            <p className="text-charcoal/70">You have no appointments yet.</p>
          ) : (
            <ul className="divide-y divide-warm-beige">
              {myAppointments.map((appointment) => (
                <li key={appointment.id} className="flex items-center justify-between py-4">
                  <div>
                    <div className="text-charcoal">{appointment.service_name}</div>
                    <div className="text-sm text-charcoal/70">
                      {new Date(appointment.slot_start).toLocaleDateString([], { timeZone: "UTC" })} ·{" "}
                      {formatTime(appointment.slot_start)} – {formatTime(appointment.slot_end)}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm capitalize text-charcoal/70">{appointment.status}</span>
                    {appointment.status === "booked" && (
                      <button
                        onClick={() => cancelAppointment(appointment.id)}
                        className="text-sm text-dusty-rose"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
