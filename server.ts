import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import Database from 'better-sqlite3';
import { z } from 'zod';
import 'dotenv/config';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Database initialization (SQLite via better-sqlite3)
// ---------------------------------------------------------------------------
const db = new Database(path.join(DATA_DIR, 'ferme_ishan.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image TEXT,
    is_illustrative INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    breed_or_species TEXT,
    attributes_json TEXT NOT NULL DEFAULT '{}',
    price REAL,
    price_on_request INTEGER NOT NULL DEFAULT 0,
    sale_unit TEXT NOT NULL DEFAULT 'unité',
    stock_quantity INTEGER,
    track_stock INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('published', 'draft', 'out_of_stock')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_primary INTEGER NOT NULL DEFAULT 0,
    display_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    delivery_method TEXT NOT NULL CHECK (delivery_method IN ('livraison', 'retrait')),
    neighborhood TEXT,
    address TEXT,
    preferred_payment TEXT NOT NULL,
    whatsapp_destination TEXT,
    notes TEXT,
    products_snapshot_json TEXT NOT NULL,
    estimated_total REAL,
    status TEXT NOT NULL DEFAULT 'nouvelle_demande',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS farm_settings (
    id TEXT PRIMARY KEY,
    farm_name TEXT NOT NULL,
    logo_url TEXT,
    phone_primary TEXT NOT NULL,
    phone_secondary TEXT,
    whatsapp_primary TEXT NOT NULL,
    whatsapp_secondary TEXT,
    location TEXT NOT NULL,
    payment_methods_json TEXT NOT NULL,
    delivery_information TEXT NOT NULL,
    opening_hours TEXT,
    social_links_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
  CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
`);

// Seed the 5 official initial categories (no fake products are ever seeded)
const nowIso = () => new Date().toISOString();

const existingCatCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
if (existingCatCount === 0) {
  const seedCats = [
    {
      id: 'cat-poules',
      name: 'Poules et volailles',
      slug: 'poules-et-volailles',
      description: 'Poules et volailles de différentes races proposées selon les disponibilités de la ferme.',
      image: '/src/assets/images/category_poules_1798034905221.jpg',
      display_order: 1,
    },
    {
      id: 'cat-poussins',
      name: 'Poussins',
      slug: 'poussins',
      description: 'Poussins de différentes races disponibles à l’unité ou en lot pour particuliers et éleveurs.',
      image: '/src/assets/images/category_poussins_1798034906139.jpg',
      display_order: 2,
    },
    {
      id: 'cat-chevres',
      name: 'Chèvres',
      slug: 'chevres',
      description: 'Chèvres sélectionnées et proposées à l’unité ou en plusieurs têtes selon arrivages.',
      image: '/src/assets/images/category_chevres_1798034906474.jpg',
      display_order: 3,
    },
    {
      id: 'cat-vaches',
      name: 'Vaches et bovins',
      slug: 'vaches-et-bovins',
      description: 'Vaches et bovins proposés à la vente individuelle selon les disponibilités.',
      image: '/src/assets/images/category_vaches_1798034906324.jpg',
      display_order: 4,
    },
    {
      id: 'cat-poissons',
      name: 'Poissons vivants',
      slug: 'poissons-vivants',
      description: 'Poissons vendus vivants et à l’unité, en petite ou grande quantité.',
      image: '/src/assets/images/category_poissons_1798034906386.jpg',
      display_order: 5,
    },
  ];
  const insertCat = db.prepare(`
    INSERT INTO categories (id, name, slug, description, image, is_illustrative, display_order, created_at)
    VALUES (@id, @name, @slug, @description, @image, 1, @display_order, @created_at)
  `);
  const tx = db.transaction(() => {
    for (const c of seedCats) {
      insertCat.run({ ...c, created_at: nowIso() });
    }
  });
  tx();
}

// Seed official farm_settings row
const OFFICIAL_LOCATION =
  'Niamey, Niger, à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey)';
const existingSettings = db
  .prepare('SELECT id, location FROM farm_settings WHERE id = ?')
  .get('default') as { id: string; location: string } | undefined;
if (!existingSettings) {
  db.prepare(`
    INSERT INTO farm_settings (
      id, farm_name, logo_url, phone_primary, phone_secondary,
      whatsapp_primary, whatsapp_secondary, location,
      payment_methods_json, delivery_information, opening_hours, social_links_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'default',
    'FERME ISHAN',
    null,
    '+227 96 88 71 39',
    '+227 97 08 26 43',
    '+227 96 88 71 39',
    '+227 97 08 26 43',
    OFFICIAL_LOCATION,
    JSON.stringify(['NITA', 'AMANA', 'Espèces']),
    'Livraison à domicile à Niamey, selon les modalités et frais confirmés avec la ferme sur WhatsApp. Retrait sur place à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey).',
    null,
    JSON.stringify({}),
    nowIso()
  );
} else if (existingSettings.location === 'Niamey, Niger, à proximité de la Pharmacie SONUCI, quartier Koubia') {
  db.prepare('UPDATE farm_settings SET location = ?, delivery_information = ?, updated_at = ? WHERE id = ?').run(
    OFFICIAL_LOCATION,
    'Livraison à domicile à Niamey, selon les modalités et frais confirmés avec la ferme sur WhatsApp. Retrait sur place à proximité de la Pharmacie SONUCI, quartier Koubia (H386+72, Niamey).',
    nowIso(),
    'default'
  );
}

// ---------------------------------------------------------------------------
// Security helpers (scrypt hashing, opaque Bearer tokens, URL sanitization)
// ---------------------------------------------------------------------------
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function safeCompareString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function createSession(email: string): string {
  // Clean expired sessions opportunistically
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(nowIso());
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    'INSERT INTO admin_sessions (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, email, expiresAt, nowIso());
  return rawToken;
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function hasStoredAdmin(): boolean {
  const row = db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number };
  return row.c > 0;
}

function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(text: string): string {
  const base = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base || 'element';
}

function uniqueProductSlug(name: string, excludeId?: string): string {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (true) {
    const row = excludeId
      ? db.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').get(candidate, excludeId)
      : db.prepare('SELECT id FROM products WHERE slug = ?').get(candidate);
    if (!row) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

function uniqueCategorySlug(name: string, excludeId?: string): string {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (true) {
    const row = excludeId
      ? db.prepare('SELECT id FROM categories WHERE slug = ? AND id != ?').get(candidate, excludeId)
      : db.prepare('SELECT id FROM categories WHERE slug = ?').get(candidate);
    if (!row) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

function generateOrderCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear().toString().slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `FI-${ymd}-${rand}`;
}

// Simple in-memory rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, max = 15, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

// ---------------------------------------------------------------------------
// Data serialization helpers
// ---------------------------------------------------------------------------
function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatCategory(row: any) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    image: row.image,
    is_illustrative: Boolean(row.is_illustrative),
    display_order: row.display_order,
    created_at: row.created_at,
  };
}

function hydrateProducts(rows: any[]) {
  if (rows.length === 0) return [];
  const cats = db.prepare('SELECT * FROM categories').all() as any[];
  const catMap = new Map(cats.map((c) => [c.id, formatCategory(c)]));

  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const imgs = db
    .prepare(
      `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_primary DESC, display_order ASC`
    )
    .all(...ids) as any[];

  const imgMap = new Map<string, any[]>();
  for (const img of imgs) {
    const list = imgMap.get(img.product_id) ?? [];
    list.push({
      id: img.id,
      product_id: img.product_id,
      image_url: img.image_url,
      is_primary: Boolean(img.is_primary),
      display_order: img.display_order,
    });
    imgMap.set(img.product_id, list);
  }

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description ?? '',
    category_id: r.category_id,
    category: r.category_id ? catMap.get(r.category_id) ?? null : null,
    breed_or_species: r.breed_or_species,
    attributes: safeJsonParse(r.attributes_json, {}),
    price: r.price === null || r.price === undefined ? null : Number(r.price),
    price_on_request: Boolean(r.price_on_request),
    sale_unit: r.sale_unit,
    stock_quantity: r.stock_quantity === null || r.stock_quantity === undefined ? null : Number(r.stock_quantity),
    track_stock: Boolean(r.track_stock),
    status: r.status,
    images: imgMap.get(r.id) ?? [],
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
}

function formatOrder(row: any) {
  return {
    id: row.id,
    order_code: row.order_code,
    customer_name: row.customer_name,
    phone: row.phone,
    delivery_method: row.delivery_method,
    neighborhood: row.neighborhood,
    address: row.address,
    preferred_payment: row.preferred_payment,
    whatsapp_destination: row.whatsapp_destination,
    notes: row.notes,
    products_snapshot: safeJsonParse(row.products_snapshot_json, []),
    estimated_total: row.estimated_total === null ? null : Number(row.estimated_total),
    status: row.status,
    created_at: row.created_at,
  };
}

function formatSettings(row: any) {
  return {
    id: row.id,
    farm_name: row.farm_name,
    logo_url: row.logo_url,
    phone_primary: row.phone_primary,
    phone_secondary: row.phone_secondary,
    whatsapp_primary: row.whatsapp_primary,
    whatsapp_secondary: row.whatsapp_secondary,
    location: row.location,
    payment_methods: safeJsonParse<string[]>(row.payment_methods_json, ['NITA', 'AMANA', 'Espèces']),
    delivery_information: row.delivery_information,
    opening_hours: row.opening_hours,
    social_links: safeJsonParse(row.social_links_json, {}),
    updated_at: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// File upload configuration (multer with strict MIME/ext validation)
// ---------------------------------------------------------------------------
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIMES[file.mimetype] ?? '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(ALLOWED_MIMES, file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format d’image non pris en charge. Utilisez JPG, PNG ou WebP.'));
    }
  },
});

