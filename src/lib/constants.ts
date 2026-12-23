import type { DeliveryMethod, OrderItemSnapshot, OrderStatus, ProductStatus } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_farm_sahel_1798034905188.jpg';

export const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'poules-et-volailles': '/src/assets/images/category_poules_1798034905221.jpg',
  poussins: '/src/assets/images/category_poussins_1798034906139.jpg',
  chevres: '/src/assets/images/category_chevres_1798034906474.jpg',
  'vaches-et-bovins': '/src/assets/images/category_vaches_1798034906324.jpg',
  'poissons-vivants': '/src/assets/images/category_poissons_1798034906386.jpg',
};

export const OFFICIAL_PLUS_CODE = 'H386+72, Niamey';

export function extractPlusCode(location?: string | null): string {
  if (!location) return OFFICIAL_PLUS_CODE;
  const match = location.match(/[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}(?:,\s*[^)]+)?/i);
  return match ? match[0].trim() : OFFICIAL_PLUS_CODE;
}

export const OFFICIAL_PICKUP_TEXT =
  'Retrait à la ferme, à proximité de la Pharmacie SONUCI, quartier Koubia, Niamey (H386+72, Niamey).';

export const SALE_UNIT_PRESETS = [
  'unité',
  'poisson',
  'animal',
  'poussin',
  'poule',
  'lot',
  'carton',
];

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  published: 'Publié',
  draft: 'Brouillon',
  out_of_stock: 'Épuisé',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  nouvelle_demande: 'Nouvelle demande',
  a_confirmer: 'À confirmer',
  confirmee_manuellement: 'Confirmée manuellement',
  en_preparation: 'En préparation',
  livree_ou_retiree: 'Livrée ou retirée',
  annulee: 'Annulée',
};

export const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'nouvelle_demande',
  'a_confirmer',
  'confirmee_manuellement',
  'en_preparation',
  'livree_ou_retiree',
  'annulee',
];

export function formatPriceXOF(amount: number | null | undefined, priceOnRequest?: boolean): string {
  if (priceOnRequest || amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Prix sur demande';
  }
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${formatted} FCFA`;
}

export function formatDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function normalizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function normalizePhoneForTel(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = normalizePhoneForWhatsApp(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppOrderMessage(params: {
  farmName?: string;
  customerName: string;
  phone?: string;
  items: OrderItemSnapshot[];
  deliveryMethod: DeliveryMethod;
  neighborhood?: string;
  address?: string;
  preferredPayment: string;
  estimatedTotal: number | null;
  notes?: string;
  orderCode?: string;
}): string {
  const farm = params.farmName || 'FERME ISHAN';
  const lines = params.items.map((item) => {
    const unitLabel = item.sale_unit === 'unité' ? 'unité(s)' : item.sale_unit;
    const pricePart =
      item.price_on_request || item.unit_price === null
        ? 'Prix sur demande'
        : `${formatPriceXOF(item.unit_price)} / ${item.sale_unit}`;
    const breedPart = item.breed_or_species ? ` (${item.breed_or_species})` : '';
    return `- ${item.name}${breedPart} : ${item.quantity} ${unitLabel} — ${pricePart}`;
  });

  const receptionLabel =
    params.deliveryMethod === 'livraison'
      ? 'Livraison à domicile (frais à confirmer par la ferme)'
      : 'Retrait sur place à la ferme';

  const addressValue =
    params.deliveryMethod === 'livraison'
      ? [params.neighborhood, params.address].filter(Boolean).join(' — ') || 'À préciser'
      : OFFICIAL_PICKUP_TEXT;

  const hasUnknownPrice = params.items.some((i) => i.price_on_request || i.unit_price === null);
  const totalValue =
    !hasUnknownPrice && params.estimatedTotal !== null
      ? formatPriceXOF(params.estimatedTotal)
      : params.estimatedTotal !== null && params.estimatedTotal > 0
      ? `${formatPriceXOF(params.estimatedTotal)} + article(s) à prix sur demande`
      : 'À confirmer (prix sur demande)';

  const parts = [
    `Bonjour ${farm},`,
    '',
    'Je souhaite passer une commande.',
    params.orderCode ? `Référence : ${params.orderCode}` : '',
    '',
    `Nom : ${params.customerName.trim()}`,
    params.phone ? `Téléphone : ${params.phone.trim()}` : '',
    '',
    'Produits :',
    ...lines,
    '',
    'Mode de réception :',
    receptionLabel,
    '',
    'Adresse :',
    addressValue,
    '',
    'Moyen de paiement préféré :',
    params.preferredPayment,
    '',
    'Total estimatif :',
    totalValue,
  ];

  if (params.notes && params.notes.trim()) {
    parts.push('', 'Informations complémentaires :', params.notes.trim());
  }

  parts.push('', 'Merci de confirmer la disponibilité et les modalités de ma commande.');

  return parts.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}

export function sanitizeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || 'produit'
  );
}

/**
 * Compresses and resizes an image on the client (max 1600px) so photos taken
 * on Android/iPhone upload quickly over mobile networks.
 */
export async function optimizeImageFile(file: File, maxDimension = 1600, quality = 0.84): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 220 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension && file.size < 900 * 1024) {
        resolve(file);
        return;
      }
      if (width > height) {
        if (width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        }
      } else if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const ext = outputType === 'image/png' ? '.png' : '.jpg';
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}${ext}`, { type: outputType }));
        },
        outputType,
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function isProductAvailable(product: {
  status: ProductStatus;
  track_stock: boolean;
  stock_quantity: number | null;
}): boolean {
  if (product.status !== 'published') return false;
  if (product.track_stock && product.stock_quantity !== null && product.stock_quantity <= 0) {
    return false;
  }
  return true;
}

export function getPrimaryImage(product: {
  images?: Array<{ image_url: string; is_primary: boolean; display_order: number }>;
}): string | null {
  if (!product.images || product.images.length === 0) return null;
  const primary = product.images.find((i) => i.is_primary);
  return (primary ?? product.images[0]).image_url;
}
