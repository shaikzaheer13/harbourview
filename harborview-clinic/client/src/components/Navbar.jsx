import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { CLINIC } from '../config/clinic';
import { homePathFor } from '../utils/roles';

const links = [
  ['/', 'Home'],
  ['/about', 'About Us'],
  ['/doctors', 'Our Doctors'],
  ['/services', 'Services'],
  ['/contact', 'Contact Us'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setOpen(false);
    try {
      await logout();
      toast.success('You have been logged out');
      navigate('/');
    } catch {
      toast.error('Could not log out. Please try again.');
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">+</span> {CLINIC.name}
        </Link>
        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '✕' : '☰'}
        </button>
        <nav className={`nav-links${open ? ' open' : ''}`}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
          <div className="nav-actions">
            {user ? (
              <>
                <Link className="btn btn-outline btn-sm" to={homePathFor(user.role)} onClick={() => setOpen(false)}>Dashboard</Link>
                <button className="btn btn-primary btn-sm" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <>
                <Link className="btn btn-outline btn-sm" to="/login" onClick={() => setOpen(false)}>Log in</Link>
                <Link className="btn btn-primary btn-sm" to="/register" onClick={() => setOpen(false)}>Register</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
