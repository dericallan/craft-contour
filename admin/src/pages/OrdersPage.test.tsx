import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { OrdersPage } from "./OrdersPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const ORDER = {
  id: "11111111-2222-3333-4444-555555555555",
  user_id: "user-1",
  status: "pending",
  subtotal: 50,
  discount_total: 0,
  shipping_total: 0,
  total: 50,
  tracking_number: null,
  shipping_address: {
    id: "addr-1",
    label: null,
    line1: "123 Main St",
    line2: null,
    city: "Springfield",
    region: "IL",
    postal_code: "62704",
    country: "US",
  },
  items: [],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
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

describe("OrdersPage", () => {
  it("lists orders", async () => {
    setup(async (path: string) => {
      if (path.startsWith("/admin/orders")) {
        return { items: [ORDER], page: 1, page_size: 20, total: 1 };
      }
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<OrdersPage />);

    expect(await screen.findByText(ORDER.id.slice(0, 8))).toBeInTheDocument();
    expect(screen.getByText("₹50.00")).toBeInTheDocument();
  });

  it("updates order status and tracking number", async () => {
    const calls: { path: string; init?: RequestInit }[] = [];
    setup(async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      if (path.startsWith("/admin/orders") && !init) {
        return { items: [ORDER], page: 1, page_size: 20, total: 1 };
      }
      if (init?.method === "PATCH") {
        return { ...ORDER, status: "shipped", tracking_number: "TRACK1" };
      }
      throw new Error(`Unhandled path: ${path}`);
    });

    const user = userEvent.setup();
    render(<OrdersPage />);

    await screen.findByText(ORDER.id.slice(0, 8));
    await user.click(screen.getByRole("button", { name: /edit/i }));

    const comboboxes = screen.getAllByRole("combobox");
    await user.selectOptions(comboboxes[comboboxes.length - 1], "shipped");
    await user.type(screen.getByPlaceholderText(/tracking number/i), "TRACK1");
    await user.click(screen.getByRole("button", { name: /save/i }));

    const patchCall = calls.find((c) => c.init?.method === "PATCH");
    expect(patchCall).toBeDefined();
    expect(JSON.parse(patchCall!.init!.body as string)).toMatchObject({
      status: "shipped",
      tracking_number: "TRACK1",
    });
  });
});
