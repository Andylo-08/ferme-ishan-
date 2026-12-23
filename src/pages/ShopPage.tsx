import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle, Search, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { fetchPublicProducts } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/constants';
import type { Product } from '../types';

const PAGE_SIZE = 12;

export function ShopPage() {
  const { settings, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('categorie') || '';
  const activeSort = searchParams.get('tri') || 'newest';
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') || '');

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.slug === activeCategory || c.id === activeCategory),
    [categories, activeCategory]
  );

  useSeo({
    title: selectedCategoryObj
      ? `${selectedCategoryObj.name} — Notre boutique · ${settings.farm_name}`
      : `Notre boutique — ${settings.farm_name}`,
    description: `Consultez le catalogue de ${settings.farm_name} à Niamey : poules, poussins, chèvres, vaches et poissons vivants.`,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchPublicProducts({
      category: activeCategory || undefined,
      q: debouncedQuery || undefined,
      sort: activeSort,
    })
      .then((data) => {
        if (active) {
          setProducts(data);
          setVisibleCount(PAGE_SIZE);
        }
      })
      .catch((err: Error) => {
        if (active) setError(err.message || 'Impossible de charger le catalogue.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategory, debouncedQuery, activeSort]);

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('categorie', slug);
    else next.delete('categorie');
    setSearchParams(next);
  };

  const setSort = (sort: string) => {
    const next = new URLSearchParams(searchParams);
    if (sort && sort !== 'newest') next.set('tri', sort);
    else next.delete('tri');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSearchParams({});
  };

  const hasFilters = Boolean(activeCategory || debouncedQuery);
  const visibleProducts = products.slice(0, visibleCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-8 border-b border-[#E2E6DF]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A16] tracking-tight">
          Notre boutique
        </h1>
        <p className="text-sm sm:text-base text-[#4A554E] mt-2 max-w-2xl">
          {selectedCategoryObj?.description ||
            'Parcourez les produits publiés par FERME ISHAN selon les disponibilités du moment.'}
        </p>
      </div>

      {/* Search, category tabs, and sort toolbar */}
      <div className="py-6 space-y-5">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#68736C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Rechercher par nom, race ou espèce..."
              aria-label="Rechercher un produit"
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-[#E2E6DF] bg-white text-sm text-[#141A16] placeholder:text-[#68736C] focus:outline-none focus:border-[#143D2B]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#68736C] hover:text-[#141A16]"
                aria-label="Effacer la recherche"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="shop-sort" className="text-xs font-medium text-[#68736C] whitespace-nowrap">
              Trier par
            </label>
            <select
              id="shop-sort"
              value={activeSort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] bg-white text-sm text-[#141A16] focus:outline-none focus:border-[#143D2B]"
            >
              <option value="newest">Plus récents</option>
              <option value="availability">Disponibilité</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
        </div>

        {/* Category segmented buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrer par catégorie">
          <button
            type="button"
            role="tab"
            aria-selected={!activeCategory}
            onClick={() => setCategory('')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              !activeCategory
                ? 'bg-[#143D2B] text-white'
                : 'bg-[#F7F8F6] text-[#4A554E] hover:bg-[#EFF2EC] hover:text-[#141A16]'
            }`}
          >
            Toutes les catégories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-[#143D2B] text-white'
                  : 'bg-[#F7F8F6] text-[#4A554E] hover:bg-[#EFF2EC] hover:text-[#141A16]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {!loading && !error && (
          <div className="flex items-center justify-between text-xs text-[#68736C]">
            <p className="tabular-nums">
              {products.length} produit{products.length > 1 ? 's' : ''} affiché{products.length > 1 ? 's' : ''}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#143D2B] font-medium hover:underline"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {error ? (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl p-6 text-sm">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[#EFF2EC]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-28 bg-[#EFF2EC] rounded" />
                <div className="h-5 w-44 bg-[#EFF2EC] rounded" />
                <div className="h-4 w-24 bg-[#EFF2EC] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-xl px-6 py-14 text-center max-w-xl mx-auto mt-6">
          <h2 className="font-display text-xl font-semibold text-[#141A16] mb-2">
            {hasFilters ? 'Aucun produit ne correspond à votre recherche' : 'Aucun produit publié pour le moment'}
          </h2>
          <p className="text-sm text-[#4A554E] leading-relaxed mb-6">
            {hasFilters
              ? 'Essayez un autre mot-clé ou une autre catégorie, ou contactez directement la ferme.'
              : `Les fiches produits sont publiées directement depuis l’administration de ${settings.farm_name}. Contactez-nous sur WhatsApp pour connaître les disponibilités du jour.`}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 rounded-lg border border-[#E2E6DF] bg-white text-sm font-medium text-[#141A16] hover:bg-[#EFF2EC]"
              >
                Voir toute la boutique
              </button>
            )}
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp_primary,
                `Bonjour ${settings.farm_name}, je recherche des informations sur vos produits disponibles${
                  selectedCategoryObj ? ` (${selectedCategoryObj.name})` : ''
                }.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
            >
              <MessageCircle className="w-4 h-4" />
              Contacter sur WhatsApp
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {visibleCount < products.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="px-6 py-3 rounded-lg border border-[#E2E6DF] text-sm font-medium text-[#141A16] hover:bg-[#F7F8F6] transition-colors"
              >
                Afficher plus de produits ({products.length - visibleCount} restant
                {products.length - visibleCount > 1 ? 's' : ''})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
