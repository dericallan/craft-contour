import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { ReportsPage } from "./ReportsPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const SALES_REPORT = {
  date_from: "2026-06-19",
  date_to: "2026-07-19",
  order_count: 4,
  total_revenue: 320,
  top_products: [{ product_id: "p1", product_name: "Candle", quantity_sold: 5, revenue: 100 }],
};

const APPOINTMENT_REPORT = {
  date_from: "2026-06-19",
  date_to: "2026-07-19",
  total: 2,
  by_status: [{ status: "booked", count: 2 }],
  by_service: [{ service_id: "s1", service_name: "Bridal Makeup", count: 2 }],
};

function setup(authFetch: (path: string, init?: RequestInit) => Promise<unknown>) {
  mockedUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    accessToken: "test-token",
    login: vi.fn(),
    logout: vi.fn(),
    authFetch: authFetch as never,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("ReportsPage", () => {
  it("shows sales and appointment reports", async () => {
    setup(async (path: string) => {
      if (path.startsWith("/admin/reports/sales")) return SALES_REPORT;
      if (path.startsWith("/admin/reports/appointments")) return APPOINTMENT_REPORT;
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<ReportsPage />);

    expect(await screen.findByText("Candle")).toBeInTheDocument();
    expect(screen.getByText(/4 orders/)).toBeInTheDocument();
    expect(screen.getByText("Bridal Makeup")).toBeInTheDocument();
  });
});
