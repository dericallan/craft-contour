export type UserRole = "customer" | "admin" | "super_admin";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface CategoryBase {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
}

export interface Category extends CategoryBase {
  children: CategoryBase[];
}

export interface ProductImage {
  id: string;
  url: string;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  price_delta: number;
}

export type ProductStatus = "draft" | "active" | "archived";

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  sku: string;
  stock_quantity: number;
  low_stock_threshold: number;
  status: ProductStatus;
  images: ProductImage[];
  variants: ProductVariant[];
  average_rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedProducts {
  items: Product[];
  page: number;
  page_size: number;
  total: number;
}
