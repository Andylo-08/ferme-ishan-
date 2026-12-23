import type {
  AdminSessionStatus,
  AdminStats,
  Category,
  FarmSettings,
  Order,
  OrderInput,
  OrderStatus,
  Product,
  ProductInput,
  ProductStatus,
} from '../types';
import { slugify } from './constants';
import { isSupabaseEnabled, supabase } from './supabase';

// ---------------------------------------------------------------------------
// In-memory auth token for local Express mode (never stored in localStorage)
// ---------------------------------------------------------------------------
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function localFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// Supabase helpers
// ---------------------------------------------------------------------------
function mapSupabaseProduct(row: any): Product {
  const images = Array.isArray(row.product_images)
    ? [...row.product_images].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return (a.display_order ?? 0) - (b.display_order ?? 0);
      })
    : [];
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    category_id: row.category_id,
    category: row.categories ?? null,
    breed_or_species: row.breed_or_species,
    attributes: row.attributes ?? {},
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    price_on_request: Boolean(row.price_on_request),
    sale_unit: row.sale_unit || 'unité',
    stock_quantity: row.stock_quantity === null || row.stock_quantity === undefined ? null : Number(row.stock_quantity),
    track_stock: Boolean(row.track_stock),
    status: row.status,
    images,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function generateClientOrderCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear().toString().slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `FI-${ymd}-${rand}`;
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------
export async function getAuthStatus(): Promise<AdminSessionStatus> {
  if (isSupabaseEnabled && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) {
      return { authenticated: false, needsSetup: false, envManaged: false, email: null, mode: 'supabase' };
    }
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('email')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!adminRow) {
      return { authenticated: false, needsSetup: false, envManaged: false, email: null, mode: 'supabase' };
    }
    return { authenticated: true, needsSetup: false, envManaged: false, email: user.email ?? null, mode: 'supabase' };
  }
  return localFetch<AdminSessionStatus>('/api/auth/status');
}

export async function setupFirstAdmin(email: string, password: string): Promise<{ email: string }> {
  if (isSupabaseEnabled) {
    throw new Error('En mode Supabase, créez le premier administrateur depuis la console Supabase (voir README).');
  }
  const res = await localFetch<{ token: string; email: string }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return { email: res.email };
}

export async function loginAdmin(email: string, password: string): Promise<{ email: string }> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Identifiants incorrects.');
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('email')
      .eq('user_id', data.user.id)
      .maybeSingle();
    if (!adminRow) {
      await supabase.auth.signOut();
      throw new Error('Ce compte n’est pas autorisé à accéder à l’administration.');
    }
    return { email: data.user.email ?? email };
  }
  const res = await localFetch<{ token: string; email: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return { email: res.email };
}

export async function logoutAdmin(): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    await supabase.auth.signOut();
    return;
  }
  try {
    await localFetch('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function requestPasswordReset(email: string): Promise<string> {
  if (isSupabaseEnabled && supabase) {
    const redirectTo = `${window.location.origin}/admin`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(error.message);
    return 'Un e-mail de réinitialisation a été envoyé si cette adresse existe.';
  }
  const res = await localFetch<{ message: string }>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res.message;
}

export async function confirmPasswordReset(email: string, code: string, newPassword: string): Promise<string> {
  if (isSupabaseEnabled) {
    throw new Error('Utilisez le lien reçu par e-mail pour réinitialiser votre mot de passe Supabase.');
  }
  const res = await localFetch<{ message: string }>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, code, new_password: newPassword }),
  });
  return res.message;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export async function fetchSettings(): Promise<FarmSettings> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase.from('farm_settings').select('*').eq('id', 'default').single();
    if (error) throw new Error(error.message);
    return data as FarmSettings;
  }
  return localFetch<FarmSettings>('/api/settings');
}

export async function fetchCategories(): Promise<Category[]> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  }
  return localFetch<Category[]>('/api/categories');
}

