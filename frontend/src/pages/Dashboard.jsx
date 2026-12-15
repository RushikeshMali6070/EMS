import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Ticket, Bell, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import { registrationService } from '../services/registrationService';
import EventCard from '../components/EventCard';
import ReminderBanner from '../components/ReminderBanner';

export default function Dashboard({ notify }) {
  const { user, isAdmin, reminders, refreshReminders } = useAuth();
  const [events, setEvents] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [eventsData, regData] = await Promise.all([
        eventService.getEvents({ upcoming: 'true' }),
        registrationService.getMyRegistrations(),
      ]);
      setEvents(eventsData.events || []);
      setMyRegistrations(regData.registrations || []);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to load dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRegister = async (event) => {
    setBusyEventId(event._id);
    try {
      const res = await registrationService.registerForEvent(event._id);
      notify?.(res.message, 'success');
      await Promise.all([loadDashboard(), refreshReminders()]);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Could not register for event', 'error');
    } finally {
      setBusyEventId(null);
    }
  };

  const handleCancel = async (event) => {
    setBusyEventId(event._id);
    try {
      const targetId = event.userRegistrationId || event._id;
      const res = await registrationService.cancelRegistration(targetId);
      notify?.(res.message, 'success');
      await Promise.all([loadDashboard(), refreshReminders()]);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Could not cancel registration', 'error');
    } finally {
      setBusyEventId(null);
    }
  };

  const activeRegs = myRegistrations.filter((r) => r.status === 'registered');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hello, {user?.name}</h1>
          <p className="page-subtitle">
            Track upcoming events, manage your registrations, and stay on schedule.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/events" className="btn btn-primary">
            Browse All Events
            <ArrowRight size={16} />
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn btn-secondary">
              <ShieldCheck size={16} />
              Manage Events
            </Link>
          )}
        </div>
      </div>

      <ReminderBanner reminders={reminders} />

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon">
            <Calendar size={22} />
          </div>
          <div>
            <div className="stat-value">{events.length}</div>
            <div className="stat-label">Upcoming Events</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Ticket size={22} />
          </div>
          <div>
            <div className="stat-value">{activeRegs.length}</div>
            <div className="stat-label">Active Registrations</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Bell size={22} />
          </div>
          <div>
            <div className="stat-value">{reminders.length}</div>
            <div className="stat-label">Reminders (Next 48h)</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Upcoming Events</h2>
        <Link to="/events" style={{ fontSize: '0.9rem', fontWeight: 600, color: '#4f46e5' }}>
          View all →
        </Link>
      </div>

      {loading ? (
        <div className="card empty-state">Loading upcoming events...</div>
      ) : events.length === 0 ? (
        <div className="card empty-state">
          <p>No upcoming events scheduled yet.</p>
          {isAdmin && (
            <Link to="/admin" className="btn btn-primary" style={{ marginTop: 12 }}>
              Create First Event
            </Link>
          )}
        </div>
      ) : (
        <div className="events-grid">
          {events.slice(0, 6).map((event) => (
            <EventCard
              key={event._id}
              event={event}
              isAuthenticated
              actionLoading={busyEventId === event._id}
              onRegister={handleRegister}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
