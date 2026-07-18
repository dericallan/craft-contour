import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { CategoriesPage } from "./CategoriesPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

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

describe("CategoriesPage", () => {
  it("renders categories with one level of nested children", async () => {
    setup(async (path: string) => {
      if (path === "/categories") {
        return [
          {
            id: "cat-1",
            parent_id: null,
            name: "Candles",
            slug: "candles",
            children: [{ id: "cat-2", parent_id: "cat-1", name: "Soy Candles", slug: "soy-candles" }],
          },
        ];
      }
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<CategoriesPage />);

    expect(await screen.findByRole("cell", { name: "Candles" })).toBeInTheDocument();
    expect(await screen.findByRole("cell", { name: "Soy Candles" })).toBeInTheDocument();
  });

  it("surfaces a CATEGORY_IN_USE error on delete", async () => {
    setup(async (path: string, init?: RequestInit) => {
      if (path === "/categories" && !init) {
        return [{ id: "cat-1", parent_id: null, name: "Home Decor", slug: "home-decor", children: [] }];
      }
      if (init?.method === "DELETE") {
        throw new ApiError(409, "CATEGORY_IN_USE", "Cannot delete a category with products attached.");
      }
      throw new Error(`Unhandled path: ${path}`);
    });

    const user = userEvent.setup();
    render(<CategoriesPage />);

    await screen.findByRole("cell", { name: "Home Decor" });
    await user.click(screen.getByRole("button", { name: /delete/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/cannot delete a category/i);
  });
});
