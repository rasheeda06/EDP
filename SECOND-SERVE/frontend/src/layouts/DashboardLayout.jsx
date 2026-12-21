import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, Leaf, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ roleLabel, navItems, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dashboard-shell">
      <div
        className={`dash-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-brand">
          <div className="brand-mark">
            <Leaf size={20} strokeWidth={2.4} />
          </div>
          <div className="brand-text" style={{ flex: 1 }}>
            <span className="brand-name">SECOND SERVE</span>
            <span className="brand-tag">Dashboard</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="dash-menu-btn"
            style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <span className="dash-role-pill">{roleLabel}</span>

        <nav className="dash-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="dash-nav-link"
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="dash-sidebar-footer">
          <Link to="/browse" className="dash-nav-link" onClick={() => setSidebarOpen(false)}>
            <ArrowLeft size={18} />
            <span>Back to Marketplace</span>
          </Link>
          <button
            type="button"
            className="dash-nav-link"
            style={{ background: 'transparent', border: 'none', width: '100%', cursor: 'pointer', textAlign: 'left' }}
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="flex gap-md" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className="dash-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div>
              <h2 style={{ fontSize: 20, fontFamily: 'var(--font-sans)', fontWeight: 700 }}>
                {title}
              </h2>
            </div>
          </div>

          <div className="flex gap-sm" style={{ alignItems: 'center' }}>
            <div style={{ textAlign: 'right' }}>
              <div className="text-sm font-bold">{user?.full_name}</div>
              <div className="text-xs text-muted">{user?.email}</div>
            </div>
          </div>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
