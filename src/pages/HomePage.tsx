import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { FarmLocationMap } from '../components/FarmLocationMap';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { fetchPublicProducts } from '../lib/api';
import {
  buildWhatsAppUrl,
  CATEGORY_FALLBACK_IMAGES,
  extractPlusCode,
  HERO_IMAGE_URL,
  normalizePhoneForTel,
} from '../lib/constants';
import type { Product } from '../types';

export function HomePage() {
  const { settings, categories } = useStore();
  const plusCode = extractPlusCode(settings.location);
  const location = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useSeo({
    title: `${settings.farm_name} — Boutique d'élevage et poissons vivants à Niamey`,
    description:
      'Découvrez la sélection de poules, poussins, chèvres, bovins et poissons vivants de FERME ISHAN à Niamey, quartier Koubia. Commande simple via WhatsApp.',
  });

  useEffect(() => {
    let active = true;
    fetchPublicProducts({ sort: 'availability' })
      .then((data) => {
        if (active) setProducts(data.slice(0, 6));
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.hash === '#categories') {
      document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const waInquiry = buildWhatsAppUrl(
    settings.whatsapp_primary,
    `Bonjour ${settings.farm_name}, je souhaite connaître vos produits disponibles et leurs tarifs.`
  );

  const advantages = [
    {
      num: '01.',
      title: 'Petite et grande quantité',
      text: 'Achat possible à l’unité ou en plusieurs unités, pour les particuliers, éleveurs, commerçants et professionnels.',
    },
    {
      num: '02.',
      title: 'Commande simple sur WhatsApp',
      text: 'Composez votre panier en ligne puis transmettez directement votre demande préparée à l’équipe de la ferme.',
    },
    {
      num: '03.',
      title: 'Livraison à domicile à Niamey',
      text: 'Organisation de la livraison selon les modalités et frais confirmés avec la ferme avant validation.',
    },
    {
      num: '04.',
      title: 'Retrait directement à la ferme',
      text: 'Récupérez votre commande sur place, à proximité de la Pharmacie SONUCI, quartier Koubia à Niamey.',
    },
    {
      num: '05.',
      title: 'Plusieurs moyens de paiement',
      text: `Règlement possible par ${settings.payment_methods.join(', ')}, selon les modalités convenues avec la ferme.`,
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#143D2B] overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={HERO_IMAGE_URL}
            alt="Exploitation agricole et élevage en région sahélienne"
            className="w-full h-full object-cover object-center"
            loading="eager"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0E2B1E]/92 via-[#0E2B1E]/72 to-[#0E2B1E]/30"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl">
            <p className="text-sm text-[#E2CFA0] font-medium mb-4 tracking-wide">
              Niamey, Niger · Quartier Koubia
            </p>
            <h1 className="font-display text-white font-semibold tracking-tight text-balance leading-[1.08] text-[clamp(2.25rem,4.5vw,3.75rem)] mb-6">
              Bienvenue chez {settings.farm_name}
            </h1>
            <p className="text-base sm:text-lg text-[#E6ECE8] leading-relaxed max-w-xl mb-9">
              Découvrez notre sélection de volailles, poussins, chèvres, bovins et poissons vivants.
              Des produits proposés à la vente selon vos besoins et les disponibilités de notre ferme.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/boutique"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#143D2B] text-sm font-semibold hover:bg-[#F1F3EF] transition-colors whitespace-nowrap"
              >
                Découvrir nos produits
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={products.length > 0 ? '/boutique' : '/contact'}
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border border-white/50 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Commander maintenant
              </Link>
            </div>
          </div>
        </div>

        <p className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-3 text-right text-[11px] text-white/70">
          Photographie d’illustration
        </p>
      </section>

      {/* Main Categories (5 visual categories) */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight text-balance">
              Nos catégories
            </h2>
            <p className="text-sm sm:text-base text-[#4A554E] mt-2 max-w-2xl">
              Cinq filières d’élevage proposées aux particuliers, éleveurs, commerçants et professionnels.
            </p>
          </div>
          <Link
            to="/boutique"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B] hover:text-[#1F5C40] whitespace-nowrap shrink-0"
          >
            Tout consulter
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5">
          {categories.map((cat, idx) => {
            const imgSrc = cat.image || CATEGORY_FALLBACK_IMAGES[cat.slug] || null;
            const spanClass =
              categories.length === 5
                ? idx < 3
                  ? 'lg:col-span-2'
                  : 'lg:col-span-3'
                : 'lg:col-span-2';
            const aspectClass =
              categories.length === 5 && idx >= 3 ? 'aspect-[4/3] lg:aspect-[16/9]' : 'aspect-[4/3]';

            return (
              <Link
                key={cat.id}
                to={`/boutique?categorie=${encodeURIComponent(cat.slug)}`}
                className={`group relative rounded-xl overflow-hidden bg-[#143D2B] block ${spanClass} ${aspectClass}`}
              >
                <SafeImage
                  src={imgSrc}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0D261B]/88 via-[#0D261B]/25 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-white leading-snug">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="text-xs sm:text-sm text-[#DCE4DE] mt-1 line-clamp-2 max-w-md">
                          {cat.description}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#E2CFA0] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
                {cat.is_illustrative && (
                  <span className="absolute top-3 right-3 text-[10px] text-white/80 bg-black/35 px-2 py-0.5 rounded">
                    Illustration
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Available Products */}
      <section className="bg-[#F7F8F6] border-y border-[#E2E6DF] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight text-balance">
                Produits disponibles
              </h2>
              <p className="text-sm sm:text-base text-[#4A554E] mt-2">
                Catalogue mis à jour directement par {settings.farm_name}.
              </p>
            </div>
            {products.length > 0 && (
              <Link
                to="/boutique"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B] hover:text-[#1F5C40] whitespace-nowrap shrink-0"
              >
                Voir toute la boutique
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-[#EFF2EC]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-28 bg-[#EFF2EC] rounded" />
                    <div className="h-5 w-48 bg-[#EFF2EC] rounded" />
                    <div className="h-4 w-24 bg-[#EFF2EC] rounded" />
                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <div className="h-9 bg-[#EFF2EC] rounded-lg" />
                      <div className="h-9 bg-[#EFF2EC] rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#E2E6DF] rounded-xl px-6 py-12 sm:px-12 sm:py-16 text-center max-w-2xl mx-auto">
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#141A16] mb-3">
                Aucun produit publié pour le moment
              </h3>
              <p className="text-sm sm:text-base text-[#4A554E] leading-relaxed mb-7">
                Le catalogue en ligne est en cours de mise à jour par notre équipe. Pour connaître les
                animaux et poissons vivants actuellement disponibles ainsi que leurs tarifs, contactez
                directement {settings.farm_name}.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={waInquiry}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Écrire sur WhatsApp
                </a>
                <a
                  href={`tel:${normalizePhoneForTel(settings.phone_primary)}`}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 rounded-lg border border-[#E2E6DF] text-[#141A16] text-sm font-medium hover:bg-[#F7F8F6] transition-colors whitespace-nowrap tabular-nums"
                >
                  <Phone className="w-4 h-4" />
                  {settings.phone_primary}
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Commercial Advantages, Delivery & Payment */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Advantages */}
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight mb-8 text-balance">
              Commander chez {settings.farm_name}
            </h2>
            <ol className="divide-y divide-[#E2E6DF] border-t border-b border-[#E2E6DF]">
              {advantages.map((item) => (
                <li key={item.num} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                  <span className="sm:col-span-1 text-sm font-semibold text-[#B08D44] tabular-nums">
                    {item.num}
                  </span>
                  <div className="sm:col-span-11">
                    <h3 className="font-sans text-base font-semibold text-[#141A16] mb-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4A554E] leading-relaxed">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Delivery & Payment */}
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-xl p-6 sm:p-7">
              <h3 className="font-display text-xl font-semibold text-[#141A16] mb-4">
                Livraison et retrait
              </h3>
              <div className="space-y-4 text-sm text-[#4A554E] leading-relaxed">
                <div>
                  <p className="font-semibold text-[#141A16] mb-1">1. Livraison à domicile à Niamey</p>
                  <p>
                    Organisée selon les modalités et les frais confirmés directement avec la ferme sur
                    WhatsApp.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#E2E6DF]">
                  <p className="font-semibold text-[#141A16] mb-1">2. Retrait sur place</p>
                  <p>
                    Retrait directement à la ferme, {settings.location}.
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(plusCode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 text-xs font-medium text-[#143D2B] hover:underline"
                  >
                    Ouvrir {plusCode} sur Google Maps
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 sm:p-7">
              <h3 className="font-display text-xl font-semibold text-[#141A16] mb-3">
                Moyens de paiement acceptés
              </h3>
              <p className="text-sm text-[#4A554E] mb-5">
                Section informative : aucun paiement automatique ni donnée bancaire n’est collecté sur
                le site.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {settings.payment_methods.map((method) => (
                  <div
                    key={method}
                    className="py-3.5 px-3 rounded-lg bg-[#F7F8F6] border border-[#E2E6DF] text-center text-sm font-semibold text-[#143D2B]"
                  >
                    {method}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Location Map */}
        <div className="mt-14 pt-12 border-t border-[#E2E6DF]">
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16] tracking-tight">
              Notre localisation
            </h2>
            <p className="text-sm sm:text-base text-[#4A554E] mt-1.5">
              {settings.location}
            </p>
          </div>
          <FarmLocationMap
            farmName={settings.farm_name}
            location={settings.location}
            heightClass="h-[320px] sm:h-[380px]"
          />
        </div>
      </section>
    </div>
  );
}
