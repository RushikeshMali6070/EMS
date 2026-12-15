import { Calendar, Clock, MapPin, Users, CheckCircle2 } from 'lucide-react';

export function formatEventDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function EventCard({
  event,
  onRegister,
  onCancel,
  actionLoading = false,
  isAuthenticated = false,
}) {
  const fillPercent = Math.min(
    100,
    Math.round(((event.registeredCount || 0) / (event.capacity || 1)) * 100)
  );

  return (
    <article className="card event-card">
      <div>
        <div className="event-card-top">
          <span className="badge badge-primary">{event.category}</span>
          {event.isPast ? (
            <span className="badge badge-muted">Past Event</span>
          ) : event.isRegistered ? (
            <span className="badge badge-success">
              <CheckCircle2 size={13} />
              Registered
            </span>
          ) : event.isFull ? (
            <span className="badge badge-danger">Sold Out</span>
          ) : (
            <span className="badge badge-warning">{event.spotsLeft} spots left</span>
          )}
        </div>

        <h3 className="event-title">{event.title}</h3>
        <p className="event-description">{event.description}</p>

        <div className="event-meta">
          <div className="meta-row">
            <Calendar size={15} />
            <span>{formatEventDate(event.date)}</span>
          </div>
          <div className="meta-row">
            <Clock size={15} />
            <span>{event.time}</span>
          </div>
          <div className="meta-row">
            <MapPin size={15} />
            <span>{event.location}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="capacity-wrap">
          <div className="capacity-text">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Users size={14} />
              {event.registeredCount} / {event.capacity} registered
            </span>
            <span>{event.spotsLeft} remaining</span>
          </div>
          <div className="capacity-track">
            <div
              className={`capacity-fill ${event.isFull ? 'full' : ''}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {event.isPast ? (
          <button type="button" className="btn btn-secondary" disabled>
            Event Ended
          </button>
        ) : event.isRegistered ? (
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={actionLoading}
            onClick={() => onCancel(event)}
          >
            {actionLoading ? 'Updating...' : 'Cancel Registration'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={actionLoading || event.isFull}
            onClick={() => onRegister(event)}
          >
            {event.isFull
              ? 'Event Full'
              : actionLoading
                ? 'Registering...'
                : isAuthenticated
                  ? 'Register'
                  : 'Log in to Register'}
          </button>
        )}
      </div>
    </article>
  );
}
