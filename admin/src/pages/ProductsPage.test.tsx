import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "../auth/AuthContext";
import { ProductsPage } from "./ProductsPage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const CATEGORY = { id: "cat-1", parent_id: null, name: "Crochet", slug: "crochet", children: [] };
const PRODUCT = {
  id: "prod-1",
  category_id: "cat-1",
  name: "Amigurumi Bear",
  slug: "amigurumi-bear",
  description: null,
  price: 35,
  sku: "BEAR-001",
  stock_quantity: 10,
  low_stock_threshold: 5,
  status: "active",
  images: [],
  variants: [],
  average_rating: null,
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

describe("ProductsPage", () => {
  it("lists products and categories", async () => {
    setup(async (path: string) => {
      if (path === "/categories") return [CATEGORY];
      if (path.startsWith("/products")) return { items: [PRODUCT], page: 1, page_size: 20, total: 1 };
      throw new Error(`Unhandled path: ${path}`);
    });

    render(<ProductsPage />);

    expect(await screen.findByText("Amigurumi Bear")).toBeInTheDocument();
    expect(screen.getByText("BEAR-001")).toBeInTheDocument();
  });

  it("submits a new product to POST /products", async () => {
    const calls: { path: string; init?: RequestInit }[] = [];
    setup(async (path: string, init?: RequestInit) => {
      calls.push({ path, init });
      if (path === "/categories") return [CATEGORY];
      if (path.startsWith("/products") && !init) {
        return { items: [], page: 1, page_size: 20, total: 0 };
      }
      if (init?.method === "POST") return PRODUCT;
      throw new Error(`Unhandled path: ${path}`);
    });

    const user = userEvent.setup();
    render(<ProductsPage />);

    await screen.findByText(/no products yet/i);

    await user.type(screen.getByLabelText(/^name$/i), "Amigurumi Bear");
    await user.selectOptions(screen.getByLabelText(/category/i), "cat-1");
    await user.type(screen.getByLabelText(/^sku$/i), "BEAR-001");
    await user.type(screen.getByLabelText(/^price/i), "35");
    await user.click(screen.getByRole("button", { name: /add product/i }));

    const postCall = calls.find((call) => call.init?.method === "POST");
    expect(postCall).toBeDefined();
    const body = JSON.parse(postCall!.init!.body as string);
    expect(body).toMatchObject({ name: "Amigurumi Bear", sku: "BEAR-001", category_id: "cat-1" });
  });
});
