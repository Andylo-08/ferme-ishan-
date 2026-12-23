import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Info, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { useSeo } from '../hooks/useSeo';
import { createOrderRequest } from '../lib/api';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatPriceXOF,
  getPrimaryImage,
  OFFICIAL_PICKUP_TEXT,
} from '../lib/constants';
import type { DeliveryMethod, OrderItemSnapshot } from '../types';

export function CartCheckoutPage() {
  const {
    settings,
    cart,
    cartSubtotal,
    hasPriceOnRequestItems,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    notify,
  } = useStore();

  useSeo({
    title: `Panier et commande — ${settings.farm_name}`,
    description: `Finalisez votre commande ${settings.farm_name} et envoyez votre demande sur WhatsApp.`,
  });

  const waNumbers = useMemo(
    () => [settings.whatsapp_primary, settings.whatsapp_secondary].filter(Boolean) as string[],
    [settings.whatsapp_primary, settings.whatsapp_secondary]
  );

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('retrait');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [preferredPayment, setPreferredPayment] = useState(settings.payment_methods[0] || 'Espèces');
  const [whatsappDest, setWhatsappDest] = useState(waNumbers[0] || settings.whatsapp_primary);
  const [notes, setNotes] = useState('');
  const [saveToFarm, setSaveToFarm] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [preparedOrder, setPreparedOrder] = useState<{
    orderCode?: string;
    message: string;
    whatsappUrl: string;
    destination: string;
    saved: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const snapshot: OrderItemSnapshot[] = useMemo(
    () =>
      cart.map(({ product, quantity }) => ({
        product_id: product.id,
        name: product.name,
        category_name: product.category?.name ?? null,
        breed_or_species: product.breed_or_species ?? null,
        quantity,
        sale_unit: product.sale_unit,
        unit_price: product.price_on_request ? null : product.price,
        price_on_request: product.price_on_request || product.price === null,
        subtotal:
          !product.price_on_request && product.price !== null ? product.price * quantity : null,
      })),
    [cart]
  );

  const estimatedTotal = hasPriceOnRequestItems ? (cartSubtotal > 0 ? cartSubtotal : null) : cartSubtotal;

  const handlePrepareOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('Votre panier est vide.');
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('Veuillez renseigner votre nom et prénom.');
      return;
    }
    if (phone.trim().length < 6) {
      setFormError('Veuillez renseigner un numéro de téléphone valide.');
      return;
    }
    if (deliveryMethod === 'livraison' && neighborhood.trim().length < 2) {
      setFormError('Veuillez indiquer votre quartier pour la livraison.');
      return;
    }

    const destination = whatsappDest || settings.whatsapp_primary;
    let orderCode: string | undefined;
    let saved = false;

    if (saveToFarm) {
      setSubmitting(true);
      try {
        const created = await createOrderRequest({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          delivery_method: deliveryMethod,
          neighborhood: deliveryMethod === 'livraison' ? neighborhood.trim() : undefined,
          address: deliveryMethod === 'livraison' ? address.trim() || undefined : OFFICIAL_PICKUP_TEXT,
          preferred_payment: preferredPayment,
          whatsapp_destination: destination,
          notes: notes.trim() || undefined,
          products_snapshot: snapshot,
          estimated_total: hasPriceOnRequestItems ? null : cartSubtotal,
        });
        orderCode = created.order_code;
        saved = true;
      } catch (err: any) {
        setFormError(err.message || 'Impossible d’enregistrer votre demande. Vous pouvez réessayer.');
        setSubmitting(false);
        return;
      } finally {
        setSubmitting(false);
      }
    }

    const message = buildWhatsAppOrderMessage({
      farmName: settings.farm_name,
      customerName: customerName.trim(),
      phone: phone.trim(),
      items: snapshot,
      deliveryMethod,
      neighborhood: deliveryMethod === 'livraison' ? neighborhood.trim() : undefined,
      address: deliveryMethod === 'livraison' ? address.trim() : OFFICIAL_PICKUP_TEXT,
      preferredPayment,
      estimatedTotal,
      notes: notes.trim() || undefined,
      orderCode,
    });

    setPreparedOrder({
      orderCode,
      message,
      whatsappUrl: buildWhatsAppUrl(destination, message),
      destination,
      saved,
    });
    notify('Votre message WhatsApp est prêt à être envoyé.', 'success');
  };

  const handleCopyMessage = async () => {
    if (!preparedOrder) return;
    try {
      await navigator.clipboard.writeText(preparedOrder.message);
      setCopied(true);
      notify('Message copié dans le presse-papiers.', 'success');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('Copie impossible sur ce navigateur.', 'error');
    }
  };

  if (preparedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#B08D44] mb-1.5">
              {preparedOrder.orderCode
                ? `Demande préparée · Référence ${preparedOrder.orderCode}`
                : 'Demande préparée'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A16]">
              Finalisez l’envoi sur WhatsApp
            </h1>
          </div>

          <div className="bg-[#FEFCE8] border border-[#FDE68A] rounded-lg p-4 flex items-start gap-3 text-sm text-[#854D0E]">
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Important :</strong> ouvrir WhatsApp ne signifie pas que votre commande est déjà
              envoyée ni acceptée. Vous devez encore <strong>appuyer sur « Envoyer »</strong> dans
              WhatsApp puis attendre la confirmation manuelle de {settings.farm_name}.
            </p>
          </div>

          {preparedOrder.saved && (
            <p className="text-xs text-[#4A554E]">
              Une copie de votre demande a été transmise à la ferme pour faciliter le suivi (statut
              initial : <em>Nouvelle demande</em>).
            </p>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-[#4A554E]">
                Aperçu du message ({preparedOrder.destination})
              </p>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#143D2B] hover:underline"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copié' : 'Copier le message'}
              </button>
            </div>
            <pre className="bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg p-4 text-xs sm:text-sm text-[#141A16] whitespace-pre-wrap font-sans leading-relaxed overflow-x-auto">
              {preparedOrder.message}
            </pre>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <a
              href={preparedOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Ouvrir WhatsApp ({preparedOrder.destination})
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => {
                clearCart();
                setPreparedOrder(null);
              }}
              className="px-5 py-3.5 rounded-lg border border-[#E2E6DF] text-sm font-medium text-[#141A16] hover:bg-[#F7F8F6]"
            >
              Vider le panier
            </button>
          </div>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setPreparedOrder(null)}
              className="text-xs text-[#68736C] hover:text-[#141A16] underline"
            >
              Modifier ma demande
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-8 border-b border-[#E2E6DF]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A16] tracking-tight">
          Panier et commande
        </h1>
        <p className="text-sm sm:text-base text-[#4A554E] mt-2">
          Vérifiez vos articles puis complétez vos coordonnées pour préparer votre message WhatsApp.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <ShoppingBag className="w-10 h-10 text-[#68736C] mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-display text-xl font-semibold text-[#141A16] mb-2">
            Votre panier est vide
          </h2>
          <p className="text-sm text-[#4A554E] mb-6">
            Ajoutez des produits depuis la boutique pour préparer votre demande de commande.
          </p>
          <Link
            to="/boutique"
            className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8 items-start">
          {/* Cart Items */}
          <section className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E6DF] flex items-center justify-between">
                <h2 className="font-sans text-sm font-semibold text-[#141A16]">
                  Produits sélectionnés ({cart.length})
                </h2>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-[#68736C] hover:text-[#B91C1C]"
                >
                  Vider
                </button>
              </div>
              <ul className="divide-y divide-[#E2E6DF]">
                {cart.map(({ product, quantity }) => {
                  const maxStock =
                    product.track_stock && product.stock_quantity !== null
                      ? product.stock_quantity
                      : undefined;
                  const subtotal =
                    !product.price_on_request && product.price !== null
                      ? product.price * quantity
                      : null;

                  return (
                    <li key={product.id} className="p-4 flex gap-4">
                      <Link
                        to={`/produit/${encodeURIComponent(product.slug)}`}
                        className="w-18 h-18 rounded-lg overflow-hidden bg-[#F7F8F6] border border-[#E2E6DF] shrink-0"
                      >
                        <SafeImage src={getPrimaryImage(product)} alt={product.name} />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/produit/${encodeURIComponent(product.slug)}`}
                            className="text-sm font-semibold text-[#141A16] hover:text-[#143D2B] truncate"
                          >
                            {product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromCart(product.id)}
                            className="text-[#68736C] hover:text-[#B91C1C] p-1"
                            aria-label={`Supprimer ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#68736C] tabular-nums">
                          {formatPriceXOF(product.price, product.price_on_request)}
                          {!product.price_on_request && product.price !== null && ` / ${product.sale_unit}`}
                        </p>
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#E2E6DF] rounded-lg">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(product.id, quantity - 1)}
                              className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F7F8F6]"
                              aria-label="Diminuer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-medium tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(product.id, quantity + 1)}
                              disabled={maxStock !== undefined && quantity >= maxStock}
                              className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#F7F8F6] disabled:opacity-40"
                              aria-label="Augmenter"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-[#143D2B] tabular-nums">
                            {subtotal !== null ? formatPriceXOF(subtotal) : 'Sur demande'}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="px-5 py-4 bg-[#F7F8F6] border-t border-[#E2E6DF] space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[#4A554E]">Total estimatif</span>
                  <span className="text-lg font-semibold text-[#141A16] tabular-nums">
                    {!hasPriceOnRequestItems
                      ? formatPriceXOF(cartSubtotal)
                      : cartSubtotal > 0
                      ? `${formatPriceXOF(cartSubtotal)} + sur demande`
                      : 'Prix sur demande'}
                  </span>
                </div>
                <p className="text-xs text-[#68736C]">
                  Hors frais de livraison éventuels. Les prix et quantités finales sont confirmés par la
                  ferme.
                </p>
              </div>
            </div>
          </section>

          {/* Checkout Form */}
          <form
            onSubmit={handlePrepareOrder}
            className="lg:col-span-7 bg-white border border-[#E2E6DF] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-display text-2xl font-semibold text-[#141A16]">
              Informations de commande
            </h2>

            {formError && (
              <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-sm">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ord-name" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Nom et prénom *
                </label>
                <input
                  id="ord-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex. Amadou Issa"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>
              <div>
                <label htmlFor="ord-phone" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Téléphone de contact *
                </label>
                <input
                  id="ord-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex. +227 96 00 00 00"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm tabular-nums focus:outline-none focus:border-[#143D2B]"
                />
              </div>
            </div>

            {/* Delivery method */}
            <div>
              <span className="block text-xs font-medium text-[#4A554E] mb-2">Mode de réception *</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('retrait')}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    deliveryMethod === 'retrait'
                      ? 'border-[#143D2B] bg-[#F7F8F6]'
                      : 'border-[#E2E6DF] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#141A16]">Retrait sur place</p>
                  <p className="text-xs text-[#68736C] mt-0.5">Quartier Koubia, Niamey</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('livraison')}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    deliveryMethod === 'livraison'
                      ? 'border-[#143D2B] bg-[#F7F8F6]'
                      : 'border-[#E2E6DF] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#141A16]">Livraison à domicile</p>
                  <p className="text-xs text-[#68736C] mt-0.5">Frais confirmés sur WhatsApp</p>
                </button>
              </div>

              {deliveryMethod === 'retrait' ? (
                <p className="mt-3 text-xs sm:text-sm text-[#4A554E] bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg px-4 py-3">
                  {OFFICIAL_PICKUP_TEXT}
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ord-quartier" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                      Quartier *
                    </label>
                    <input
                      id="ord-quartier"
                      type="text"
                      required
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="Ex. Plateau, Bobiel, Koubia..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ord-address" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                      Adresse ou repère
                    </label>
                    <input
                      id="ord-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Rue, porte, repère proche..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                    />
                  </div>
                  <p className="sm:col-span-2 text-xs text-[#68736C]">
                    Les frais de livraison à Niamey seront confirmés directement par la ferme sur WhatsApp.
                  </p>
                </div>
              )}
            </div>

            {/* Preferred payment */}
            <div>
              <span className="block text-xs font-medium text-[#4A554E] mb-2">
                Moyen de paiement préféré *
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {settings.payment_methods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPreferredPayment(method)}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${
                      preferredPayment === method
                        ? 'border-[#143D2B] bg-[#143D2B] text-white'
                        : 'border-[#E2E6DF] text-[#141A16] hover:bg-[#F7F8F6]'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#68736C] mt-2">
                Choix indicatif uniquement : aucun transfert ni paiement n’est effectué sur ce site.
              </p>
            </div>

            {/* WhatsApp Destination */}
            {waNumbers.length > 0 && (
              <div>
                <span className="block text-xs font-medium text-[#4A554E] mb-2">
                  Numéro WhatsApp de la ferme *
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {waNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setWhatsappDest(num)}
                      className={`px-4 py-2.5 rounded-lg border text-sm font-medium tabular-nums text-left transition-colors ${
                        whatsappDest === num
                          ? 'border-[#143D2B] bg-[#F7F8F6] text-[#143D2B]'
                          : 'border-[#E2E6DF] text-[#4A554E] hover:bg-[#F7F8F6]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            <div>
              <label htmlFor="ord-notes" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Informations complémentaires (optionnel)
              </label>
              <textarea
                id="ord-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Précisions sur l’horaire souhaité, la race, le lot..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
              />
            </div>

            {/* Optional save consent */}
            <label className="flex items-start gap-2.5 text-xs text-[#4A554E] cursor-pointer">
              <input
                type="checkbox"
                checked={saveToFarm}
                onChange={(e) => setSaveToFarm(e.target.checked)}
                className="mt-0.5 accent-[#143D2B] rounded"
              />
              <span>
                Enregistrer cette demande dans le suivi de {settings.farm_name} (facultatif — permet
                à la ferme de retrouver votre référence plus facilement).
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {submitting ? 'Préparation en cours...' : 'Préparer ma commande WhatsApp'}
            </button>

            <p className="text-xs text-[#68736C] text-center">
              La commande n’est jamais confirmée automatiquement : vous devrez envoyer le message dans
              WhatsApp et attendre le retour de la ferme.
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
