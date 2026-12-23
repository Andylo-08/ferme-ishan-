import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPriceXOF, getPrimaryImage, isProductAvailable } from '../lib/constants';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const navigate = useNavigate();
  const available = isProductAvailable(product);
  const imageUrl = getPrimaryImage(product);

  const handleOrder = () => {
    const added = addToCart(product, 1, false);
    if (added) {
      navigate('/panier');
    }
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E2E6DF] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <Link to={`/produit/${encodeURIComponent(product.slug)}`} className="block aspect-[4/3] bg-[#F7F8F6] overflow-hidden">
        <SafeImage
          src={imageUrl}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex-1 flex flex-col p-5">
        {/* Quiet unboxed metadata with typographic separators */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#68736C] mb-1.5">
          {product.category?.name && <span>{product.category.name}</span>}
          {product.category?.name && product.breed_or_species && <span aria-hidden="true">·</span>}
          {product.breed_or_species && <span>{product.breed_or_species}</span>}
        </div>

        <h3 className="font-sans text-base font-semibold text-[#141A16] leading-snug mb-2">
          <Link
            to={`/produit/${encodeURIComponent(product.slug)}`}
            className="hover:text-[#143D2B] transition-colors"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-2">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <p className="text-[15px] font-semibold text-[#143D2B] tabular-nums">
              {formatPriceXOF(product.price, product.price_on_request)}
              {!product.price_on_request && product.price !== null && (
                <span className="text-xs font-normal text-[#68736C]"> / {product.sale_unit}</span>
              )}
            </p>
          </div>

          <p className={`text-xs font-medium mb-4 ${available ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
            {available
              ? product.track_stock && product.stock_quantity !== null
                ? `Disponible · ${product.stock_quantity} en stock`
                : 'Disponible'
              : 'Épuisé'}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to={`/produit/${encodeURIComponent(product.slug)}`}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg border border-[#E2E6DF] text-xs font-medium text-[#141A16] hover:bg-[#F7F8F6] transition-colors whitespace-nowrap"
            >
              Voir le produit
            </Link>
            <button
              type="button"
              onClick={handleOrder}
              disabled={!available}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg bg-[#143D2B] text-white text-xs font-medium hover:bg-[#103122] disabled:bg-[#E2E6DF] disabled:text-[#68736C] disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              Commander
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
