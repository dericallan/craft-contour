import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { DashboardPage } from "./DashboardPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const METRICS = {
  orders_today: 3,
  revenue_today: 450.5,
  pending_appointments: 2,
  low_stock_count: 1,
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

describe("DashboardPage", () => {
  it("shows key metrics", async () => {
    setup(async (path: string) => {
      if (path === "/admin/dashboard") return METRICS;
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<DashboardPage />);

    expect(await screen.findByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });
});