// ---------------------------------------------------------------------------
// Validation schemas (zod)
// ---------------------------------------------------------------------------
const safeUrlSchema = z
  .string()
  .max(2048)
  .refine((v) => isSafeUrl(v), { message: 'URL invalide' });

const productInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category_id: z.string().trim().min(1).nullable().optional(),
  breed_or_species: z.string().trim().max(120).nullable().optional(),
  description: z.string().max(4000).optional().default(''),
  attributes: z
    .object({
      age: z.string().max(80).optional(),
      sex: z.string().max(60).optional(),
      size: z.string().max(80).optional(),
      weight: z.string().max(80).optional(),
      characteristics: z.string().max(1000).optional(),
    })
    .optional()
    .default({}),
  price: z.number().min(0).max(1000000000).nullable().optional(),
  price_on_request: z.boolean().default(false),
  sale_unit: z.string().trim().min(1).max(60).default('unité'),
  stock_quantity: z.number().int().min(0).max(1000000).nullable().optional(),
  track_stock: z.boolean().default(true),
  status: z.enum(['published', 'draft', 'out_of_stock']).default('draft'),
  images: z
    .array(
      z.object({
        image_url: safeUrlSchema,
        is_primary: z.boolean().default(false),
        display_order: z.number().int().min(0).default(0),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

const productPatchSchema = z.object({
  price: z.number().min(0).max(1000000000).nullable().optional(),
  price_on_request: z.boolean().optional(),
  stock_quantity: z.number().int().min(0).max(1000000).nullable().optional(),
  track_stock: z.boolean().optional(),
  status: z.enum(['published', 'draft', 'out_of_stock']).optional(),
});

const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().max(500).nullable().optional(),
  image: safeUrlSchema.nullable().optional(),
  is_illustrative: z.boolean().optional().default(false),
  display_order: z.number().int().min(0).max(999).optional(),
});

const orderInputSchema = z.object({
  customer_name: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(6).max(40),
  delivery_method: z.enum(['livraison', 'retrait']),
  neighborhood: z.string().trim().max(140).nullable().optional(),
  address: z.string().trim().max(400).nullable().optional(),
  preferred_payment: z.string().trim().min(1).max(60),
  whatsapp_destination: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  products_snapshot: z
    .array(
      z.object({
        product_id: z.string().min(1),
        name: z.string().min(1).max(200),
        category_name: z.string().max(120).nullable().optional(),
        breed_or_species: z.string().max(120).nullable().optional(),
        quantity: z.number().int().min(1).max(100000),
        sale_unit: z.string().min(1).max(60),
        unit_price: z.number().min(0).nullable(),
        price_on_request: z.boolean(),
        subtotal: z.number().min(0).nullable(),
      })
    )
    .min(1)
    .max(50),
  estimated_total: z.number().min(0).nullable(),
});

const orderStatusSchema = z.object({
  status: z.enum([
    'nouvelle_demande',
    'a_confirmer',
    'confirmee_manuellement',
    'en_preparation',
    'livree_ou_retiree',
    'annulee',
  ]),
});

const settingsInputSchema = z.object({
  farm_name: z.string().trim().min(2).max(120),
  logo_url: safeUrlSchema.nullable().optional(),
  phone_primary: z.string().trim().min(6).max(40),
  phone_secondary: z.string().trim().max(40).nullable().optional(),
  whatsapp_primary: z.string().trim().min(6).max(40),
  whatsapp_secondary: z.string().trim().max(40).nullable().optional(),
  location: z.string().trim().min(4).max(300),
  payment_methods: z.array(z.string().trim().min(1).max(40)).min(1).max(10),
  delivery_information: z.string().trim().min(4).max(1000),
  opening_hours: z.string().trim().max(240).nullable().optional(),
  social_links: z
    .object({
      facebook: safeUrlSchema.optional().or(z.literal('')),
      instagram: safeUrlSchema.optional().or(z.literal('')),
      tiktok: safeUrlSchema.optional().or(z.literal('')),
    })
    .optional()
    .default({}),
});

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '2mb' }));

