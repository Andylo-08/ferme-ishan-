import { useEffect, useMemo, useState } from 'react';
import { Info, MessageCircle, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useSeo } from '../../hooks/useSeo';
import { deleteOrder, fetchAdminOrders, updateOrderStatus } from '../../lib/api';
import {
  buildWhatsAppUrl,
  formatDateFr,
  formatPriceXOF,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
} from '../../lib/constants';
import type { Order, OrderStatus } from '../../types';

export function AdminOrders() {
  useSeo({ title: 'Commandes — ISHAN Admin' });
  const { settings, notify } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminOrders()
      .then(setOrders)
      .catch((err: Error) => notify(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [notify]);

  const filtered = useMemo(
    () => (filter ? orders.filter((o) => o.status === filter) : orders),
    [orders, filter]
  );

  const handleStatusChange = async (id: string, status: OrderStatus) => {
    try {
      const updated = await updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify(`Statut mis à jour : ${ORDER_STATUS_LABELS[status]}.`, 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setConfirmDeleteId(null);
      notify('Demande supprimée.', 'neutral');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">
            Demandes de commande
          </h1>
          <p className="text-sm text-[#4A554E] mt-1 tabular-nums">
            {orders.length} demande{orders.length > 1 ? 's' : ''} enregistrée
            {orders.length > 1 ? 's' : ''}
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filtrer par statut"
          className="px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] bg-white text-sm focus:outline-none focus:border-[#143D2B]"
        >
          <option value="">Tous les statuts</option>
          {ORDER_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 flex items-start gap-3 text-xs text-[#4A554E]">
        <Info className="w-4 h-4 text-[#B08D44] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Le site ne peut pas détecter automatiquement si le client a effectivement envoyé son message
          WhatsApp ou effectué un règlement. Vérifiez toujours vos échanges WhatsApp et mettez à jour
          les statuts manuellement.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-8 text-center text-sm text-[#68736C]">
          Chargement des demandes...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-10 text-center text-sm text-[#68736C]">
          Aucune demande de commande à afficher.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ord) => {
            const replyText = `Bonjour ${ord.customer_name}, ici ${settings.farm_name} au sujet de votre demande ${ord.order_code}.`;
            return (
              <article key={ord.id} className="bg-white border border-[#E2E6DF] rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center flex-wrap gap-x-2 text-xs text-[#68736C]">
                      <span className="font-mono font-semibold text-[#141A16]">{ord.order_code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateFr(ord.created_at)}</span>
                      {ord.whatsapp_destination && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Vers {ord.whatsapp_destination}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-sans text-base font-semibold text-[#141A16] mt-1">
                      {ord.customer_name}
                    </h2>
                    <p className="text-sm text-[#4A554E] tabular-nums">{ord.phone}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={ord.status}
                      onChange={(e) => handleStatusChange(ord.id, e.target.value as OrderStatus)}
                      aria-label={`Statut de la demande ${ord.order_code}`}
                      className="px-3 py-2 rounded-lg border border-[#E2E6DF] text-xs font-medium bg-[#F7F8F6] focus:outline-none focus:border-[#143D2B]"
                    >
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    <a
                      href={buildWhatsAppUrl(ord.phone, replyText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-[#143D2B] text-white hover:bg-[#103122]"
                      title="Répondre sur WhatsApp"
                      aria-label="Répondre sur WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>

                    {confirmDeleteId === ord.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(ord.id)}
                          className="px-2 py-1.5 rounded bg-[#B91C1C] text-white text-xs"
                        >
                          Oui
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1.5 text-xs text-[#68736C]"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ord.id)}
                        className="p-2 rounded-lg border border-[#E2E6DF] text-[#B91C1C] hover:bg-[#FEF2F2]"
                        title="Supprimer"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
                  {ord.products_snapshot.map((item, idx) => (
                    <div key={`${item.product_id}-${idx}`} className="flex items-baseline justify-between gap-3">
                      <span className="text-[#141A16]">
                        {item.name}
                        {item.breed_or_species ? ` (${item.breed_or_species})` : ''} ×{' '}
                        <strong className="tabular-nums">{item.quantity}</strong> {item.sale_unit}
                      </span>
                      <span className="text-[#4A554E] tabular-nums shrink-0">
                        {item.subtotal !== null ? formatPriceXOF(item.subtotal) : 'Sur demande'}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-[#E2E6DF] flex items-baseline justify-between font-semibold text-[#143D2B]">
                    <span>Total estimatif</span>
                    <span className="tabular-nums">
                      {ord.estimated_total !== null
                        ? formatPriceXOF(ord.estimated_total)
                        : 'À confirmer'}
                    </span>
                  </div>
                </div>

                {/* Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#4A554E]">
                  <div>
                    <span className="text-[#68736C] block">Réception</span>
                    <span className="font-medium text-[#141A16]">
                      {ord.delivery_method === 'livraison' ? 'Livraison à domicile' : 'Retrait sur place'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#68736C] block">Adresse</span>
                    <span className="text-[#141A16]">
                      {[ord.neighborhood, ord.address].filter(Boolean).join(' — ') || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#68736C] block">Paiement préféré</span>
                    <span className="font-medium text-[#141A16]">{ord.preferred_payment}</span>
                  </div>
                </div>

                {ord.notes && (
                  <p className="text-xs text-[#4A554E] pt-2 border-t border-[#E2E6DF]">
                    <span className="font-medium text-[#141A16]">Note :</span> {ord.notes}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
