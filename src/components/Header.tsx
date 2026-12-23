import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { sanitizeUrl } from '../lib/constants';

export function Header() {
  const { settings, cartCount, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const logoSrc = sanitizeUrl(settings.logo_url);

  const handleCategoriesClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      e.preventDefault();
      navigate('/#categories');
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b-2 ${
      isActive
        ? 'text-[#143D2B] border-[#B08D44]'
        : 'text-[#4A554E] border-transparent hover:text-[#143D2B] hover:border-[#E2E6DF]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E6DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark or uploaded official logo */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D2B] rounded"
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={settings.farm_name}
              className="h-9 w-auto max-w-[160px] object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#143D2B]">
              {settings.farm_name}
            </span>
          )}
        </Link>

        {/* Zone 2: Primary navigation links (5 concise single-line links) */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Navigation principale">
          <NavLink to="/" end className={navLinkClass}>
            Accueil
          </NavLink>
          <NavLink to="/boutique" className={navLinkClass}>
            Boutique
          </NavLink>
          <a
            href="/#categories"
            onClick={handleCategoriesClick}
            className="text-sm font-medium whitespace-nowrap shrink-0 text-[#4A554E] border-b-2 border-transparent hover:text-[#143D2B] hover:border-[#E2E6DF] transition-colors duration-150 pb-0.5"
          >
            Nos catégories
          </a>
          <NavLink to="/a-propos" className={navLinkClass}>
            À propos
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        {/* Zone 3: Cart icon + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#143D2B] hover:bg-[#F7F8F6] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#143D2B]"
            aria-label={`Ouvrir le panier (${cartCount} article${cartCount > 1 ? 's' : ''})`}
          >
            <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#143D2B] text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <Link
            to="/boutique"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D2B]"
          >
            Découvrir nos produits
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#141A16] hover:bg-[#F7F8F6] transition-colors focus-visible:outline-2 focus-visible:outline-[#143D2B]"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E6DF] bg-white">
          <nav className="px-4 py-4 flex flex-col gap-1" aria-label="Menu mobile">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive ? 'bg-[#F7F8F6] text-[#143D2B]' : 'text-[#141A16] hover:bg-[#F7F8F6]'
                }`
              }
            >
              Accueil
            </NavLink>
            <NavLink
              to="/boutique"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive ? 'bg-[#F7F8F6] text-[#143D2B]' : 'text-[#141A16] hover:bg-[#F7F8F6]'
                }`
              }
            >
              Boutique
            </NavLink>
            <a
              href="/#categories"
              onClick={handleCategoriesClick}
              className="px-3 py-2.5 rounded-lg text-base font-medium text-[#141A16] hover:bg-[#F7F8F6]"
            >
              Nos catégories
            </a>
            <NavLink
              to="/a-propos"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive ? 'bg-[#F7F8F6] text-[#143D2B]' : 'text-[#141A16] hover:bg-[#F7F8F6]'
                }`
              }
            >
              À propos
            </NavLink>
            <NavLink
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-base font-medium ${
                  isActive ? 'bg-[#F7F8F6] text-[#143D2B]' : 'text-[#141A16] hover:bg-[#F7F8F6]'
                }`
              }
            >
              Contact
            </NavLink>
            <div className="pt-3 mt-2 border-t border-[#E2E6DF]">
              <Link
                to="/boutique"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center w-full px-4 py-3 rounded-lg bg-[#143D2B] text-white text-sm font-medium hover:bg-[#103122]"
              >
                Découvrir nos produits
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