// Serve uploaded images safely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
  })
);

// Auth middleware (server-verified Authorization: Bearer token)
interface AuthedRequest extends Request {
  adminEmail?: string;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  const session = db
    .prepare('SELECT email, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(sha256(token)) as { email: string; expires_at: string } | undefined;

  if (!session || session.expires_at <= nowIso()) {
    res.status(401).json({ error: 'Session expirée ou invalide.' });
    return;
  }
  req.adminEmail = session.email;
  next();
}

// ---------------------------------------------------------------------------
// Auth API routes
// ---------------------------------------------------------------------------
app.get('/api/auth/status', (req: Request, res: Response) => {
  const envManaged = isEnvAdminConfigured();
  const stored = hasStoredAdmin();
  const needsSetup = !envManaged && !stored;
  let authenticated = false;
  let email: string | null = null;

  const token = getBearerToken(req);
  if (token) {
    const session = db
      .prepare('SELECT email, expires_at FROM admin_sessions WHERE token_hash = ?')
      .get(sha256(token)) as { email: string; expires_at: string } | undefined;
    if (session && session.expires_at > nowIso()) {
      authenticated = true;
      email = session.email;
    }
  }

  res.json({ authenticated, needsSetup, envManaged, email, mode: 'local' });
});

app.post('/api/auth/setup', (req: Request, res: Response) => {
  if (!checkRateLimit(`setup:${req.ip}`, 10)) {
    res.status(429).json({ error: 'Trop de tentatives. Réessayez plus tard.' });
    return;
  }
  if (isEnvAdminConfigured() || hasStoredAdmin()) {
    res.status(403).json({ error: 'Un compte administrateur est déjà configuré.' });
    return;
  }
  const schema = z.object({
    email: z.string().trim().email().max(160),
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const hash = hashPassword(parsed.data.password);

  try {
    const claim = db.transaction(() => {
      if (hasStoredAdmin()) {
        throw new Error('ALREADY_CLAIMED');
      }
      db.prepare(
        'INSERT INTO admin_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
      ).run(crypto.randomUUID(), email, hash, nowIso());
    });
    claim();
    const token = createSession(email);
    res.status(201).json({ token, email });
  } catch (err: any) {
    if (err?.message === 'ALREADY_CLAIMED') {
      res.status(403).json({ error: 'Un compte administrateur est déjà configuré.' });
      return;
    }
    res.status(500).json({ error: 'Impossible de créer le compte administrateur.' });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  if (!checkRateLimit(`login:${req.ip}`, 15)) {
    res.status(429).json({ error: 'Trop de tentatives de connexion. Patientez quelques minutes.' });
    return;
  }
  const schema = z.object({
    email: z.string().trim().email().max(160),
    password: z.string().min(1).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Veuillez renseigner un e-mail et un mot de passe valides.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  if (isEnvAdminConfigured()) {
    const expectedEmail = (process.env.ADMIN_EMAIL || 'admin@ferme-ishan.ne').trim().toLowerCase();
    const expectedPass = process.env.ADMIN_PASSWORD!.trim();
    if (safeCompareString(email, expectedEmail) && safeCompareString(password, expectedPass)) {
      const token = createSession(email);
      res.json({ token, email });
      return;
    }
    res.status(401).json({ error: 'Identifiants incorrects.' });
    return;
  }

  const user = db
    .prepare('SELECT email, password_hash FROM admin_users WHERE email = ?')
    .get(email) as { email: string; password_hash: string } | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Identifiants incorrects.' });
    return;
  }

  const token = createSession(user.email);
  res.json({ token, email: user.email });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (token) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha256(token));
  }
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  if (!checkRateLimit(`forgot:${req.ip}`, 8)) {
    res.status(429).json({ error: 'Trop de demandes. Réessayez plus tard.' });
    return;
  }
  if (isEnvAdminConfigured()) {
    res.status(400).json({
      error:
        'Le mot de passe est défini via la variable d’environnement ADMIN_PASSWORD. Modifiez-la dans la configuration du serveur pour le réinitialiser.',
    });
    return;
  }
  const schema = z.object({ email: z.string().trim().email().max(160) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Adresse e-mail invalide.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = db.prepare('SELECT email FROM admin_users WHERE email = ?').get(email) as
    | { email: string }
    | undefined;

  if (user) {
    const code = crypto.randomBytes(6).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare('DELETE FROM password_resets WHERE email = ?').run(email);
    db.prepare(
      'INSERT INTO password_resets (token_hash, email, expires_at, used, created_at) VALUES (?, ?, ?, 0, ?)'
    ).run(sha256(code), email, expiresAt, nowIso());
    // Never return the code in the HTTP response; log on server only.
    console.info(`[FERME ISHAN] Code de réinitialisation généré pour ${email} (valable 15 min) : ${code}`);
  }

  res.json({
    ok: true,
    message:
      'Si cette adresse correspond au compte administrateur, un code de réinitialisation valable 15 minutes a été généré dans les journaux du serveur.',
  });
});

app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  if (!checkRateLimit(`reset:${req.ip}`, 10)) {
    res.status(429).json({ error: 'Trop de tentatives. Réessayez plus tard.' });
    return;
  }
  if (isEnvAdminConfigured()) {
    res.status(400).json({ error: 'Le mot de passe est géré via ADMIN_PASSWORD.' });
    return;
  }
  const schema = z.object({
    email: z.string().trim().email().max(160),
    code: z.string().trim().min(6).max(64),
    new_password: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const codeHash = sha256(parsed.data.code.trim().toUpperCase());
  const row = db
    .prepare(
      'SELECT token_hash, expires_at, used FROM password_resets WHERE token_hash = ? AND email = ?'
    )
    .get(codeHash, email) as { token_hash: string; expires_at: string; used: number } | undefined;

  if (!row || row.used === 1 || row.expires_at <= nowIso()) {
    res.status(400).json({ error: 'Code de réinitialisation invalide ou expiré.' });
    return;
  }

  const newHash = hashPassword(parsed.data.new_password);
  const tx = db.transaction(() => {
    db.prepare('UPDATE admin_users SET password_hash = ? WHERE email = ?').run(newHash, email);
    db.prepare('UPDATE password_resets SET used = 1 WHERE token_hash = ?').run(codeHash);
    db.prepare('DELETE FROM admin_sessions WHERE email = ?').run(email);
  });
  tx();

  res.json({ ok: true, message: 'Mot de passe mis à jour. Vous pouvez maintenant vous connecter.' });
});

// ---------------------------------------------------------------------------
// Public API routes
// ---------------------------------------------------------------------------
app.get('/api/settings', (_req, res) => {
  const row = db.prepare('SELECT * FROM farm_settings WHERE id = ?').get('default');
  res.json(formatSettings(row));
});

app.get('/api/categories', (_req, res) => {
  const rows = db.prepare('SELECT * FROM categories ORDER BY display_order ASC, name ASC').all();
  res.json(rows.map(formatCategory));
});

app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';

  let sql = `
    SELECT p.* FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status IN ('published', 'out_of_stock')
  `;
  const params: any[] = [];

  if (category) {
    sql += ' AND (c.slug = ? OR p.category_id = ?)';
    params.push(category, category);
  }
  if (search) {
    sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.breed_or_species, \'\')) LIKE ? OR LOWER(p.description) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  switch (sort) {
    case 'price_asc':
      sql += ' ORDER BY p.price_on_request ASC, COALESCE(p.price, 999999999) ASC, p.created_at DESC';
      break;
    case 'price_desc':
      sql += ' ORDER BY p.price_on_request ASC, COALESCE(p.price, 0) DESC, p.created_at DESC';
      break;
    case 'availability':
      sql += " ORDER BY CASE WHEN p.status = 'published' AND (p.track_stock = 0 OR COALESCE(p.stock_quantity, 1) > 0) THEN 0 ELSE 1 END ASC, p.created_at DESC";
      break;
    default:
      sql += ' ORDER BY p.created_at DESC';
      break;
  }

  const rows = db.prepare(sql).all(...params);
  res.json(hydrateProducts(rows));
});

app.get('/api/products/:slug', (req, res) => {
  const row = db
    .prepare("SELECT * FROM products WHERE slug = ? AND status IN ('published', 'out_of_stock')")
    .get(req.params.slug);
  if (!row) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  res.json(hydrateProducts([row])[0]);
});

app.post('/api/orders', (req, res) => {
  if (!checkRateLimit(`order:${req.ip}`, 30, 10 * 60 * 1000)) {
    res.status(429).json({ error: 'Trop de demandes envoyées. Veuillez patienter.' });
    return;
  }
  const parsed = orderInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Formulaire incomplet.' });
    return;
  }
  const data = parsed.data;
  if (data.delivery_method === 'livraison' && (!data.neighborhood || !data.neighborhood.trim())) {
    res.status(400).json({ error: 'Veuillez indiquer votre quartier pour la livraison.' });
    return;
  }

  // Re-verify product existence, tracked stock, and authoritative prices server-side
  const verifiedSnapshot: any[] = [];
  let hasPriceOnRequest = false;
  let computedTotal = 0;

  for (const item of data.products_snapshot) {
    const prod = db
      .prepare(
        `SELECT p.id, p.name, p.breed_or_species, p.sale_unit, p.price, p.price_on_request,
                p.status, p.track_stock, p.stock_quantity, c.name as category_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`
      )
      .get(item.product_id) as any;

    if (!prod || prod.status === 'draft') {
      res.status(400).json({ error: `Le produit « ${item.name} » n’est plus disponible.` });
      return;
    }
    if (prod.status === 'out_of_stock') {
      res.status(400).json({ error: `Le produit « ${prod.name} » est actuellement épuisé.` });
      return;
    }
    if (prod.track_stock && prod.stock_quantity !== null && item.quantity > prod.stock_quantity) {
      res.status(400).json({
        error: `Quantité demandée supérieure au stock disponible pour « ${prod.name} » (${prod.stock_quantity} disponible(s)).`,
      });
      return;
    }

    const priceOnReq = Boolean(prod.price_on_request) || prod.price === null || prod.price === undefined;
    const unitPrice = priceOnReq ? null : Number(prod.price);
    const subtotal = priceOnReq || unitPrice === null ? null : unitPrice * item.quantity;

    if (priceOnReq || subtotal === null) {
      hasPriceOnRequest = true;
    } else {
      computedTotal += subtotal;
    }

    verifiedSnapshot.push({
      product_id: prod.id,
      name: prod.name,
      category_name: prod.category_name ?? null,
      breed_or_species: prod.breed_or_species ?? null,
      quantity: item.quantity,
      sale_unit: prod.sale_unit,
      unit_price: unitPrice,
      price_on_request: priceOnReq,
      subtotal,
    });
  }

  const authoritativeTotal = hasPriceOnRequest ? null : computedTotal;

  const id = crypto.randomUUID();
  const orderCode = generateOrderCode();
  const createdAt = nowIso();

  db.prepare(`
    INSERT INTO orders (
      id, order_code, customer_name, phone, delivery_method,
      neighborhood, address, preferred_payment, whatsapp_destination,
      notes, products_snapshot_json, estimated_total, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nouvelle_demande', ?)
  `).run(
    id,
    orderCode,
    data.customer_name,
    data.phone,
    data.delivery_method,
    data.neighborhood || null,
    data.address || null,
    data.preferred_payment,
    data.whatsapp_destination || null,
    data.notes || null,
    JSON.stringify(verifiedSnapshot),
    authoritativeTotal,
    createdAt
  );

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  res.status(201).json(formatOrder(created));
});

// ---------------------------------------------------------------------------
// Protected Admin API routes
// ---------------------------------------------------------------------------
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const totalProducts = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  const availableProducts = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM products WHERE status = 'published' AND (track_stock = 0 OR stock_quantity IS NULL OR stock_quantity > 0)"
      )
      .get() as { c: number }
  ).c;
  const outOfStockProducts = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM products WHERE status = 'out_of_stock' OR (track_stock = 1 AND stock_quantity IS NOT NULL AND stock_quantity <= 0)"
      )
      .get() as { c: number }
  ).c;
  const draftProducts = (
    db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'draft'").get() as { c: number }
  ).c;
  const totalCategories = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  const totalOrders = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  const newOrders = (
    db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'nouvelle_demande'").get() as { c: number }
  ).c;

  res.json({
    total_products: totalProducts,
    available_products: availableProducts,
    out_of_stock_products: outOfStockProducts,
    draft_products: draftProducts,
    total_categories: totalCategories,
    total_orders: totalOrders,
    new_orders: newOrders,
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM products ORDER BY updated_at DESC, created_at DESC').all();
  res.json(hydrateProducts(rows));
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données produit invalides.' });
    return;
  }
  const d = parsed.data;
  if (!d.price_on_request && (d.price === null || d.price === undefined)) {
    res.status(400).json({ error: 'Renseignez un prix ou activez « Prix sur demande ».' });
    return;
  }

  const id = crypto.randomUUID();
  const slug = uniqueProductSlug(d.name);
  const now = nowIso();
  const finalPrice = d.price_on_request ? null : d.price ?? null;
  const finalStatus =
    d.status === 'published' && d.track_stock && d.stock_quantity !== null && d.stock_quantity !== undefined && d.stock_quantity <= 0
      ? 'out_of_stock'
      : d.status;

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO products (
        id, name, slug, description, category_id, breed_or_species,
        attributes_json, price, price_on_request, sale_unit,
        stock_quantity, track_stock, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      d.name,
      slug,
      d.description,
      d.category_id || null,
      d.breed_or_species || null,
      JSON.stringify(d.attributes || {}),
      finalPrice,
      d.price_on_request ? 1 : 0,
      d.sale_unit,
      d.stock_quantity ?? null,
      d.track_stock ? 1 : 0,
      finalStatus,
      now,
      now
    );

    const insertImg = db.prepare(`
      INSERT INTO product_images (id, product_id, image_url, is_primary, display_order)
      VALUES (?, ?, ?, ?, ?)
    `);
    const hasPrimary = d.images.some((i) => i.is_primary);
    d.images.forEach((img, idx) => {
      insertImg.run(
        crypto.randomUUID(),
        id,
        img.image_url,
        (hasPrimary ? img.is_primary : idx === 0) ? 1 : 0,
        idx
      );
    });
  });
  tx();

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.status(201).json(hydrateProducts([row])[0]);
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Données produit invalides.' });
    return;
  }
  const d = parsed.data;
  if (!d.price_on_request && (d.price === null || d.price === undefined)) {
    res.status(400).json({ error: 'Renseignez un prix ou activez « Prix sur demande ».' });
    return;
  }

  const slug = existing.name !== d.name ? uniqueProductSlug(d.name, existing.id) : existing.slug;
  const now = nowIso();
  const finalPrice = d.price_on_request ? null : d.price ?? null;

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE products SET
        name = ?, slug = ?, description = ?, category_id = ?, breed_or_species = ?,
        attributes_json = ?, price = ?, price_on_request = ?, sale_unit = ?,
        stock_quantity = ?, track_stock = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(
      d.name,
      slug,
      d.description,
      d.category_id || null,
      d.breed_or_species || null,
      JSON.stringify(d.attributes || {}),
      finalPrice,
      d.price_on_request ? 1 : 0,
      d.sale_unit,
      d.stock_quantity ?? null,
      d.track_stock ? 1 : 0,
      d.status,
      now,
      existing.id
    );

    db.prepare('DELETE FROM product_images WHERE product_id = ?').run(existing.id);
    const insertImg = db.prepare(`
      INSERT INTO product_images (id, product_id, image_url, is_primary, display_order)
      VALUES (?, ?, ?, ?, ?)
    `);
    const hasPrimary = d.images.some((i) => i.is_primary);
    d.images.forEach((img, idx) => {
      insertImg.run(
        crypto.randomUUID(),
        existing.id,
        img.image_url,
        (hasPrimary ? img.is_primary : idx === 0) ? 1 : 0,
        idx
      );
    });
  });
  tx();

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id);
  res.json(hydrateProducts([row])[0]);
});

