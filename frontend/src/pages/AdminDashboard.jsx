import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Users, Calendar, Ticket } from 'lucide-react';
import { eventService } from '../services/eventService';
import { registrationService } from '../services/registrationService';
import { formatEventDate } from '../components/EventCard';
import EventFormModal from '../components/EventFormModal';
import RegistrationsModal from '../components/RegistrationsModal';

export default function AdminDashboard({ notify }) {
  const [events, setEvents] = useState([]);
  const [allRegistrations, setAllRegistrations] = useState([]);
  const [activeTab, setActiveTab] = useState('events');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);

  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [participantsData, setParticipantsData] = useState(null);
  const [participantsLoading, setParticipantsLoading] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [eventsRes, regsRes] = await Promise.all([
        eventService.getEvents(),
        registrationService.getAllRegistrations(),
      ]);
      setEvents(eventsRes.events || []);
      setAllRegistrations(regsRes.registrations || []);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (ev) => {
    setEditingEvent(ev);
    setFormOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        const res = await eventService.updateEvent(editingEvent._id, payload);
        notify?.(res.message || 'Event updated', 'success');
      } else {
        const res = await eventService.createEvent(payload);
        notify?.(res.message || 'Event created', 'success');
      }
      setFormOpen(false);
      setEditingEvent(null);
      await loadAdminData();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}" and all its registrations?`)) {
      return;
    }
    try {
      const res = await eventService.deleteEvent(ev._id);
      notify?.(res.message || 'Event deleted', 'success');
      await loadAdminData();
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to delete event', 'error');
    }
  };

  const handleViewParticipants = async (ev) => {
    setParticipantsOpen(true);
    setParticipantsLoading(true);
    setParticipantsData(null);
    try {
      const data = await eventService.getEventRegistrations(ev._id);
      setParticipantsData(data);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to load participants', 'error');
      setParticipantsOpen(false);
    } finally {
      setParticipantsLoading(false);
    }
  };

  const activeRegCount = allRegistrations.filter((r) => r.status === 'registered').length;
  const totalCapacity = events.reduce((sum, ev) => sum + (ev.capacity || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Event Management</h1>
          <p className="page-subtitle">
            Create, edit, and delete events, track capacity, and inspect participant registrations.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={18} />
          Create Event
        </button>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon">
            <Calendar size={22} />
          </div>
          <div>
            <div className="stat-value">{events.length}</div>
            <div className="stat-label">Total Events</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Ticket size={22} />
          </div>
          <div>
            <div className="stat-value">{activeRegCount}</div>
            <div className="stat-label">Active Registrations</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Users size={22} />
          </div>
          <div>
            <div className="stat-value">{totalCapacity}</div>
            <div className="stat-label">Total Seat Capacity</div>
          </div>
        </div>
      </div>

      <div className="category-pills" style={{ marginBottom: 18 }}>
        <button
          type="button"
          className={`pill ${activeTab === 'events' ? 'active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          Manage Events ({events.length})
        </button>
        <button
          type="button"
          className={`pill ${activeTab === 'registrations' ? 'active' : ''}`}
          onClick={() => setActiveTab('registrations')}
        >
          All Registrations ({allRegistrations.length})
        </button>
      </div>

      {loading ? (
        <div className="card empty-state">Loading admin workspace...</div>
      ) : activeTab === 'events' ? (
        events.length === 0 ? (
          <div className="card empty-state">
            <p>No events created yet.</p>
            <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} onClick={handleOpenCreate}>
              <Plus size={16} />
              Create First Event
            </button>
          </div>
        ) : (
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date & Time</th>
                  <th>Location</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{ev.title}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b', maxWidth: 260 }}>
                        {ev.description.slice(0, 70)}
                        {ev.description.length > 70 ? '...' : ''}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-primary">{ev.category}</span>
                    </td>
                    <td>
                      <div>{formatEventDate(ev.date)}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{ev.time}</div>
                    </td>
                    <td>{ev.location}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {ev.registeredCount} / {ev.capacity}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: ev.spotsLeft === 0 ? '#dc2626' : '#059669' }}>
                        {ev.spotsLeft} spots left
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewParticipants(ev)}
                          title="View Participants"
                        >
                          <Users size={14} />
                          Participants
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenEdit(ev)}
                          title="Edit Event"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => handleDeleteEvent(ev)}
                          title="Delete Event"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : allRegistrations.length === 0 ? (
        <div className="card empty-state">No registrations recorded yet.</div>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Participant</th>
                <th>Email</th>
                <th>Event</th>
                <th>Event Date</th>
                <th>Status</th>
                <th>Registered At</th>
              </tr>
            </thead>
            <tbody>
              {allRegistrations.map((reg) => (
                <tr key={reg._id}>
                  <td style={{ fontWeight: 600 }}>{reg.user?.name}</td>
                  <td>{reg.user?.email}</td>
                  <td>{reg.event?.title}</td>
                  <td>
                    {formatEventDate(reg.event?.date)} • {reg.event?.time}
                  </td>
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

      <EventFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
        initialEvent={editingEvent}
        saving={saving}
      />

      <RegistrationsModal
        isOpen={participantsOpen}
        onClose={() => setParticipantsOpen(false)}
        data={participantsData}
        loading={participantsLoading}
      />
    </div>
  );
}
