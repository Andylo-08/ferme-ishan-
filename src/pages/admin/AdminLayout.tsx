import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ClipboardList,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { AdminLoginPage } from './AdminLoginPage';

const NAV_ITEMS = [
  { to: '/admin', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/admin/produits', label: 'Produits', short: 'Produits', icon: Package, end: false },
  { to: '/admin/categories', label: 'Catégories', short: 'Catégories', icon: FolderTree, end: false },
  { to: '/admin/commandes', label: 'Commandes', short: 'Commandes', icon: ClipboardList, end: false },
  { to: '/admin/parametres', label: 'Paramètres', short: 'Réglages', icon: Settings, end: false },
];

export function AdminLayout() {
  const { status, loading, logout } = useAuth();
  const { settings, notify } = useStore();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F6] flex items-center justify-center text-sm text-[#4A554E]">
        Vérification de la session...
      </div>
    );
  }

  if (!status.authenticated) {
    return <AdminLoginPage />;
  }

  const handleLogout = async () => {
    await logout();
    notify('Vous êtes déconnecté.', 'neutral');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] flex flex-col lg:flex-row text-[#141A16]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#143D2B] text-white border-r border-[#0E2B1E]">
        <div className="px-6 py-5 border-b border-white/10">
          <p className="font-display text-lg font-semibold tracking-tight">{settings.farm_name}</p>
          <p className="text-xs text-[#C7D3CB] mt-0.5">ISHAN Admin</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigation administration">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-[#D0DBD4] hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          {status.email && <p className="px-2 text-[#B6C5BB] truncate">{status.email}</p>}
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#D0DBD4] hover:bg-white/10 hover:text-white transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Voir la boutique
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#F5C2C2] hover:bg-white/10 transition-colors text-left"
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (compact 52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-13 bg-[#143D2B] text-white px-4 flex items-center justify-between gap-3">
        <Link to="/admin" className="font-display text-base font-semibold truncate">
          ISHAN Admin
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/"
            className="px-2.5 py-1.5 rounded-md text-xs text-[#DCE4DE] hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap"
          >
            Boutique
            <ExternalLink className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-md text-[#F5C2C2] hover:bg-white/10"
            aria-label="Déconnexion"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 pb-20 lg:pb-10">
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (56px, total sticky height 108px) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-[#E2E6DF] grid grid-cols-5"
        aria-label="Menu mobile administration"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  isActive ? 'text-[#143D2B]' : 'text-[#68736C]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.short}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
