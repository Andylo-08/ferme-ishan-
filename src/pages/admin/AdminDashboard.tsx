import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';
import { fetchAdminOrders, fetchAdminStats } from '../../lib/api';
import { formatDateFr, formatPriceXOF, ORDER_STATUS_LABELS } from '../../lib/constants';
import type { AdminStats, Order } from '../../types';

export function AdminDashboard() {
  useSeo({ title: 'Tableau de bord — ISHAN Admin' });

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminStats(), fetchAdminOrders()])
      .then(([s, orders]) => {
        if (active) {
          setStats(s);
          setRecentOrders(orders.slice(0, 5));
        }
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kpis = stats
    ? [
        { label: 'Total produits', value: stats.total_products, sub: `${stats.draft_products} brouillon(s)` },
        { label: 'Produits disponibles', value: stats.available_products, sub: 'Visibles et en stock' },
        { label: 'Produits épuisés', value: stats.out_of_stock_products, sub: 'À réapprovisionner' },
        { label: 'Catégories', value: stats.total_categories, sub: 'Actives en boutique' },
        {
          label: 'Demandes enregistrées',
          value: stats.total_orders,
          sub: `${stats.new_orders} nouvelle(s)`,
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">
            Tableau de bord
          </h1>
          <p className="text-sm text-[#4A554E] mt-1">
            Vue d’ensemble basée sur les données enregistrées de votre boutique.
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

      {error && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* Real KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {loading
          ? [1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="bg-white border border-[#E2E6DF] rounded-xl p-5 animate-pulse">
                <div className="h-3 w-24 bg-[#EFF2EC] rounded mb-3" />
                <div className="h-8 w-12 bg-[#EFF2EC] rounded" />
              </div>
            ))
          : kpis.map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E2E6DF] rounded-xl p-5">
                <p className="text-xs font-medium text-[#68736C]">{kpi.label}</p>
                <p className="font-display text-3xl font-semibold text-[#141A16] tabular-nums mt-2">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[#68736C] mt-1 tabular-nums">{kpi.sub}</p>
              </div>
            ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/produits/nouveau"
          className="bg-white border border-[#E2E6DF] rounded-xl p-5 hover:border-[#143D2B] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#141A16]">Publier un animal ou un lot</p>
            <p className="text-xs text-[#68736C] mt-0.5">Photos, prix, stock et caractéristiques</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#143D2B] shrink-0" />
        </Link>
        <Link
          to="/admin/produits"
          className="bg-white border border-[#E2E6DF] rounded-xl p-5 hover:border-[#143D2B] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#141A16]">Modifier prix et stocks</p>
            <p className="text-xs text-[#68736C] mt-0.5">Mise à jour rapide depuis la liste</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#143D2B] shrink-0" />
        </Link>
        <Link
          to="/admin/parametres"
          className="bg-white border border-[#E2E6DF] rounded-xl p-5 hover:border-[#143D2B] transition-colors flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#141A16]">Paramètres & logo</p>
            <p className="text-xs text-[#68736C] mt-0.5">Logo officiel, WhatsApp, adresse</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#143D2B] shrink-0" />
        </Link>
      </div>

      {/* Recent order requests */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6DF] flex items-center justify-between">
          <h2 className="font-sans text-sm font-semibold text-[#141A16]">
            Dernières demandes de commande
          </h2>
          <Link to="/admin/commandes" className="text-xs font-medium text-[#143D2B] hover:underline">
            Tout voir
          </Link>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[#68736C]">Chargement...</div>
        ) : recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#68736C]">
            Aucune demande de commande enregistrée pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F7F8F6] text-xs text-[#68736C] border-b border-[#E2E6DF]">
                <tr>
                  <th className="px-5 py-3 font-medium">Référence</th>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Réception</th>
                  <th className="px-5 py-3 font-medium text-right">Total estimatif</th>
                  <th className="px-5 py-3 font-medium">Statut</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DF]">
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F7F8F6]">
                    <td className="px-5 py-3 font-mono text-xs font-medium">{ord.order_code}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#141A16]">{ord.customer_name}</p>
                      <p className="text-xs text-[#68736C] tabular-nums">{ord.phone}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#4A554E]">
                      {ord.delivery_method === 'livraison' ? 'Livraison' : 'Retrait ferme'}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums font-medium">
                      {ord.estimated_total !== null ? formatPriceXOF(ord.estimated_total) : 'Sur demande'}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#4A554E]">
                      {ORDER_STATUS_LABELS[ord.status]}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#68736C] whitespace-nowrap">
                      {formatDateFr(ord.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