export async function fetchPublicProducts(params?: {
  category?: string;
  q?: string;
  sort?: string;
}): Promise<Product[]> {
  if (isSupabaseEnabled && supabase) {
    let query = supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .in('status', ['published', 'out_of_stock'])
      .order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    let items = (data ?? []).map(mapSupabaseProduct);

    if (params?.category) {
      items = items.filter((p) => p.category?.slug === params.category || p.category_id === params.category);
    }
    if (params?.q) {
      const q = params.q.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.breed_or_species ?? '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (params?.sort === 'price_asc') {
      items.sort((a, b) => (a.price_on_request ? 1 : 0) - (b.price_on_request ? 1 : 0) || (a.price ?? 0) - (b.price ?? 0));
    } else if (params?.sort === 'price_desc') {
      items.sort((a, b) => (a.price_on_request ? 1 : 0) - (b.price_on_request ? 1 : 0) || (b.price ?? 0) - (a.price ?? 0));
    } else if (params?.sort === 'availability') {
      const avail = (p: Product) => (p.status === 'published' && (!p.track_stock || (p.stock_quantity ?? 1) > 0) ? 0 : 1);
      items.sort((a, b) => avail(a) - avail(b));
    }
    return items;
  }

  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.q) qs.set('q', params.q);
  if (params?.sort) qs.set('sort', params.sort);
  const queryStr = qs.toString();
  return localFetch<Product[]>(`/api/products${queryStr ? `?${queryStr}` : ''}`);
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .eq('slug', slug)
      .in('status', ['published', 'out_of_stock'])
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapSupabaseProduct(data) : null;
  }
  try {
    return await localFetch<Product>(`/api/products/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
}

export async function createOrderRequest(input: OrderInput): Promise<Order> {
  if (isSupabaseEnabled && supabase) {
    const orderCode = generateClientOrderCode();
    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_code: orderCode,
        customer_name: input.customer_name,
        phone: input.phone,
        delivery_method: input.delivery_method,
        neighborhood: input.neighborhood || null,
        address: input.address || null,
        preferred_payment: input.preferred_payment,
        whatsapp_destination: input.whatsapp_destination || null,
        notes: input.notes || null,
        products_snapshot: input.products_snapshot,
        estimated_total: input.estimated_total,
        status: 'nouvelle_demande',
      })
      .select()
      .single();
    if (error) {
      // If RLS blocks SELECT for anon on inserted row, return the generated object
      return {
        id: crypto.randomUUID(),
        order_code: orderCode,
        customer_name: input.customer_name,
        phone: input.phone,
        delivery_method: input.delivery_method,
        neighborhood: input.neighborhood || null,
        address: input.address || null,
        preferred_payment: input.preferred_payment,
        whatsapp_destination: input.whatsapp_destination || null,
        notes: input.notes || null,
        products_snapshot: input.products_snapshot,
        estimated_total: input.estimated_total,
        status: 'nouvelle_demande',
        created_at: new Date().toISOString(),
      };
    }
    return data as Order;
  }
  return localFetch<Order>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------
export async function fetchAdminStats(): Promise<AdminStats> {
  if (isSupabaseEnabled && supabase) {
    const [productsRes, catsRes, ordersRes] = await Promise.all([
      supabase.from('products').select('status, track_stock, stock_quantity'),
      supabase.from('categories').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('status'),
    ]);
    const prods = productsRes.data ?? [];
    const orders = ordersRes.data ?? [];
    return {
      total_products: prods.length,
      available_products: prods.filter((p) => p.status === 'published' && (!p.track_stock || p.stock_quantity === null || p.stock_quantity > 0)).length,
      out_of_stock_products: prods.filter((p) => p.status === 'out_of_stock' || (p.track_stock && p.stock_quantity !== null && p.stock_quantity <= 0)).length,
      draft_products: prods.filter((p) => p.status === 'draft').length,
      total_categories: catsRes.count ?? 0,
      total_orders: orders.length,
      new_orders: orders.filter((o) => o.status === 'nouvelle_demande').length,
    };
  }
  return localFetch<AdminStats>('/api/admin/stats');
}

export async function fetchAdminProducts(): Promise<Product[]> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSupabaseProduct);
  }
  return localFetch<Product[]>('/api/admin/products');
}

export async function createProduct(input: ProductInput): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const slug = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: prod, error } = await supabase
      .from('products')
      .insert({
        name: input.name,
        slug,
        description: input.description ?? '',
        category_id: input.category_id || null,
        breed_or_species: input.breed_or_species || null,
        attributes: input.attributes ?? {},
        price: input.price_on_request ? null : input.price ?? null,
        price_on_request: input.price_on_request,
        sale_unit: input.sale_unit,
        stock_quantity: input.stock_quantity ?? null,
        track_stock: input.track_stock,
        status: input.status,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((i) => i.is_primary);
      await supabase.from('product_images').insert(
        input.images.map((img, idx) => ({
          product_id: prod.id,
          image_url: img.image_url,
          is_primary: hasPrimary ? img.is_primary : idx === 0,
          display_order: idx,
        }))
      );
    }
    const { data: full } = await supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .eq('id', prod.id)
      .single();
    return mapSupabaseProduct(full);
  }
  return localFetch<Product>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase
      .from('products')
      .update({
        name: input.name,
        description: input.description ?? '',
        category_id: input.category_id || null,
        breed_or_species: input.breed_or_species || null,
        attributes: input.attributes ?? {},
        price: input.price_on_request ? null : input.price ?? null,
        price_on_request: input.price_on_request,
        sale_unit: input.sale_unit,
        stock_quantity: input.stock_quantity ?? null,
        track_stock: input.track_stock,
        status: input.status,
      })
      .eq('id', id);
    if (error) throw new Error(error.message);
    await supabase.from('product_images').delete().eq('product_id', id);
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((i) => i.is_primary);
      await supabase.from('product_images').insert(
        input.images.map((img, idx) => ({
          product_id: id,
          image_url: img.image_url,
          is_primary: hasPrimary ? img.is_primary : idx === 0,
          display_order: idx,
        }))
      );
    }
    const { data: full } = await supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .eq('id', id)
      .single();
    return mapSupabaseProduct(full);
  }
  return localFetch<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function patchProduct(
  id: string,
  patch: Partial<{
    price: number | null;
    price_on_request: boolean;
    stock_quantity: number | null;
    track_stock: boolean;
    status: ProductStatus;
  }>
): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('products').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    const { data: full } = await supabase
      .from('products')
      .select('*, categories(*), product_images(*)')
      .eq('id', id)
      .single();
    return mapSupabaseProduct(full);
  }
  return localFetch<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function duplicateProduct(id: string): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const { data: orig, error } = await supabase
      .from('products')
      .select('*, product_images(*)')
      .eq('id', id)
      .single();
    if (error || !orig) throw new Error('Produit introuvable.');
    return createProduct({
      name: `${orig.name} (copie)`,
      category_id: orig.category_id,
      breed_or_species: orig.breed_or_species,
      description: orig.description,
      attributes: orig.attributes,
      price: orig.price,
      price_on_request: orig.price_on_request,
      sale_unit: orig.sale_unit,
      stock_quantity: orig.stock_quantity,
      track_stock: orig.track_stock,
      status: 'draft',
      images: (orig.product_images ?? []).map((img: any, idx: number) => ({
        image_url: img.image_url,
        is_primary: img.is_primary,
        display_order: idx,
      })),
    });
  }
  return localFetch<Product>(`/api/admin/products/${encodeURIComponent(id)}/duplicate`, {
    method: 'POST',
  });
}

export async function deleteProduct(id: string): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  await localFetch(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Categories
export async function createCategory(input: {
  name: string;
  description?: string | null;
  image?: string | null;
  is_illustrative?: boolean;
}): Promise<Category> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .insert({
        name: input.name,
        slug: slugify(input.name),
        description: input.description || null,
        image: input.image || null,
        is_illustrative: Boolean(input.is_illustrative),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  }
  return localFetch<Category>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateCategory(
  id: string,
  input: {
    name: string;
    description?: string | null;
    image?: string | null;
    is_illustrative?: boolean;
  }
): Promise<Category> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .update({
        name: input.name,
        slug: slugify(input.name),
        description: input.description || null,
        image: input.image || null,
        is_illustrative: Boolean(input.is_illustrative),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  }
  return localFetch<Category>(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  await localFetch(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Orders
export async function fetchAdminOrders(): Promise<Order[]> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Order[];
  }
  return localFetch<Order[]>('/api/admin/orders');
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as Order;
  }
  return localFetch<Order>(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function deleteOrder(id: string): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  await localFetch(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Settings
export async function updateSettings(input: Omit<FarmSettings, 'id' | 'updated_at'>): Promise<FarmSettings> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('farm_settings')
      .update(input)
      .eq('id', 'default')
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as FarmSettings;
  }
  return localFetch<FarmSettings>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

// Image Uploads
export async function uploadImages(files: File[]): Promise<string[]> {
  if (isSupabaseEnabled && supabase) {
    const urls: string[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
      const path = `${Date.now()}-${crypto.randomUUID()}.${safeExt}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const res = await localFetch<{ urls: string[] }>('/api/admin/upload', {
    method: 'POST',
    body: formData,
  });
  return res.urls;
}
