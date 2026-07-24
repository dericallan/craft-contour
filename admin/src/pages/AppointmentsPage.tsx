import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type { Appointment, Service } from "../lib/types";

const EMPTY_SERVICE_FORM = {
  name: "",
  description: "",
  durationMinutes: "",
  price: "",
  isActive: true,
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AppointmentsPage() {
  const { authFetch } = useAuth();

  const [services, setServices] = useState<Service[]>([]);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);

  async function loadServices() {
    try {
      setServices(await authFetch<Service[]>("/admin/services"));
    } catch (err) {
      setServiceError(err instanceof ApiError ? err.message : "Failed to load services.");
    }
  }

  async function loadAppointments(date: string) {
    setIsLoadingAppointments(true);
    try {
      const params = new URLSearchParams({
        date_from: `${date}T00:00:00Z`,
        date_to: `${date}T23:59:59Z`,
      });
      setAppointments(await authFetch<Appointment[]>(`/admin/appointments?${params}`));
    } catch (err) {
      setAppointmentsError(err instanceof ApiError ? err.message : "Failed to load appointments.");
    } finally {
      setIsLoadingAppointments(false);
    }
  }

  useEffect(() => {
    void loadServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadAppointments(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  function resetServiceForm() {
    setServiceForm(EMPTY_SERVICE_FORM);
    setEditingServiceId(null);
  }

  function startEditService(service: Service) {
    setEditingServiceId(service.id);
    setServiceForm({
      name: service.name,
      description: service.description ?? "",
      durationMinutes: service.duration_minutes == null ? "" : String(service.duration_minutes),
      price: String(service.price),
      isActive: service.is_active,
    });
  }

  async function handleServiceSubmit(event: FormEvent) {
    event.preventDefault();
    setServiceError(null);

    const payload = {
      name: serviceForm.name,
      description: serviceForm.description || null,
      duration_minutes: serviceForm.durationMinutes ? Number(serviceForm.durationMinutes) : null,
      price: Number(serviceForm.price),
      is_active: serviceForm.isActive,
    };

    try {
      if (editingServiceId) {
        await authFetch(`/admin/services/${editingServiceId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await authFetch("/admin/services", { method: "POST", body: JSON.stringify(payload) });
      }
      resetServiceForm();
      await loadServices();
    } catch (err) {
      setServiceError(err instanceof ApiError ? err.message : "Failed to save service.");
    }
  }

  function formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Appointments</h1>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-medium text-charcoal">Services</h2>

        {serviceError && (
          <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
            {serviceError}
          </p>
        )}

        <form onSubmit={handleServiceSubmit} className="mb-6 flex flex-wrap items-end gap-3">
          <label className="text-sm text-charcoal">
            Name
            <input
              required
              value={serviceForm.name}
              onChange={(e) => setServiceForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Description
            <input
              value={serviceForm.description}
              onChange={(e) => setServiceForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Duration (min, optional)
            <input
              type="number"
              min="1"
              value={serviceForm.durationMinutes}
              onChange={(e) => setServiceForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              className="mt-1 block w-24 rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Price (₹)
            <input
              required
              type="number"
              step="0.01"
              value={serviceForm.price}
              onChange={(e) => setServiceForm((f) => ({ ...f, price: e.target.value }))}
              className="mt-1 block w-28 rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-charcoal">
            <input
              type="checkbox"
              checked={serviceForm.isActive}
              onChange={(e) => setServiceForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active
          </label>
          <button type="submit" className="rounded bg-charcoal px-4 py-2 text-white">
            {editingServiceId ? "Save changes" : "Add service"}
          </button>
          {editingServiceId && (
            <button
              type="button"
              onClick={resetServiceForm}
              className="rounded border border-warm-beige px-4 py-2"
            >
              Cancel
            </button>
          )}
        </form>

        {services.length === 0 ? (
          <p className="text-charcoal/70">No services yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-warm-beige text-charcoal/70">
                <th className="py-2">Name</th>
                <th className="py-2">Duration</th>
                <th className="py-2">Price</th>
                <th className="py-2">Active</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id} className="border-b border-warm-beige/50">
                  <td className="py-2">{service.name}</td>
                  <td className="py-2">{service.duration_minutes == null ? "—" : `${service.duration_minutes} min`}</td>
                  <td className="py-2">{formatCurrency(service.price)}</td>
                  <td className="py-2">{service.is_active ? "Yes" : "No"}</td>
                  <td className="py-2 text-right">
                    <button onClick={() => startEditService(service)} className="text-matte-gold">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium text-charcoal">Calendar</h2>

        <label className="mb-4 block text-sm text-charcoal">
          Date
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          />
        </label>

        {appointmentsError && (
          <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
            {appointmentsError}
          </p>
        )}

        {isLoadingAppointments ? (
          <p className="text-charcoal/70">Loading...</p>
        ) : appointments.length === 0 ? (
          <p className="text-charcoal/70">No appointments for this date.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-warm-beige text-charcoal/70">
                <th className="py-2">Time</th>
                <th className="py-2">Service</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => (
                <tr key={appointment.id} className="border-b border-warm-beige/50">
                  <td className="py-2">
                    {formatTime(appointment.slot_start)} – {formatTime(appointment.slot_end)}
                  </td>
                  <td className="py-2">{appointment.service_name}</td>
                  <td className="py-2 capitalize">{appointment.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
