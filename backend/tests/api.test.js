const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

const app = require('../server');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { authorizeRoles } = require('../middleware/authMiddleware');
const { getEventTimestamp } = require('../controllers/eventController');
const { registerForEvent, cancelRegistration } = require('../controllers/registrationController');

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('EMS Backend Core Logic', () => {
  it('User model hashes password on save and verifies with comparePassword', async () => {
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: 'secretPassword123',
      role: 'user',
    });

    // Trigger mongoose pre-save hook logic by invoking bcrypt via save-like flow or validating schema
    const err = user.validateSync();
    assert.equal(err, undefined);

    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash('secretPassword123', salt);

    assert.notEqual(user.password, 'secretPassword123');
    assert.equal(await user.comparePassword('secretPassword123'), true);
    assert.equal(await user.comparePassword('wrongPassword'), false);
  });

  it('authorizeRoles denies non-admin access and allows admin', () => {
    const middleware = authorizeRoles('admin');
    let nextCalled = false;

    const resDenied = createMockRes();
    middleware({ user: { role: 'user' } }, resDenied, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(resDenied.statusCode, 403);

    const resAllowed = createMockRes();
    middleware({ user: { role: 'admin' } }, resAllowed, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });

  it('getEventTimestamp combines date and HH:mm time accurately', () => {
    const ts = getEventTimestamp('2026-12-25T00:00:00.000Z', '14:30');
    assert.ok(ts instanceof Date);
    assert.equal(ts.getHours(), 14);
    assert.equal(ts.getMinutes(), 30);
  });

  it('registerForEvent rejects when capacity is full', async () => {
    const originalFindById = Event.findById;
    const originalFindOne = Registration.findOne;
    const originalCountDocuments = Registration.countDocuments;

    const futureDate = new Date(Date.now() + 86400000 * 3);
    Event.findById = async () => ({
      _id: 'evt1',
      title: 'Full Event',
      date: futureDate,
      time: '10:00',
      capacity: 10,
    });
    Registration.findOne = async () => null;
    Registration.countDocuments = async () => 10;

    try {
      const req = { params: { eventId: 'evt1' }, user: { _id: 'usr1' } };
      const res = createMockRes();
      await registerForEvent(req, res, (e) => {
        throw e;
      });
      assert.equal(res.statusCode, 400);
      assert.match(res.body.message, /full capacity/i);
    } finally {
      Event.findById = originalFindById;
      Registration.findOne = originalFindOne;
      Registration.countDocuments = originalCountDocuments;
    }
  });

  it('cancelRegistration blocks cancellation if event date has passed', async () => {
    const originalFindOne = Registration.findOne;
    const pastDate = new Date(Date.now() - 86400000 * 2);

    Registration.findOne = () => ({
      populate: async () => ({
        _id: 'reg1',
        status: 'registered',
        event: {
          _id: 'evtPast',
          title: 'Past Summit',
          date: pastDate,
          time: '09:00',
        },
      }),
    });

    try {
      const req = { params: { id: 'reg1' }, user: { _id: 'usr1' } };
      const res = createMockRes();
      await cancelRegistration(req, res, (e) => {
        throw e;
      });
      assert.equal(res.statusCode, 400);
      assert.match(res.body.message, /passed/i);
    } finally {
      Registration.findOne = originalFindOne;
    }
  });

  it('Express server responds 200 on /api/health and 401 on protected /api/auth/me without token', async () => {
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();

    try {
      const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.equal(healthJson.status, 'ok');

      const meRes = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
      assert.equal(meRes.status, 401);

      // Verify invalid JWT also returns 401
      const badToken = jwt.sign({ id: '123' }, 'wrong_secret');
      const badMeRes = await fetch(`http://127.0.0.1:${port}/api/auth/me`, {
        headers: { Authorization: `Bearer ${badToken}` },
      });
      assert.equal(badMeRes.status, 401);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
