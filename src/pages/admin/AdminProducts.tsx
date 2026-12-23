import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Edit3, Eye, EyeOff, Minus, Plus, Search, Trash2 } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useStore } from '../../context/StoreContext';
import { useSeo } from '../../hooks/useSeo';
import { deleteProduct, duplicateProduct, fetchAdminProducts, patchProduct } from '../../lib/api';
import { formatPriceXOF, getPrimaryImage, PRODUCT_STATUS_LABELS } from '../../lib/constants';
import type { Product, ProductStatus } from '../../types';

export function AdminProducts() {
  useSeo({ title: 'Produits — ISHAN Admin' });
  const { categories, notify } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminProducts();
      setProducts(data);
    } catch (err: any) {
      notify(err.message || 'Impossible de charger les produits.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter && p.category_id !== catFilter) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.breed_or_species ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, catFilter, statusFilter]);

  const replaceInList = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleStockDelta = async (product: Product, delta: number) => {
    const current = product.stock_quantity ?? 0;
    const next = Math.max(0, current + delta);
    setBusyId(product.id);
    try {
      const updated = await patchProduct(product.id, { stock_quantity: next, track_stock: true });
      replaceInList(updated);
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePrice = async (product: Product) => {
    const cleaned = priceDraft.replace(/\s+/g, '').replace(',', '.');
    const numeric = Number(cleaned);
    if (cleaned === '' || Number.isNaN(numeric) || numeric < 0) {
      notify('Saisissez un prix valide en FCFA.', 'error');
      return;
    }
    setBusyId(product.id);
    try {
      const updated = await patchProduct(product.id, { price: Math.round(numeric), price_on_request: false });
      replaceInList(updated);
      setEditingPriceId(null);
      notify('Prix mis à jour immédiatement sur la boutique.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (product: Product, status: ProductStatus) => {
    setBusyId(product.id);
    try {
      const updated = await patchProduct(product.id, { status });
      replaceInList(updated);
      notify(`Statut modifié : ${PRODUCT_STATUS_LABELS[status]}.`, 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (product: Product) => {
    setBusyId(product.id);
    try {
      const created = await duplicateProduct(product.id);
      setProducts((prev) => [created, ...prev]);
      notify('Produit dupliqué en brouillon.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      notify('Produit supprimé.', 'neutral');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">Produits</h1>
          <p className="text-sm text-[#4A554E] mt-1 tabular-nums">
            {products.length} fiche{products.length > 1 ? 's' : ''} au total · Cliquez sur un prix ou
            utilisez + / − pour ajuster le stock rapidement.
          </p>
        </div>
        <Link
          to="/admin/produits/nouveau"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Ajouter un produit
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-[#68736C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un produit ou une race..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label="Filtrer par catégorie"
          className="md:col-span-3 px-3 py-2 rounded-lg border border-[#E2E6DF] text-sm bg-white focus:outline-none focus:border-[#143D2B]"
        >
          <option value="">Toutes catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrer par statut"
          className="md:col-span-3 px-3 py-2 rounded-lg border border-[#E2E6DF] text-sm bg-white focus:outline-none focus:border-[#143D2B]"
        >
          <option value="">Tous les statuts</option>
          <option value="published">Publié</option>
          <option value="draft">Brouillon</option>
          <option value="out_of_stock">Épuisé</option>
        </select>
      </div>

      {/* Product List */}
      {loading ? (
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-8 text-center text-sm text-[#68736C]">
          Chargement des produits...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#141A16] mb-1">
            {products.length === 0 ? 'Aucun produit enregistré' : 'Aucun résultat'}
          </p>
          <p className="text-sm text-[#68736C] mb-5">
            {products.length === 0
              ? 'Ajoutez votre premier produit pour le publier sur la boutique FERME ISHAN.'
              : 'Modifiez vos filtres pour afficher d’autres produits.'}
          </p>
          {products.length === 0 && (
            <Link
              to="/admin/produits/nouveau"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
            >
              <Plus className="w-4 h-4" />
              Ajouter mon premier produit
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => {
            const isBusy = busyId === product.id;
            const statusColor =
              product.status === 'published'
                ? 'text-[#15803D]'
                : product.status === 'out_of_stock'
                ? 'text-[#B91C1C]'
                : 'text-[#B45309]';

            return (
              <div
                key={product.id}
                className="bg-white border border-[#E2E6DF] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4"
              >
                {/* Thumbnail + Identity */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <Link
                    to={`/admin/produits/${product.id}`}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-[#F7F8F6] border border-[#E2E6DF] shrink-0"
                  >
                    <SafeImage src={getPrimaryImage(product)} alt={product.name} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-x-2 text-xs text-[#68736C]">
                      <span>{product.category?.name || 'Sans catégorie'}</span>
                      {product.breed_or_species && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{product.breed_or_species}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${statusColor}`}>
                        {PRODUCT_STATUS_LABELS[product.status]}
                      </span>
                    </div>
                    <Link
                      to={`/admin/produits/${product.id}`}
                      className="block text-base font-semibold text-[#141A16] hover:text-[#143D2B] truncate mt-0.5"
                    >
                      {product.name}
                    </Link>

                    {/* Quick Price Edit */}
                    <div className="mt-1.5">
                      {editingPriceId === product.id ? (
                        <div className="flex items-center gap-2 max-w-xs">
                          <input
                            type="number"
                            min={0}
                            step={50}
                            autoFocus
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSavePrice(product);
                              if (e.key === 'Escape') setEditingPriceId(null);
                            }}
                            className="w-28 px-2.5 py-1 rounded border border-[#143D2B] text-sm tabular-nums"
                            placeholder="FCFA"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSavePrice(product)}
                            className="px-2.5 py-1 rounded bg-[#143D2B] text-white text-xs font-medium"
                          >
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            className="text-xs text-[#68736C]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPriceId(product.id);
                            setPriceDraft(product.price !== null ? String(product.price) : '');
                          }}
                          className="text-sm font-semibold text-[#143D2B] hover:underline tabular-nums text-left"
                          title="Cliquer pour modifier le prix"
                        >
                          {formatPriceXOF(product.price, product.price_on_request)}
                          {!product.price_on_request && product.price !== null && (
                            <span className="text-xs font-normal text-[#68736C]"> / {product.sale_unit}</span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Stock Stepper + Controls */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E2E6DF]">
                  {/* Stock */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#68736C]">Stock</span>
                    {product.track_stock ? (
                      <div className="inline-flex items-center border border-[#E2E6DF] rounded-lg">
                        <button
                          type="button"
                          disabled={isBusy || (product.stock_quantity ?? 0) <= 0}
                          onClick={() => handleStockDelta(product, -1)}
                          className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F7F8F6] disabled:opacity-40"
                          aria-label="Retirer 1 au stock"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center text-sm font-semibold tabular-nums">
                          {product.stock_quantity ?? 0}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStockDelta(product, 1)}
                          className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F7F8F6] disabled:opacity-40"
                          aria-label="Ajouter 1 au stock"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-[#4A554E] px-2">Non limité</span>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1.5">
                    {product.status === 'published' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(product, 'draft')}
                        className="p-2 rounded-lg border border-[#E2E6DF] text-[#4A554E] hover:bg-[#F7F8F6]"
                        title="Dépublier (masquer)"
                        aria-label="Dépublier"
                      >
                        <EyeOff className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(product, 'published')}
                        className="p-2 rounded-lg border border-[#E2E6DF] text-[#15803D] hover:bg-[#F0FDF4]"
                        title="Publier sur la boutique"
                        aria-label="Publier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}

                    <select
                      value={product.status}
                      disabled={isBusy}
                      onChange={(e) => handleStatusChange(product, e.target.value as ProductStatus)}
                      aria-label="Changer le statut"
                      className="px-2 py-1.5 rounded-lg border border-[#E2E6DF] text-xs bg-white focus:outline-none focus:border-[#143D2B]"
                    >
                      <option value="published">Publié</option>
                      <option value="draft">Brouillon</option>
                      <option value="out_of_stock">Épuisé</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDuplicate(product)}
                      className="p-2 rounded-lg border border-[#E2E6DF] text-[#4A554E] hover:bg-[#F7F8F6]"
                      title="Dupliquer"
                      aria-label="Dupliquer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <Link
                      to={`/admin/produits/${product.id}`}
                      className="p-2 rounded-lg border border-[#E2E6DF] text-[#143D2B] hover:bg-[#F7F8F6]"
                      title="Modifier"
                      aria-label="Modifier"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>

                    {confirmDeleteId === product.id ? (
                      <div className="flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(product.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-medium"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-[#68736C]"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(product.id)}
                        className="p-2 rounded-lg border border-[#E2E6DF] text-[#B91C1C] hover:bg-[#FEF2F2]"
                        title="Supprimer"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
