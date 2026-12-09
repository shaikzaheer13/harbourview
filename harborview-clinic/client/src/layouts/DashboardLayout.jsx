import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { dashboardNav } from './navConfig';
import { CLINIC } from '../config/clinic';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = dashboardNav[user.role] || [];

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('You have been logged out');
      navigate('/login');
    } catch {
      toast.error('Could not log out. Please try again.');
    }
  };

  return (
    <div className="dash">
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <Link to="/" className="brand brand-light"><span className="brand-mark">+</span> {CLINIC.name}</Link>
        <div className="sidebar-role">{user.role} portal</div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/doctors" onClick={() => setOpen(false)}>Browse website</Link>
        </nav>
        <button className="btn btn-light btn-sm sidebar-logout" onClick={handleLogout}>Log out</button>
      </aside>
      <div className="dash-main">
        <header className="dash-top">
          <button className="nav-toggle" aria-label="Toggle sidebar" onClick={() => setOpen((o) => !o)}>☰</button>
          <div className="dash-user">
            <span className="muted small">Signed in as</span> <strong>{user.name}</strong>
          </div>
        </header>
        <div className="dash-content"><Outlet /></div>
      </div>
    </div>
  );
}
