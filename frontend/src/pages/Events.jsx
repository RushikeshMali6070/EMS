import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import { registrationService } from '../services/registrationService';
import EventCard from '../components/EventCard';

const DEFAULT_CATEGORIES = [
  'Conference',
  'Seminar',
  'Workshop',
  'Social Gathering',
  'Networking',
  'Cultural',
  'Sports',
  'Other',
];

export default function Events({ notify }) {
  const { isAuthenticated, refreshReminders } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (search.trim()) params.search = search.trim();
      if (upcomingOnly) params.upcoming = 'true';

      const data = await eventService.getEvents(params);
      setEvents(data.events || []);
      if (data.categories?.length) {
        setCategories(data.categories);
      }
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search, upcomingOnly, notify]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleRegister = async (event) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setBusyEventId(event._id);
    try {
      const res = await registrationService.registerForEvent(event._id);
      notify?.(res.message, 'success');
      await Promise.all([fetchEvents(), refreshReminders()]);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Registration failed', 'error');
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
      await Promise.all([fetchEvents(), refreshReminders()]);
    } catch (err) {
      notify?.(err.response?.data?.message || 'Failed to cancel registration', 'error');
    } finally {
      setBusyEventId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Explore Events</h1>
          <p className="page-subtitle">
            Browse conferences, seminars, workshops, and social gatherings. Reserve your seat instantly.
          </p>
        </div>
      </div>

      <div className="card filter-bar">
        <div className="search-row">
          <div className="input-icon-wrap">
            <Search size={17} className="input-icon" />
            <input
              type="text"
              className="input input-with-icon"
              placeholder="Search by event name, description, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.9rem',
              fontWeight: 500,
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
            />
            Upcoming only
          </label>
        </div>

        <div className="category-pills">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="card empty-state">
          <p>No events match your current filters.</p>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: 12 }}
            onClick={() => {
              setSelectedCategory('All');
              setSearch('');
              setUpcomingOnly(false);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <EventCard
              key={event._id}
              event={event}
              isAuthenticated={isAuthenticated}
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
