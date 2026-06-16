import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Building2, Heart, Home, LayoutDashboard, LogOut, Menu, PlusCircle, Shield, UserRound, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const renterLinks = [
  { to: '/renter', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/properties', label: 'Browse', icon: Home },
  { to: '/renter/favorites', label: 'Favorites', icon: Heart },
  { to: '/chat', label: 'Messages', icon: MessageSquare },
];

const ownerLinks = [
  { to: '/owner', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/owner/properties', label: 'My Properties', icon: Building2 },
  { to: '/owner/add-property', label: 'Add Property', icon: PlusCircle },
  { to: '/owner/bookings', label: 'Bookings', icon: UserRound },
  { to: '/chat', label: 'Messages', icon: MessageSquare },
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: Shield },
  { to: '/admin/users', label: 'Users', icon: UserRound },
  { to: '/admin/properties', label: 'Properties', icon: Building2 },
  { to: '/admin/bookings', label: 'Bookings', icon: LayoutDashboard },
  { to: '/chat', label: 'Messages', icon: MessageSquare },
];

const getRoleLinks = (role) => {
  if (role === 'admin') return adminLinks;
  if (role === 'owner') return ownerLinks;
  if (role === 'user') return renterLinks;
  return [{ to: '/properties', label: 'Browse', icon: Home }];
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = getRoleLinks(user?.role);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link className="brand" to="/">
          <span className="brand-mark">H</span>
          <span>
            <strong>HouseHunt</strong>
            <small>Rentals workspace</small>
          </span>
        </Link>

        <nav className="side-nav">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)}>
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <button type="button" className="icon-button menu-button" onClick={() => setOpen((value) => !value)} aria-label="Toggle menu">
            <Menu size={20} />
          </button>
          <Link to="/properties" className="topbar-link">Explore homes</Link>
          <div className="topbar-spacer" />
          {user ? (
            <>
              <div className="user-pill">
                <span>{user.name}</span>
                <small>{user.role === 'user' ? 'renter' : user.role}</small>
              </div>
              <button type="button" className="button ghost" onClick={handleLogout}>
                <LogOut size={16} />
                Logout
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
    </div>
  );
}