app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  const parsed = productPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Mise à jour invalide.' });
    return;
  }
  const d = parsed.data;
  const priceOnRequest = d.price_on_request ?? Boolean(existing.price_on_request);
  const price = priceOnRequest ? null : d.price !== undefined ? d.price : existing.price;
  const trackStock = d.track_stock ?? Boolean(existing.track_stock);
  const stockQty = d.stock_quantity !== undefined ? d.stock_quantity : existing.stock_quantity;
  let status = d.status ?? existing.status;

  if (d.stock_quantity !== undefined && trackStock) {
    if (stockQty !== null && stockQty <= 0 && status === 'published') {
      status = 'out_of_stock';
    } else if (stockQty !== null && stockQty > 0 && status === 'out_of_stock' && d.status === undefined) {
      status = 'published';
    }
  }

  db.prepare(`
    UPDATE products
    SET price = ?, price_on_request = ?, stock_quantity = ?, track_stock = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(price, priceOnRequest ? 1 : 0, stockQty, trackStock ? 1 : 0, status, nowIso(), existing.id);

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(existing.id);
  res.json(hydrateProducts([row])[0]);
});

app.post('/api/admin/products/:id/duplicate', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  const newId = crypto.randomUUID();
  const newName = `${existing.name} (copie)`;
  const newSlug = uniqueProductSlug(newName);
  const now = nowIso();
  const imgs = db.prepare('SELECT * FROM product_images WHERE product_id = ?').all(existing.id) as any[];

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO products (
        id, name, slug, description, category_id, breed_or_species,
        attributes_json, price, price_on_request, sale_unit,
        stock_quantity, track_stock, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
    `).run(
      newId,
      newName,
      newSlug,
      existing.description,
      existing.category_id,
      existing.breed_or_species,
      existing.attributes_json,
      existing.price,
      existing.price_on_request,
      existing.sale_unit,
      existing.stock_quantity,
      existing.track_stock,
      now,
      now
    );

    const insertImg = db.prepare(`
      INSERT INTO product_images (id, product_id, image_url, is_primary, display_order)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const img of imgs) {
      insertImg.run(crypto.randomUUID(), newId, img.image_url, img.is_primary, img.display_order);
    }
  });
  tx();

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(newId);
  res.status(201).json(hydrateProducts([row])[0]);
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Categories admin
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const parsed = categoryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Catégorie invalide.' });
    return;
  }
  const d = parsed.data;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(display_order), 0) as m FROM categories').get() as { m: number }).m;
  const id = crypto.randomUUID();
  const slug = uniqueCategorySlug(d.name);
  db.prepare(`
    INSERT INTO categories (id, name, slug, description, image, is_illustrative, display_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    d.name,
    slug,
    d.description || null,
    d.image || null,
    d.is_illustrative ? 1 : 0,
    d.display_order ?? maxOrder + 1,
    nowIso()
  );
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.status(201).json(formatCategory(row));
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Catégorie introuvable.' });
    return;
  }
  const parsed = categoryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Catégorie invalide.' });
    return;
  }
  const d = parsed.data;
  const slug = existing.name !== d.name ? uniqueCategorySlug(d.name, existing.id) : existing.slug;
  db.prepare(`
    UPDATE categories
    SET name = ?, slug = ?, description = ?, image = ?, is_illustrative = ?, display_order = ?
    WHERE id = ?
  `).run(
    d.name,
    slug,
    d.description ?? null,
    d.image ?? null,
    d.is_illustrative ? 1 : 0,
    d.display_order ?? existing.display_order,
    existing.id
  );
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(existing.id);
  res.json(formatCategory(row));
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Catégorie introuvable.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Orders admin
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  res.json(rows.map(formatOrder));
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Demande introuvable.' });
    return;
  }
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Statut invalide.' });
    return;
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(parsed.data.status, req.params.id);
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  res.json(formatOrder(row));
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Settings admin
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const parsed = settingsInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Paramètres invalides.' });
    return;
  }
  const d = parsed.data;
  db.prepare(`
    UPDATE farm_settings SET
      farm_name = ?, logo_url = ?, phone_primary = ?, phone_secondary = ?,
      whatsapp_primary = ?, whatsapp_secondary = ?, location = ?,
      payment_methods_json = ?, delivery_information = ?, opening_hours = ?,
      social_links_json = ?, updated_at = ?
    WHERE id = 'default'
  `).run(
    d.farm_name,
    d.logo_url || null,
    d.phone_primary,
    d.phone_secondary || null,
    d.whatsapp_primary,
    d.whatsapp_secondary || null,
    d.location,
    JSON.stringify(d.payment_methods),
    d.delivery_information,
    d.opening_hours || null,
    JSON.stringify(d.social_links || {}),
    nowIso()
  );
  const row = db.prepare('SELECT * FROM farm_settings WHERE id = ?').get('default');
  res.json(formatSettings(row));
});

// File upload admin
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  upload.array('files', 10)(req, res, (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Échec de l’importation de l’image.' });
      return;
    }
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Aucun fichier sélectionné.' });
      return;
    }
    const urls = files.map((f) => `/uploads/${path.basename(f.filename)}`);
    res.status(201).json({ urls });
  });
});

app.delete('/api/admin/upload/:filename', requireAdmin, (req, res) => {
  const filename = path.basename(req.params.filename);
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Chemin de fichier invalide.' });
    return;
  }
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  res.json({ ok: true });
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint introuvable.' });
});

// ---------------------------------------------------------------------------
// Frontend serving (Vite middleware in dev, static dist in production)
// ---------------------------------------------------------------------------
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FERME ISHAN actif sur http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'développement'})`);
  });
}

startServer().catch((err) => {
  console.error('Erreur au démarrage du serveur :', err);
  process.exit(1);
});
