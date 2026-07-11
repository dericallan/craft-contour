export interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  children: Category[];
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
