const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { getEventTimestamp } = require('./eventController');

const REMINDER_WINDOW_HOURS = 48;

/**
 * POST /api/registrations/:eventId/register
 * Register the authenticated user for an event.
 */
const registerForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const eventTimestamp = getEventTimestamp(event.date, event.time);
    if (eventTimestamp && eventTimestamp < new Date()) {
      return res.status(400).json({ message: 'Cannot register for a past event' });
    }

    const existing = await Registration.findOne({
      user: req.user._id,
      event: event._id,
    });

    if (existing && existing.status === 'registered') {
      return res.status(409).json({ message: 'You are already registered for this event' });
    }

    const activeCount = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    if (activeCount >= event.capacity) {
      return res.status(400).json({ message: 'This event has reached full capacity' });
    }

    let registration;
    if (existing) {
      existing.status = 'registered';
      existing.registeredAt = new Date();
      existing.cancelledAt = null;
      registration = await existing.save();
    } else {
      registration = await Registration.create({
        user: req.user._id,
        event: event._id,
        status: 'registered',
        registeredAt: new Date(),
      });
    }

    const populated = await registration.populate('event');
    const newActiveCount = activeCount + 1;

    return res.status(201).json({
      message: `Successfully registered for ${event.title}`,
      registration: populated,
      registeredCount: newActiveCount,
      spotsLeft: Math.max(0, event.capacity - newActiveCount),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/registrations/my
 * Get all registrations for the logged-in user, along with upcoming reminders.
 */
const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ user: req.user._id })
      .populate({
        path: 'event',
        populate: { path: 'createdBy', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    const now = new Date();
    const reminderCutoff = new Date(now.getTime() + REMINDER_WINDOW_HOURS * 60 * 60 * 1000);

    const validRegistrations = registrations.filter((reg) => reg.event !== null);

    // Count active registrations per event for capacity badge display
    const eventIds = validRegistrations.map((reg) => reg.event._id);
    const counts = await Registration.aggregate([
      { $match: { event: { $in: eventIds }, status: 'registered' } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((item) => [String(item._id), item.count]));

    const enriched = validRegistrations.map((reg) => {
      const obj = reg.toObject();
      const eventTimestamp = getEventTimestamp(obj.event.date, obj.event.time);
      const isPast = eventTimestamp ? eventTimestamp < now : false;
      const canCancel = obj.status === 'registered' && !isPast;
      const isUpcomingSoon =
        obj.status === 'registered' &&
        eventTimestamp &&
        eventTimestamp >= now &&
        eventTimestamp <= reminderCutoff;

      const registeredCount = countMap.get(String(obj.event._id)) || 0;
      const spotsLeft = Math.max(0, obj.event.capacity - registeredCount);

      return {
        ...obj,
        isPast,
        canCancel,
        isUpcomingSoon,
        hoursUntilEvent: eventTimestamp
          ? Math.max(0, Math.round((eventTimestamp - now) / (1000 * 60 * 60)))
          : null,
        event: {
          ...obj.event,
          registeredCount,
          spotsLeft,
        },
      };
    });

    const reminders = enriched
      .filter((item) => item.isUpcomingSoon)
      .sort((a, b) => (a.hoursUntilEvent ?? 999) - (b.hoursUntilEvent ?? 999));

    return res.status(200).json({
      registrations: enriched,
      reminders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/registrations/:id/cancel
 * Cancel a user's registration by registration ID or event ID before the event date.
 */
const cancelRegistration = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Support cancelling by either registration _id or event _id for flexibility
    let registration = await Registration.findOne({
      _id: id,
      user: req.user._id,
    }).populate('event');

    if (!registration) {
      registration = await Registration.findOne({
        event: id,
        user: req.user._id,
      }).populate('event');
    }

    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({ message: 'Registration is already cancelled' });
    }

    const eventTimestamp = getEventTimestamp(registration.event.date, registration.event.time);
    if (eventTimestamp && eventTimestamp < new Date()) {
      return res.status(400).json({
        message: 'Cannot cancel registration after the event date has passed',
      });
    }

    registration.status = 'cancelled';
    registration.cancelledAt = new Date();
    await registration.save();

    return res.status(200).json({
      message: `Registration cancelled for ${registration.event.title}`,
      registration,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/registrations (Admin)
 * View all registrations across all events.
 */
const getAllRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find()
      .populate('user', 'name email role')
      .populate('event', 'title category date time location capacity')
      .sort({ createdAt: -1 });

    const valid = registrations.filter((reg) => reg.event && reg.user);
    const activeCount = valid.filter((reg) => reg.status === 'registered').length;

    return res.status(200).json({
      totalRegistrations: valid.length,
      activeRegistrations: activeCount,
      registrations: valid,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
  getAllRegistrations,
};
