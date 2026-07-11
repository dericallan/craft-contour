import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";
import { apiFetch } from "./lib/api-client";

vi.mock("./lib/api-client", async () => {
  const actual = await vi.importActual<typeof import("./lib/api-client")>("./lib/api-client");
  return { ...actual, apiFetch: vi.fn() };
});

const mockedApiFetch = vi.mocked(apiFetch);

function mockBackend(role: "admin" | "super_admin") {
  mockedApiFetch.mockImplementation(async (path: string) => {
    if (path === "/auth/login") {
      return { access_token: "access-token", refresh_token: "refresh-token", token_type: "bearer" } as never;
    }
    if (path === "/auth/me") {
      return {
        id: "1",
        email: "user@example.com",
        full_name: "Test User",
        role,
        is_active: true,
      } as never;
    }
    throw new Error(`Unhandled path in mock: ${path}`);
  });
}

async function loginAs(role: "admin" | "super_admin") {
  mockBackend(role);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/login"]}>
      <App />
    </MemoryRouter>,
  );

  await user.type(await screen.findByLabelText(/email/i), "user@example.com");
  await user.type(screen.getByLabelText(/password/i), "correct-horse");
  await user.click(screen.getByRole("button", { name: /sign in/i }));
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("admin auth flow", () => {
  it("redirects an unauthenticated visitor to the login page", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: /craft & contour admin/i })).toBeInTheDocument();
  });

  it("logs in and lands on the dashboard", async () => {
    await loginAs("admin");

    expect(await screen.findByRole("heading", { name: /dashboard/i })).toBeInTheDocument();
  });

  it("shows the Settings nav item for a super_admin", async () => {
    await loginAs("super_admin");

    await screen.findByRole("heading", { name: /dashboard/i });
    expect(screen.getByRole("link", { name: /settings/i })).toBeInTheDocument();
  });

  it("hides the Settings nav item for a plain admin", async () => {
    await loginAs("admin");

    await screen.findByRole("heading", { name: /dashboard/i });
    expect(screen.queryByRole("link", { name: /settings/i })).not.toBeInTheDocument();
  });
});
