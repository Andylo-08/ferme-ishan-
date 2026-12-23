-- ============================================================================
-- FERME ISHAN — Schéma Supabase (PostgreSQL + RLS + Storage)
-- Exécuter ce script dans l'éditeur SQL de votre projet Supabase.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Table des administrateurs autorisés
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz not null default now()
);

-- Fonction de vérification administrateur (utilisée par les politiques RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

-- 2. Table des catégories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  image text,
  is_illustrative boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Table des produits
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  breed_or_species text,
  attributes jsonb not null default '{}'::jsonb,
  price numeric(12, 2),
  price_on_request boolean not null default false,
  sale_unit text not null default 'unité',
  stock_quantity integer,
  track_stock boolean not null default true,
  status text not null default 'draft' check (status in ('published', 'draft', 'out_of_stock')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Table des images produits
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  is_primary boolean not null default false,
  display_order integer not null default 0
);

-- 5. Table des demandes de commande
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  customer_name text not null,
  phone text not null,
  delivery_method text not null check (delivery_method in ('livraison', 'retrait')),
  neighborhood text,
  address text,
  preferred_payment text not null,
  whatsapp_destination text,
  notes text,
  products_snapshot jsonb not null default '[]'::jsonb,
  estimated_total numeric(12, 2),
  status text not null default 'nouvelle_demande' check (
    status in (
      'nouvelle_demande',
      'a_confirmer',
      'confirmee_manuellement',
      'en_preparation',
      'livree_ou_retiree',
      'annulee'
    )
  ),
  created_at timestamptz not null default now()
);

-- 6. Table des paramètres de la ferme
create table if not exists public.farm_settings (
  id text primary key default 'default',
  farm_name text not null,
  logo_url text,
  phone_primary text not null,
  phone_secondary text,
  whatsapp_primary text not null,
  whatsapp_secondary text,
  location text not null,
  payment_methods jsonb not null default '["NITA", "AMANA", "Espèces"]'::jsonb,
  delivery_information text not null,
  opening_hours text,
  social_links jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Index utiles
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_product_images_product_id on public.product_images(product_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- Trigger de mise à jour automatique de updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_farm_settings_updated_at on public.farm_settings;
create trigger trg_farm_settings_updated_at
  before update on public.farm_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.farm_settings enable row level security;

-- admin_users : visible uniquement par l'administrateur lui-même
create policy "admin_users_select_self" on public.admin_users
  for select using (auth.uid() = user_id);

-- categories : lecture publique, écriture admin
create policy "categories_public_read" on public.categories
  for select using (true);
create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- products : lecture publique uniquement pour publiés / épuisés, accès complet admin
create policy "products_public_read" on public.products
  for select using (status in ('published', 'out_of_stock') or public.is_admin());
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- product_images : lecture publique si le produit est visible, écriture admin
create policy "product_images_public_read" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.status in ('published', 'out_of_stock') or public.is_admin())
    )
  );
create policy "product_images_admin_write" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

-- orders : création publique (demande de commande), lecture/modification/suppression admin uniquement
create policy "orders_public_insert" on public.orders
  for insert with check (true);
create policy "orders_admin_read" on public.orders
  for select using (public.is_admin());
create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());
create policy "orders_admin_delete" on public.orders
  for delete using (public.is_admin());

-- farm_settings : lecture publique, modification admin
create policy "farm_settings_public_read" on public.farm_settings
  for select using (true);
create policy "farm_settings_admin_write" on public.farm_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- Stockage des images (Supabase Storage)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "product_images_storage_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "product_images_storage_admin_insert" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

create policy "product_images_storage_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

create policy "product_images_storage_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================================
-- Données initiales officielles (aucun produit fictif)
-- ============================================================================
insert into public.categories (name, slug, description, image, is_illustrative, display_order)
values
  ('Poules et volailles', 'poules-et-volailles', 'Poules et volailles de différentes races proposées selon les disponibilités de la ferme.', '/src/assets/images/category_poules_1798034905221.jpg', true, 1),
  ('Poussins', 'poussins', 'Poussins de différentes races disponibles à l’unité ou en lot pour particuliers et éleveurs.', '/src/assets/images/category_poussins_1798034906139.jpg', true, 2),
  ('Chèvres', 'chevres', 'Chèvres sélectionnées et proposées à l’unité ou en plusieurs têtes selon arrivages.', '/src/assets/images/category_chevres_1798034906474.jpg', true, 3),
  ('Vaches et bovins', 'vaches-et-bovins', 'Vaches et bovins proposés à la vente individuelle selon les disponibilités.', '/src/assets/images/category_vaches_1798034906324.jpg', true, 4),
  ('Poissons vivants', 'poissons-vivants', 'Poissons vendus vivants et à l’unité, en petite ou grande quantité.', '/src/assets/images/category_poissons_1798034906386.jpg', true, 5)
on conflict (slug) do nothing;

insert into public.farm_settings (
  id, farm_name, logo_url, phone_primary, phone_secondary,
  whatsapp_primary, whatsapp_secondary, location,
  payment_methods, delivery_information
) values (
  'default',
  'FERME ISHAN',
  null,
  '+227 96 88 71 39',
  '+227 97 08 26 43',
  '+227 96 88 71 39',
  '+227 97 08 26 43',
  'Niamey, Niger, à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey)',
  '["NITA", "AMANA", "Espèces"]'::jsonb,
  'Livraison à domicile à Niamey, selon les modalités et frais confirmés avec la ferme sur WhatsApp. Retrait sur place à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey).'
)
on conflict (id) do nothing;
