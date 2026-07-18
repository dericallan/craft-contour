import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { CouponsPage } from "./CouponsPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const COUPON = {
  id: "coupon-1",
  code: "SAVE10",
  discount_type: "percentage",
  discount_value: 10,
  min_order_value: null,
  usage_limit: null,
  times_used: 0,
  expires_at: null,
  is_active: true,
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

describe("CouponsPage", () => {
  it("lists coupons", async () => {
    setup(async (path: string) => {
      if (path === "/admin/coupons") return [COUPON];
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<CouponsPage />);

    expect(await screen.findByText("SAVE10")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
  });

  it("submits a new coupon", async () => {
    const calls: { path: string; init?: RequestInit }[] = [];
    setup(async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      if (path === "/admin/coupons" && !init) return [];
      if (init?.method === "POST") return COUPON;
      throw new Error(`Unhandled path: ${path}`);
    });

    const user = userEvent.setup();
    render(<CouponsPage />);

    await screen.findByText(/no coupons yet/i);

    await user.type(screen.getByLabelText(/code/i), "SAVE10");
    await user.type(screen.getByLabelText(/^value$/i), "10");
    await user.click(screen.getByRole("button", { name: /add coupon/i }));

    const postCall = calls.find((c) => c.init?.method === "POST");
    expect(postCall).toBeDefined();
    const body = JSON.parse(postCall!.init!.body as string);
    expect(body).toMatchObject({ code: "SAVE10", discount_value: 10 });
  });
});
