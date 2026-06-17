import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, Heart, Home, LayoutDashboard, LogOut, Menu, PlusCircle, Shield, UserRound, MessageSquare, Sun, Moon, Sparkles, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from './Toast';

const renterLinks = [
  { to: '/renter',           label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/properties',       label: 'Browse',     icon: Home },
  { to: '/renter/favorites', label: 'Favorites',  icon: Heart },
  { to: '/chat',             label: 'Messages',   icon: MessageSquare },
];

const ownerLinks = [
  { to: '/owner',             label: 'Dashboard',    icon: LayoutDashboard },
  { to: '/owner/properties',  label: 'My Properties', icon: Building2 },
  { to: '/owner/add-property',label: 'Add Property', icon: PlusCircle },
  { to: '/owner/bookings',    label: 'Bookings',     icon: UserRound },
  { to: '/chat',              label: 'Messages',     icon: MessageSquare },
];

const adminLinks = [
  { to: '/admin',            label: 'Dashboard',  icon: Shield },
  { to: '/admin/users',      label: 'Users',      icon: UserRound },
  { to: '/admin/properties', label: 'Properties', icon: Building2 },
  { to: '/admin/bookings',   label: 'Bookings',   icon: LayoutDashboard },
  { to: '/chat',             label: 'Messages',   icon: MessageSquare },
];

const getRoleLinks = (role) => {
  if (role === 'admin') return adminLinks;
  if (role === 'owner') return ownerLinks;
  if (role === 'user')  return renterLinks;
  return [{ to: '/properties', label: 'Browse', icon: Home }];
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [open, setOpen] = useState(false);
  const links = getRoleLinks(user?.role);

  // Theme
  const [isDark, setIsDark] = useState(() => localStorage.getItem('househunt.theme') === 'dark');

  useEffect(() => {
    document.body.classList.toggle('dark-theme', isDark);
    localStorage.setItem('househunt.theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Close sidebar on route change
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Notifications
  const socket = useSocket();
  const { pushToast } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!socket) return;
    const handle = (data) => {
      if (location.pathname === '/chat') return;
      if (data.type === 'chat') {
        setUnreadCount(p => p + 1);
        pushToast(`💬 New message: "${data.message}"`, 'info');
      }
    };
    socket.on('notification', handle);
    return () => socket.off('notification', handle);
  }, [socket, pushToast, location.pathname]);

  useEffect(() => {
    if (location.pathname === '/chat') setUnreadCount(0);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="app-shell">

      {/* ── Mobile Backdrop ────────────────────────────── */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 90,
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(3px)',
            animation: 'fadeIn 0.2s ease',
          }}
        />
      )}

      {/* ── Sidebar ───────────────────────────────────── */}
      <aside className={`sidebar ${open ? 'open' : ''}`} style={{ zIndex: 95 }}>
        {/* Brand */}
        <Link className="brand" to="/" style={{ textDecoration: 'none' }}>
          <span className="brand-mark">H</span>
          <span>
            <strong>HouseHunt</strong>
            <small>Rentals workspace</small>
          </span>
        </Link>

        {/* Nav Links */}
        <nav className="side-nav" style={{ flex: 1 }}>
          {links.map((link) => {
            const Icon = link.icon;
            const isChat = link.to === '/chat';
            return (
              <NavLink
                key={link.to}
                to={link.to}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
              >
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Icon size={17} />
                  <span>{link.label}</span>
                </div>
                {isChat && unreadCount > 0 && (
                  <span style={{
                    background: 'var(--amber)',
                    color: '#fff',
                    borderRadius: '99px',
                    fontSize: '10px',
                    fontWeight: 800,
                    padding: '2px 7px',
                    minWidth: '20px',
                    textAlign: 'center',
                    lineHeight: '1.4',
                    boxShadow: '0 0 6px hsl(38, 80%, 50%, 0.55)',
                    animation: 'pulse 1.8s ease-in-out infinite',
                  }}>{unreadCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer: theme toggle */}
        <div style={{
          marginTop: 'auto',
          paddingTop: '16px',
          borderTop: '1px solid rgba(255,255,255,0.09)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span style={{ fontSize: '11px', color: 'hsl(162, 20%, 55%)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            {isDark ? 'Dark' : 'Light'} mode
          </span>
          <button
            type="button"
            onClick={() => setIsDark(p => !p)}
            aria-label="Toggle theme"
            style={{
              width: 32, height: 32, border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.07)',
              color: 'hsl(162, 40%, 70%)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.15s ease, color 0.15s ease',
            }}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </aside>

      {/* ── Main Shell ────────────────────────────────── */}
      <div className="main-shell">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu-button"
            onClick={() => setOpen(v => !v)}
            aria-label="Toggle menu"
            style={{ border: '1px solid var(--line)' }}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Link to="/properties" className="topbar-link">Explore homes</Link>

          <div className="topbar-spacer" />

          {user ? (
            <>


              <div className="user-pill">
                <span>{user.name}</span>
                <small>{user.role === 'user' ? 'renter' : user.role}</small>
              </div>

              <button type="button" className="button ghost" onClick={handleLogout} style={{ minHeight: '36px' }}>
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <div className="topbar-actions">
              <Link className="button ghost" to="/login">Login</Link>
              <Link className="button primary" to="/register">Register</Link>
            </div>
          )}
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse  { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
      `}</style>
    </div>
  );
}
