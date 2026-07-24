export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: "customer" | "admin" | "super_admin";
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
}

export interface Address {
  id: string;
  label: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region: string;
  postal_code: string;
  country: string;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  tracking_number: string | null;
  shipping_address: Address;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedOrders {
  items: Order[];
  page: number;
  page_size: number;
  total: number;
}

export interface WishlistItem {
  id: string;
  product_id: string;
  product_name: string;
  price: number;
  created_at: string;
}

export interface Wishlist {
  id: string;
  items: WishlistItem[];
}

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

export interface Review {
  id: string;
  user_id: string;
  product_id: string | null;
  rating: number;
  text: string | null;
  created_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number | null;
  price: number;
  is_active: boolean;
}

export interface AvailableSlots {
  date: string;
  duration_minutes: number | null;
  slots: string[];
}

export type AppointmentStatus = "booked" | "cancelled" | "completed";

export interface Appointment {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  slot_start: string;
  slot_end: string;
  status: AppointmentStatus;
  created_at: string;
}
