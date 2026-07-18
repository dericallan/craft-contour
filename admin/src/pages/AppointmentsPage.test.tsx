import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { AppointmentsPage } from "./AppointmentsPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const SERVICE = {
  id: "service-1",
  name: "Bridal Makeup",
  description: null,
  duration_minutes: 60,
  price: 150,
  is_active: true,
};

const APPOINTMENT = {
  id: "appt-1",
  user_id: "user-1",
  service_id: "service-1",
  service_name: "Bridal Makeup",
  slot_start: "2026-08-03T09:00:00Z",
  slot_end: "2026-08-03T10:00:00Z",
  status: "booked",
  created_at: "2026-08-01T00:00:00Z",
};

function setup(authFetch: (path: string, init?: RequestInit) => Promise<unknown>) {
  mockedUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    accessToken: null,
    login: vi.fn(),
    logout: vi.fn(),
    authFetch: authFetch as never,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("AppointmentsPage", () => {
  it("lists services and appointments", async () => {
    setup(async (path: string) => {
      if (path === "/admin/services") return [SERVICE];
      if (path.startsWith("/admin/appointments")) return [APPOINTMENT];
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<AppointmentsPage />);

    expect(await screen.findAllByText("Bridal Makeup")).toHaveLength(2);
    expect(screen.getByText("booked")).toBeInTheDocument();
  });

  it("submits a new service", async () => {
    const calls: { path: string; init?: RequestInit }[] = [];
    setup(async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      if (path === "/admin/services" && !init) return [];
      if (path.startsWith("/admin/appointments")) return [];
      if (init?.method === "POST") return SERVICE;
      throw new Error(`Unhandled path: ${path}`);
    });

    const user = userEvent.setup();
    render(<AppointmentsPage />);

    await screen.findByText(/no services yet/i);

    await user.type(screen.getByLabelText(/name/i), "Bridal Makeup");
    await user.type(screen.getByLabelText(/duration/i), "60");
    await user.type(screen.getByLabelText(/price/i), "150");
    await user.click(screen.getByRole("button", { name: /add service/i }));

    const postCall = calls.find((c) => c.init?.method === "POST");
    expect(postCall).toBeDefined();
    const body = JSON.parse(postCall!.init!.body as string);
    expect(body).toMatchObject({ name: "Bridal Makeup", duration_minutes: 60, price: 150 });
  });
});
