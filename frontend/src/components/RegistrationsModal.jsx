import { X, Users } from 'lucide-react';
import { formatEventDate } from './EventCard';

export default function RegistrationsModal({ isOpen, onClose, data, loading }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              {data?.event?.title || 'Event Participants'}
            </h2>
            {data?.event && (
              <p style={{ fontSize: '0.84rem', color: '#64748b', marginTop: 2 }}>
                {formatEventDate(data.event.date)} • {data.event.time} • {data.event.location}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Loading participant list...</div>
        ) : !data ? null : (
          <>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <span className="badge badge-primary">
                <Users size={14} />
                Total Participants: {data.totalParticipants}
              </span>
              <span className="badge badge-success">Spots Left: {data.spotsLeft}</span>
              <span className="badge badge-muted">Capacity: {data.event.capacity}</span>
            </div>

            {data.registrations.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px 16px' }}>
                No users have registered for this event yet.
              </div>
            ) : (
              <div className="table-wrap card" style={{ boxShadow: 'none' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Participant</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Registered On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.registrations.map((reg) => (
                      <tr key={reg._id}>
                        <td style={{ fontWeight: 600 }}>{reg.user?.name || 'Unknown'}</td>
                        <td>{reg.user?.email || '—'}</td>
                        <td>
                          <span
                            className={`badge ${
                              reg.status === 'registered' ? 'badge-success' : 'badge-danger'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td>{new Date(reg.registeredAt || reg.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
