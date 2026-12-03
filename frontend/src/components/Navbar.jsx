import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Heart,
  Package,
  Store,
  ShieldCheck,
  LogOut,
  PlusCircle,
  Menu,
  X,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
  SALES_PERSON: 'bg-amber-100 text-amber-800 border-amber-200',
  USER: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const ROLE_LABELS = {
  ADMIN: 'Admin',
  SALES_PERSON: 'Sales Person',
  USER: 'User',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart, wishlist } = useStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const canManageProducts = user && (user.role === 'ADMIN' || user.role === 'SALES_PERSON');
  const isAdmin = user && user.role === 'ADMIN';

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate('/');
  }

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm group-hover:bg-indigo-700 transition">
              L
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Lumos<span className="text-indigo-600">Kart</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <Store className="w-4 h-4" />
              Shop
            </NavLink>

            {user && (
              <NavLink to="/orders" className={navLinkClass}>
                <Package className="w-4 h-4" />
                Orders
              </NavLink>
            )}

            {canManageProducts && (
              <>
                <NavLink to="/seller" className={navLinkClass}>
                  <PlusCircle className="w-4 h-4" />
                  Add Product
                </NavLink>
              </>
            )}

            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4" />
                Admin Dashboard
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/wishlist"
                className="relative p-2 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlist.count > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center">
                    {wishlist.count}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="relative p-2 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition"
                title="Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                {cart.itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                    {cart.itemCount}
                  </span>
                )}
              </Link>

              <div className="h-6 w-px bg-slate-200 mx-1" />

              <div className="flex items-center gap-2.5">
                <div className="text-right leading-tight">
                  <div className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                    {user.name}
                  </div>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.USER
                    }`}
                  >
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-2">
          {user && (
            <Link to="/cart" className="relative p-2 text-slate-700">
              <ShoppingCart className="w-5 h-5" />
              {cart.itemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </Link>
          )}
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <Store className="w-4 h-4" /> Shop
          </NavLink>

          {user && (
            <>
              <NavLink
                to="/wishlist"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Heart className="w-4 h-4" /> Wishlist ({wishlist.count})
              </NavLink>
              <NavLink
                to="/cart"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <ShoppingCart className="w-4 h-4" /> Cart ({cart.itemCount})
              </NavLink>
              <NavLink
                to="/orders"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Package className="w-4 h-4" /> Orders
              </NavLink>
            </>
          )}

          {canManageProducts && (
            <NavLink
              to="/seller"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <PlusCircle className="w-4 h-4" /> Add Product / Seller Hub
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <ShieldCheck className="w-4 h-4" /> Admin Dashboard
            </NavLink>
          )}

          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">{user.name}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.USER
                    }`}
                  >
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-sm font-semibold text-rose-600 hover:text-rose-700"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
