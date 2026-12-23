import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPriceXOF, getPrimaryImage } from '../lib/constants';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    hasPriceOnRequestItems,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Panier">
      <div
        className="fixed inset-0 bg-[#141A16]/45 transition-opacity"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E2E6DF] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E6DF]">
          <h2 className="font-display text-lg font-semibold text-[#141A16]">
            Votre panier <span className="font-sans text-sm font-normal text-[#68736C] tabular-nums">({cartCount})</span>
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#4A554E] hover:bg-[#F7F8F6]"
            aria-label="Fermer le panier"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#68736C] mb-3" strokeWidth={1.5} />
              <p className="text-base font-medium text-[#141A16] mb-1">Votre panier est vide</p>
              <p className="text-sm text-[#68736C] mb-6 max-w-xs">
                Parcourez la boutique pour sélectionner vos produits et préparer votre commande WhatsApp.
              </p>
              <Link
                to="/boutique"
                onClick={() => setCartOpen(false)}
                className="px-4 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122] transition-colors"
              >
                Explorer la boutique
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6DF]">
              {cart.map(({ product, quantity }) => {
                const img = getPrimaryImage(product);
                const maxStock =
                  product.track_stock && product.stock_quantity !== null ? product.stock_quantity : undefined;
                const lineSubtotal =
                  !product.price_on_request && product.price !== null ? product.price * quantity : null;

                return (
                  <li key={product.id} className="py-4 flex gap-4">
                    <Link
                      to={`/produit/${encodeURIComponent(product.slug)}`}
                      onClick={() => setCartOpen(false)}
                      className="w-20 h-20 rounded-lg overflow-hidden bg-[#F7F8F6] shrink-0 border border-[#E2E6DF]"
                    >
                      <SafeImage src={img} alt={product.name} fallbackLabel={product.name} />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/produit/${encodeURIComponent(product.slug)}`}
                          onClick={() => setCartOpen(false)}
                          className="text-sm font-semibold text-[#141A16] hover:text-[#143D2B] truncate"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="text-[#68736C] hover:text-[#B91C1C] p-1 shrink-0"
                          aria-label={`Retirer ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#68736C] mt-0.5 tabular-nums">
                        {formatPriceXOF(product.price, product.price_on_request)}
                        {!product.price_on_request && product.price !== null && ` / ${product.sale_unit}`}
                      </p>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#E2E6DF] rounded-lg">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#141A16] hover:bg-[#F7F8F6]"
                            aria-label="Diminuer la quantité"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-medium tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            disabled={maxStock !== undefined && quantity >= maxStock}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#141A16] hover:bg-[#F7F8F6] disabled:opacity-40"
                            aria-label="Augmenter la quantité"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#143D2B] tabular-nums">
                          {lineSubtotal !== null ? formatPriceXOF(lineSubtotal) : 'Sur demande'}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#E2E6DF] px-5 py-4 bg-[#F7F8F6] space-y-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#4A554E]">Total estimatif</span>
              <span className="text-base font-semibold text-[#141A16] tabular-nums">
                {!hasPriceOnRequestItems
                  ? formatPriceXOF(cartSubtotal)
                  : cartSubtotal > 0
                  ? `${formatPriceXOF(cartSubtotal)} + sur demande`
                  : 'Prix sur demande'}
              </span>
            </div>
            <p className="text-xs text-[#68736C]">
              Les frais de livraison éventuels et la disponibilité finale sont confirmés par la ferme sur WhatsApp.
            </p>
            <Link
              to="/panier"
              onClick={() => setCartOpen(false)}
              className="flex items-center justify-center w-full px-4 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122] transition-colors"
            >
              Finaliser la commande
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
