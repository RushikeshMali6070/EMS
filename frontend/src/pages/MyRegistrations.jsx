import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { registrationService } from '../services/registrationService';
import { formatEventDate } from '../components/EventCard';
import ReminderBanner from '../components/ReminderBanner';

export default function MyRegistrations({ notify }) {
  const { reminders, refreshReminders } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await registrationService.getMyRegistrations();
      setRegistrations(data.registrations || []);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to load registrations', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async (reg) => {
    setCancellingId(reg._id);
    try {
      const res = await registrationService.cancelRegistration(reg._id);
      notify?.(res.message, 'success');
      await Promise.all([loadRegistrations(), refreshReminders()]);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Unable to cancel registration', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = registrations.filter((reg) => {
    if (filter === 'registered') return reg.status === 'registered';
    if (filter === 'cancelled') return reg.status === 'cancelled';
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Registrations</h1>
          <p className="page-subtitle">
            View your registered events, check participation status, or cancel before the event date.
          </p>
        </div>

        <Link to="/events" className="btn btn-primary">
          Browse More Events
        </Link>
      </div>

      <ReminderBanner reminders={reminders} />

      <div className="category-pills" style={{ marginBottom: 20 }}>
        {[
          { key: 'all', label: `All (${registrations.length})` },
          {
            key: 'registered',
            label: `Active (${registrations.filter((r) => r.status === 'registered').length})`,
          },
          {
            key: 'cancelled',
            label: `Cancelled (${registrations.filter((r) => r.status === 'cancelled').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`pill ${filter === tab.key ? 'active' : ''}`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card empty-state">Loading your registrations...</div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <p>No registrations found in this view.</p>
          <Link to="/events" className="btn btn-primary" style={{ marginTop: 12 }}>
            Find an Event
          </Link>
        </div>
      ) : (
        <div className="events-grid">
          {filtered.map((reg) => (
            <article key={reg._id} className="card event-card">
              <div>
                <div className="event-card-top">
                  <span className="badge badge-primary">{reg.event.category}</span>
                  {reg.status === 'cancelled' ? (
                    <span className="badge badge-danger">Cancelled</span>
                  ) : reg.isPast ? (
                    <span className="badge badge-muted">Completed</span>
                  ) : reg.isUpcomingSoon ? (
                    <span className="badge badge-warning">Starting Soon</span>
                  ) : (
                    <span className="badge badge-success">Confirmed</span>
                  )}
                </div>

                <h3 className="event-title">{reg.event.title}</h3>
                <p className="event-description">{reg.event.description}</p>

                <div className="event-meta">
                  <div className="meta-row">
                    <Calendar size={15} />
                    <span>{formatEventDate(reg.event.date)}</span>
                  </div>
                  <div className="meta-row">
                    <Clock size={15} />
                    <span>{reg.event.time}</span>
                  </div>
                  <div className="meta-row">
                    <MapPin size={15} />
                    <span>{reg.event.location}</span>
                  </div>
                  <div className="meta-row">
                    <Users size={15} />
                    <span>
                      {reg.event.registeredCount} / {reg.event.capacity} registered ({reg.event.spotsLeft}{' '}
                      spots left)
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Registered {new Date(reg.registeredAt || reg.createdAt).toLocaleDateString()}
                </span>

                {reg.canCancel ? (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    disabled={cancellingId === reg._id}
                    onClick={() => handleCancel(reg)}
                  >
                    <XCircle size={15} />
                    {cancellingId === reg._id ? 'Cancelling...' : 'Cancel Registration'}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    {reg.status === 'cancelled' ? 'Cancelled' : 'Event passed'}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
