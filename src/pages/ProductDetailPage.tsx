import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { fetchProductBySlug } from '../lib/api';
import { formatPriceXOF, isProductAvailable } from '../lib/constants';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings, addToCart } = useStore();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useSeo({
    title: product ? `${product.name} — ${settings.farm_name}` : `Produit — ${settings.farm_name}`,
    description: product?.description?.slice(0, 155) || `Fiche produit ${settings.farm_name} à Niamey.`,
  });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    setQuantity(1);
    fetchProductBySlug(slug)
      .then((data) => {
        if (active) setProduct(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-4 w-32 bg-[#EFF2EC] rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#EFF2EC] rounded-xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-40 bg-[#EFF2EC] rounded" />
            <div className="h-9 w-3/4 bg-[#EFF2EC] rounded" />
            <div className="h-6 w-32 bg-[#EFF2EC] rounded" />
            <div className="h-24 w-full bg-[#EFF2EC] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#141A16] mb-3">Produit introuvable</h1>
        <p className="text-sm text-[#4A554E] mb-6">
          Ce produit n’existe pas ou n’est actuellement plus publié dans la boutique.
        </p>
        <Link
          to="/boutique"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à la boutique
        </Link>
      </div>
    );
  }

  const available = isProductAvailable(product);
  const maxStock = product.track_stock && product.stock_quantity !== null ? product.stock_quantity : undefined;
  const images = product.images || [];
  const activeImage = images[activeImageIdx]?.image_url ?? null;

  const specs: Array<{ label: string; value: string }> = [];
  if (product.category?.name) specs.push({ label: 'Catégorie', value: product.category.name });
  if (product.breed_or_species) specs.push({ label: 'Race / Espèce', value: product.breed_or_species });
  if (product.attributes?.age) specs.push({ label: 'Âge', value: product.attributes.age });
  if (product.attributes?.sex) specs.push({ label: 'Sexe', value: product.attributes.sex });
  if (product.attributes?.size) specs.push({ label: 'Taille', value: product.attributes.size });
  if (product.attributes?.weight) specs.push({ label: 'Poids', value: product.attributes.weight });
  if (product.attributes?.characteristics) {
    specs.push({ label: 'Caractéristiques', value: product.attributes.characteristics });
  }
  specs.push({ label: 'Unité de vente', value: product.sale_unit });

  const handleOrderWhatsApp = () => {
    const added = addToCart(product, quantity, false);
    if (added) {
      navigate('/panier');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <nav className="flex items-center gap-2 text-xs sm:text-sm text-[#68736C] mb-7" aria-label="Fil d’Ariane">
        <Link to="/boutique" className="hover:text-[#143D2B] inline-flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" />
          Boutique
        </Link>
        {product.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/boutique?categorie=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-[#143D2B]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-[#141A16] truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Photo Gallery */}
        <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F7F8F6] border border-[#E2E6DF]">
            <SafeImage
              src={activeImage}
              alt={product.name}
              fallbackLabel={product.name}
              loading="eager"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                    idx === activeImageIdx ? 'border-[#143D2B]' : 'border-transparent hover:border-[#E2E6DF]'
                  }`}
                  aria-label={`Afficher la photo ${idx + 1}`}
                >
                  <SafeImage src={img.image_url} alt={`${product.name} — photo ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#68736C] mb-2">
              {product.category?.name && <span>{product.category.name}</span>}
              {product.category?.name && product.breed_or_species && <span aria-hidden="true">·</span>}
              {product.breed_or_species && <span>{product.breed_or_species}</span>}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight text-balance">
              {product.name}
            </h1>
          </div>

          <div className="pb-6 border-b border-[#E2E6DF]">
            <p className="text-2xl font-semibold text-[#143D2B] tabular-nums">
              {formatPriceXOF(product.price, product.price_on_request)}
              {!product.price_on_request && product.price !== null && (
                <span className="text-sm font-normal text-[#68736C]"> / {product.sale_unit}</span>
              )}
            </p>
            <p className={`text-sm font-medium mt-2 ${available ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
              {available
                ? product.track_stock && product.stock_quantity !== null
                  ? `Disponible — ${product.stock_quantity} ${product.sale_unit}(s) en stock`
                  : 'Disponible'
                : 'Actuellement épuisé'}
            </p>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-4">
            <div>
              <label htmlFor="pdp-qty" className="block text-xs font-medium text-[#4A554E] mb-2">
                Quantité ({product.sale_unit})
              </label>
              <div className="inline-flex items-center border border-[#E2E6DF] rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!available || quantity <= 1}
                  className="w-11 h-11 inline-flex items-center justify-center text-[#141A16] hover:bg-[#F7F8F6] disabled:opacity-40"
                  aria-label="Diminuer la quantité"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="pdp-qty"
                  type="number"
                  min={1}
                  max={maxStock}
                  value={quantity}
                  disabled={!available}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isNaN(val)) return;
                    const clamped = maxStock !== undefined ? Math.min(Math.max(1, val), maxStock) : Math.max(1, val);
                    setQuantity(clamped);
                  }}
                  className="w-16 text-center text-sm font-semibold tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => (maxStock !== undefined ? Math.min(maxStock, q + 1) : q + 1))
                  }
                  disabled={!available || (maxStock !== undefined && quantity >= maxStock)}
                  className="w-11 h-11 inline-flex items-center justify-center text-[#141A16] hover:bg-[#F7F8F6] disabled:opacity-40"
                  aria-label="Augmenter la quantité"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {!product.price_on_request && product.price !== null && quantity > 1 && (
                <p className="text-xs text-[#68736C] mt-2 tabular-nums">
                  Sous-total estimatif : {formatPriceXOF(product.price * quantity)}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={!available}
                onClick={() => addToCart(product, quantity, true)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg border border-[#143D2B] text-[#143D2B] text-sm font-semibold hover:bg-[#F7F8F6] disabled:border-[#E2E6DF] disabled:text-[#68736C] disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                Ajouter au panier
              </button>
              <button
                type="button"
                disabled={!available}
                onClick={handleOrderWhatsApp}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:bg-[#E2E6DF] disabled:text-[#68736C] disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Commander sur WhatsApp
              </button>
            </div>

            <p className="text-xs text-[#68736C] leading-relaxed">
              Paiement accepté : {settings.payment_methods.join(', ')}. Livraison à Niamey (frais confirmés
              sur WhatsApp) ou retrait sur place au quartier Koubia.
            </p>
          </div>

          {/* Description */}
          {product.description && (
            <div className="pt-6 border-t border-[#E2E6DF]">
              <h2 className="font-sans text-sm font-semibold text-[#141A16] mb-2">Description</h2>
              <p className="text-sm text-[#4A554E] leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Specifications */}
          <div className="pt-6 border-t border-[#E2E6DF]">
            <h2 className="font-sans text-sm font-semibold text-[#141A16] mb-3">Informations</h2>
            <dl className="divide-y divide-[#E2E6DF] text-sm">
              {specs.map((spec) => (
                <div key={spec.label} className="py-2.5 flex items-start justify-between gap-4">
                  <dt className="text-[#68736C] shrink-0">{spec.label}</dt>
                  <dd className="text-[#141A16] font-medium text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
