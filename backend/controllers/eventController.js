const Event = require('../models/Event');
const Registration = require('../models/Registration');

/**
 * Combine an event's Date object and HH:mm time string into a Date timestamp.
 */
function getEventTimestamp(dateValue, timeString) {
  const base = new Date(dateValue);
  if (Number.isNaN(base.getTime())) return null;

  if (typeof timeString === 'string') {
    const match = timeString.trim().match(/^(\d{1,2}):(\d{2})/);
    if (match) {
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        base.setHours(hours, minutes, 0, 0);
        return base;
      }
    }
  }
  base.setHours(23, 59, 59, 999);
  return base;
}

/**
 * Enrich event documents with registeredCount, spotsLeft, isPast, and user registration status.
 */
async function enrichEventsWithCapacity(events, currentUserId = null) {
  if (!events.length) return [];

  const eventIds = events.map((ev) => ev._id);
  const activeCounts = await Registration.aggregate([
    { $match: { event: { $in: eventIds }, status: 'registered' } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(activeCounts.map((item) => [String(item._id), item.count]));

  let userRegMap = new Map();
  if (currentUserId) {
    const userRegs = await Registration.find({
      user: currentUserId,
      event: { $in: eventIds },
    }).select('event status _id');
    userRegMap = new Map(userRegs.map((reg) => [String(reg.event), reg]));
  }

  const now = new Date();
  return events.map((ev) => {
    const obj = ev.toObject ? ev.toObject() : { ...ev };
    const registeredCount = countMap.get(String(obj._id)) || 0;
    const spotsLeft = Math.max(0, obj.capacity - registeredCount);
    const eventTimestamp = getEventTimestamp(obj.date, obj.time);
    const isPast = eventTimestamp ? eventTimestamp < now : false;
    const userReg = userRegMap.get(String(obj._id));

    return {
      ...obj,
      registeredCount,
      spotsLeft,
      isFull: spotsLeft === 0,
      isPast,
      isRegistered: userReg?.status === 'registered',
      userRegistrationId: userReg?._id || null,
      userRegistrationStatus: userReg?.status || null,
    };
  });
}

/**
 * GET /api/events
 * List events with optional category, search, and upcoming filters.
 */
const getEvents = async (req, res, next) => {
  try {
    const { category, search, upcoming } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
    }

    if (upcoming === 'true') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      filter.date = { $gte: startOfToday };
    }

    const events = await Event.find(filter)
      .populate('createdBy', 'name email')
      .sort({ date: 1, time: 1 });

    const enriched = await enrichEventsWithCapacity(events, req.user?._id);

    return res.status(200).json({
      events: enriched,
      categories: Event.CATEGORIES,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events/:id
 * Fetch single event with live capacity details.
 */
const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name email');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const [enriched] = await enrichEventsWithCapacity([event], req.user?._id);
    return res.status(200).json({ event: enriched });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/events (Admin)
 * Create a new event.
 */
const createEvent = async (req, res, next) => {
  try {
    const { title, description, category, date, time, location, capacity } = req.body;

    if (!title || !description || !date || !time || !location) {
      return res.status(400).json({
        message: 'Title, description, date, time, and location are required',
      });
    }

    const parsedCapacity = capacity !== undefined ? Number(capacity) : 50;
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return res.status(400).json({ message: 'Capacity must be a positive whole number' });
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category: category || 'Conference',
      date: new Date(date),
      time: time.trim(),
      location: location.trim(),
      capacity: parsedCapacity,
      createdBy: req.user._id,
    });

    const populated = await event.populate('createdBy', 'name email');
    const [enriched] = await enrichEventsWithCapacity([populated], req.user._id);

    return res.status(201).json({
      message: 'Event created successfully',
      event: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/events/:id (Admin)
 * Update an existing event's details.
 */
const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const { title, description, category, date, time, location, capacity } = req.body;

    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);
      if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
        return res.status(400).json({ message: 'Capacity must be a positive whole number' });
      }
      const currentRegistered = await Registration.countDocuments({
        event: event._id,
        status: 'registered',
      });
      if (parsedCapacity < currentRegistered) {
        return res.status(400).json({
          message: `Capacity cannot be lower than current active registrations (${currentRegistered})`,
        });
      }
      event.capacity = parsedCapacity;
    }

    if (title !== undefined) event.title = title.trim();
    if (description !== undefined) event.description = description.trim();
    if (category !== undefined) event.category = category;
    if (date !== undefined) event.date = new Date(date);
    if (time !== undefined) event.time = time.trim();
    if (location !== undefined) event.location = location.trim();

    await event.save();
    const populated = await event.populate('createdBy', 'name email');
    const [enriched] = await enrichEventsWithCapacity([populated], req.user._id);

    return res.status(200).json({
      message: 'Event updated successfully',
      event: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/events/:id (Admin)
 * Delete an event and its registration records.
 */
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    await Registration.deleteMany({ event: event._id });
    await event.deleteOne();

    return res.status(200).json({ message: 'Event and associated registrations deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events/:id/registrations (Admin)
 * List registered participants and totals for a specific event.
 */
const getEventRegistrations = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const registrations = await Registration.find({ event: event._id })
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });

    const activeParticipants = registrations.filter((reg) => reg.status === 'registered');

    return res.status(200).json({
      event: {
        _id: event._id,
        title: event.title,
        date: event.date,
        time: event.time,
        location: event.location,
        capacity: event.capacity,
      },
      totalParticipants: activeParticipants.length,
      spotsLeft: Math.max(0, event.capacity - activeParticipants.length),
      registrations,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations,
  getEventTimestamp,
  enrichEventsWithCapacity,
};
