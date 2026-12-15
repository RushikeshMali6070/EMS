import { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatEventDate } from './EventCard';

export default function ReminderBanner({ reminders = [] }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !reminders.length) return null;

  return (
    <div className="reminder-banner">
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: '#4f46e5',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <BellRing size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
            Upcoming Event Reminder ({reminders.length})
          </div>
          <div style={{ fontSize: '0.88rem', color: '#334155', marginTop: 3 }}>
            {reminders.slice(0, 2).map((item) => (
              <div key={item._id}>
                <strong>{item.event.title}</strong> on {formatEventDate(item.event.date)} at{' '}
                {item.event.time} ({item.event.location}) — in ~{item.hoursUntilEvent}h
              </div>
            ))}
          </div>
          <Link
            to="/my-registrations"
            style={{
              display: 'inline-block',
              marginTop: 6,
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#4f46e5',
            }}
          >
            View My Registrations →
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss reminder"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
      >
        <X size={18} />
      </button>
    </div>
  );
}
