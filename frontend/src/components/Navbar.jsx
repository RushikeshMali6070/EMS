import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  LayoutDashboard,
  Ticket,
  ShieldCheck,
  Bell,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, reminders, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setBellOpen(false);
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={isAuthenticated ? '/dashboard' : '/events'} className="brand">
          <span className="brand-icon">
            <Calendar size={19} />
          </span>
          <span>EventFlow</span>
        </Link>

        <nav className="nav-links">
          {isAuthenticated && (
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} />
              Dashboard
            </NavLink>
          )}
          <NavLink to="/events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Calendar size={16} />
            Events
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to="/my-registrations"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Ticket size={16} />
              My Registrations
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={16} />
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="bell-btn"
                aria-label="Event Reminders"
                onClick={() => setBellOpen((prev) => !prev)}
              >
                <Bell size={18} />
                {reminders.length > 0 && <span className="bell-badge">{reminders.length}</span>}
              </button>

              {bellOpen && (
                <div className="reminder-dropdown">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.9rem' }}>Upcoming Reminders</strong>
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                      onClick={() => setBellOpen(false)}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  {reminders.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
                      No registered events starting in the next 48 hours.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {reminders.map((item) => (
                        <Link
                          key={item._id}
                          to="/my-registrations"
                          onClick={() => setBellOpen(false)}
                          style={{
                            padding: 8,
                            borderRadius: 8,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{item.event.title}</div>
                          <div style={{ fontSize: '0.77rem', color: '#475569' }}>
                            Starts in ~{item.hoursUntilEvent}h • {item.event.time} @ {item.event.location}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="user-pill">
                <span>{user.name}</span>
                <span className={`role-chip ${isAdmin ? 'admin' : ''}`}>{user.role}</span>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm logout-desktop"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            className="mobile-toggle"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className={`mobile-menu ${mobileOpen ? 'open' : ''}`}>
        {isAuthenticated && (
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <LayoutDashboard size={16} />
            Dashboard
          </NavLink>
        )}
        <NavLink
          to="/events"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <Calendar size={16} />
          Events
        </NavLink>
        {isAuthenticated && (
          <NavLink
            to="/my-registrations"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Ticket size={16} />
            My Registrations
          </NavLink>
        )}
        {isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <ShieldCheck size={16} />
            Admin Panel
          </NavLink>
        )}
        {isAuthenticated && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            <LogOut size={15} />
            Logout ({user.name})
          </button>
        )}
      </div>
    </header>
  );
}
