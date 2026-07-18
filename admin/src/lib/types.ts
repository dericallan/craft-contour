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

export type DiscountType = "fixed" | "percentage";

export interface Coupon {
  id: string;
  code: string;
  discount_type: DiscountType;
  discount_value: number;
  min_order_value: number | null;
  usage_limit: number | null;
  times_used: number;
  expires_at: string | null;
  is_active: boolean;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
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

export interface DashboardMetrics {
  orders_today: number;
  revenue_today: number;
  pending_appointments: number;
  low_stock_count: number;
}

export interface TopProduct {
  product_id: string;
  product_name: string;
  quantity_sold: number;
  revenue: number;
}

export interface SalesReport {
  date_from: string;
  date_to: string;
  order_count: number;
  total_revenue: number;
  top_products: TopProduct[];
}

export interface AppointmentVolumeByStatus {
  status: string;
  count: number;
}

export interface AppointmentVolumeByService {
  service_id: string;
  service_name: string;
  count: number;
}

export interface AppointmentReport {
  date_from: string;
  date_to: string;
  total: number;
  by_status: AppointmentVolumeByStatus[];
  by_service: AppointmentVolumeByService[];
}
