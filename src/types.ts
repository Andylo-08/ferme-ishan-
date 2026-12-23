export type ProductStatus = 'published' | 'draft' | 'out_of_stock';

export type OrderStatus =
  | 'nouvelle_demande'
  | 'a_confirmer'
  | 'confirmee_manuellement'
  | 'en_preparation'
  | 'livree_ou_retiree'
  | 'annulee';

export type DeliveryMethod = 'livraison' | 'retrait';

export interface ProductAttributes {
  age?: string;
  sex?: string;
  size?: string;
  weight?: string;
  characteristics?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  is_illustrative?: boolean;
  display_order: number;
  created_at?: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  is_primary: boolean;
  display_order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  category?: Category | null;
  breed_or_species: string | null;
  attributes: ProductAttributes;
  price: number | null;
  price_on_request: boolean;
  sale_unit: string;
  stock_quantity: number | null;
  track_stock: boolean;
  status: ProductStatus;
  images: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface ProductInput {
  name: string;
  category_id: string | null;
  breed_or_species?: string | null;
  description?: string;
  attributes?: ProductAttributes;
  price?: number | null;
  price_on_request: boolean;
  sale_unit: string;
  stock_quantity?: number | null;
  track_stock: boolean;
  status: ProductStatus;
  images: Array<{
    image_url: string;
    is_primary: boolean;
    display_order: number;
  }>;
}

export interface OrderItemSnapshot {
  product_id: string;
  name: string;
  category_name: string | null;
  breed_or_species: string | null;
  quantity: number;
  sale_unit: string;
  unit_price: number | null;
  price_on_request: boolean;
  subtotal: number | null;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  delivery_method: DeliveryMethod;
  neighborhood: string | null;
  address: string | null;
  preferred_payment: string;
  whatsapp_destination: string | null;
  notes: string | null;
  products_snapshot: OrderItemSnapshot[];
  estimated_total: number | null;
  status: OrderStatus;
  created_at: string;
}

export interface OrderInput {
  customer_name: string;
  phone: string;
  delivery_method: DeliveryMethod;
  neighborhood?: string;
  address?: string;
  preferred_payment: string;
  whatsapp_destination?: string;
  notes?: string;
  products_snapshot: OrderItemSnapshot[];
  estimated_total: number | null;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  tiktok?: string;
}

export interface FarmSettings {
  id: string;
  farm_name: string;
  logo_url: string | null;
  phone_primary: string;
  phone_secondary: string | null;
  whatsapp_primary: string;
  whatsapp_secondary: string | null;
  location: string;
  payment_methods: string[];
  delivery_information: string;
  opening_hours: string | null;
  social_links: SocialLinks;
  updated_at?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AdminStats {
  total_products: number;
  available_products: number;
  out_of_stock_products: number;
  draft_products: number;
  total_categories: number;
  total_orders: number;
  new_orders: number;
}

export interface AdminSessionStatus {
  authenticated: boolean;
  needsSetup: boolean;
  envManaged: boolean;
  email: string | null;
  mode: 'local' | 'supabase';
}
