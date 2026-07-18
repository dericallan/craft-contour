import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { ChangePasswordPage } from "./ChangePasswordPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

function setup(authFetch: (path: string, init?: RequestInit) => Promise<unknown>, logout = vi.fn()) {
  mockedUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    accessToken: "test-token",
    login: vi.fn(),
    logout,
    authFetch: authFetch as never,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("ChangePasswordPage", () => {
  it("submits current and new password", async () => {
    const calls: { path: string; init?: RequestInit }[] = [];
    const logout = vi.fn();
    setup(async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      return undefined;
    }, logout);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ChangePasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/current password/i), "old-pass-123");
    await user.type(screen.getByLabelText(/^new password$/i), "new-pass-456");
    await user.type(screen.getByLabelText(/confirm new password/i), "new-pass-456");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(calls).toHaveLength(1);
    expect(calls[0].path).toBe("/auth/change-password");
    const body = JSON.parse(calls[0].init!.body as string);
    expect(body).toEqual({ current_password: "old-pass-123", new_password: "new-pass-456" });
    expect(logout).toHaveBeenCalled();
  });

  it("rejects mismatched confirmation without calling the API", async () => {
    const calls: { path: string }[] = [];
    setup(async (path: string) => {
      calls.push({ path });
      return undefined;
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ChangePasswordPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/current password/i), "old-pass-123");
    await user.type(screen.getByLabelText(/^new password$/i), "new-pass-456");
    await user.type(screen.getByLabelText(/confirm new password/i), "different-pass");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/don't match/i);
    expect(calls).toHaveLength(0);
  });
});
