import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

function dashboardHome(role) {
  if (role === 'restaurant') return '/restaurant';
  if (role === 'admin') return '/admin';
  return '/customer';
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { totals } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header>
      <nav className="navbar">
        <div className="container navbar-inner">
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <BrandLogo />
          </Link>

          <div className="nav-links">
            <NavLink to="/" end className="nav-link">
              Home
            </NavLink>
            <NavLink to="/browse" className="nav-link">
              Browse Food
            </NavLink>
            <NavLink to="/how-it-works" className="nav-link">
              How It Works
            </NavLink>
            <NavLink to="/about" className="nav-link">
              About Us
            </NavLink>
            <NavLink to="/contact" className="nav-link">
              Contact
            </NavLink>
          </div>

          <div className="nav-actions">
            {(!isAuthenticated || user?.role === 'customer') && (
              <Link to="/customer/cart" className="cart-btn" aria-label="View cart">
                <ShoppingBag size={19} />
                {totals.count > 0 && <span className="cart-badge">{totals.count}</span>}
              </Link>
            )}

            <div className="nav-desktop-only flex gap-sm" style={{ alignItems: 'center' }}>
              {isAuthenticated ? (
                <>
                  <Link to={dashboardHome(user.role)} className="btn btn-primary btn-sm">
                    <LayoutDashboard size={15} />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleLogout}
                    title="Log out"
                  >
                    <LogOut size={15} />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost btn-sm">
                    Log In
                  </Link>
                  <Link to="/register" className="btn btn-accent btn-sm">
                    Join Free
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="mobile-toggle"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <NavLink to="/" end className="nav-link" onClick={() => setMenuOpen(false)}>
          Home
        </NavLink>
        <NavLink to="/browse" className="nav-link" onClick={() => setMenuOpen(false)}>
          Browse Food
        </NavLink>
        <NavLink to="/how-it-works" className="nav-link" onClick={() => setMenuOpen(false)}>
          How It Works
        </NavLink>
        <NavLink to="/about" className="nav-link" onClick={() => setMenuOpen(false)}>
          About Us
        </NavLink>
        <NavLink to="/contact" className="nav-link" onClick={() => setMenuOpen(false)}>
          Contact
        </NavLink>
        <hr style={{ width: '100%', border: 'none', borderTop: '1px solid var(--border)' }} />
        {isAuthenticated ? (
          <>
            <Link
              to={dashboardHome(user.role)}
              className="btn btn-primary btn-block"
              onClick={() => setMenuOpen(false)}
            >
              <LayoutDashboard size={16} />
              Open Dashboard
            </Link>
            <button type="button" className="btn btn-ghost btn-block" onClick={handleLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </>
        ) : (
          <div className="flex gap-sm">
            <Link
              to="/login"
              className="btn btn-outline"
              style={{ flex: 1 }}
              onClick={() => setMenuOpen(false)}
            >
              Log In
            </Link>
            <Link
              to="/register"
              className="btn btn-accent"
              style={{ flex: 1 }}
              onClick={() => setMenuOpen(false)}
            >
              Join Free
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
