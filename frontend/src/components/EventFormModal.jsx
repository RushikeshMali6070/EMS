import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const CATEGORIES = [
  'Conference',
  'Seminar',
  'Workshop',
  'Social Gathering',
  'Networking',
  'Cultural',
  'Sports',
  'Other',
];

export default function EventFormModal({ isOpen, onClose, onSubmit, initialEvent = null, saving = false }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Conference',
    date: '',
    time: '10:00',
    location: '',
    capacity: 50,
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialEvent) {
      const isoDate = initialEvent.date ? new Date(initialEvent.date).toISOString().split('T')[0] : '';
      setForm({
        title: initialEvent.title || '',
        description: initialEvent.description || '',
        category: initialEvent.category || 'Conference',
        date: isoDate,
        time: initialEvent.time || '10:00',
        location: initialEvent.location || '',
        capacity: initialEvent.capacity || 50,
      });
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setForm({
        title: '',
        description: '',
        category: 'Conference',
        date: tomorrow.toISOString().split('T')[0],
        time: '10:00',
        location: '',
        capacity: 50,
      });
    }
    setError('');
  }, [initialEvent, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.description.trim() || !form.date || !form.time || !form.location.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    try {
      await onSubmit({
        ...form,
        capacity: Number(form.capacity),
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {initialEvent ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
          >
            <X size={20} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Event Name</label>
            <input
              type="text"
              className="input"
              placeholder="e.g., Annual Tech Summit"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Capacity</label>
              <input
                type="number"
                className="input"
                min={1}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Time</label>
              <input
                type="time"
                className="input"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Location</label>
            <input
              type="text"
              className="input"
              placeholder="e.g., Main Auditorium, Building A"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="textarea"
              placeholder="Describe the agenda, speakers, and what attendees will learn..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
