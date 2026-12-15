const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./db');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

dotenv.config();

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
};

async function seedDatabase() {
  await connectDB();

  let admin = await User.findOne({ email: 'admin@ems.com' });
  if (!admin) {
    admin = await User.create({
      name: 'Event Admin',
      email: 'admin@ems.com',
      password: 'password123',
      role: 'admin',
    });
  }

  let participant = await User.findOne({ email: 'user@ems.com' });
  if (!participant) {
    participant = await User.create({
      name: 'Rushikesh Mali',
      email: 'user@ems.com',
      password: 'password123',
      role: 'user',
    });
  }

  const existingCount = await Event.countDocuments();
  if (existingCount === 0) {
    const sampleEvents = await Event.insertMany([
      {
        title: 'Full-Stack Web Engineering Summit',
        description:
          'Deep-dive conference covering modern React architectures, Node.js scalability, and MongoDB performance tuning.',
        category: 'Conference',
        date: addDays(1),
        time: '10:00',
        location: 'Grand Innovation Hall, Pune',
        capacity: 120,
        createdBy: admin._id,
      },
      {
        title: 'Cloud Security & JWT Best Practices Seminar',
        description:
          'Practical seminar on securing REST APIs, token rotation, password hashing strategies, and role-based access control.',
        category: 'Seminar',
        date: addDays(3),
        time: '14:30',
        location: 'Tech Hub Auditorium, Room 204',
        capacity: 60,
        createdBy: admin._id,
      },
      {
        title: 'Design Systems & Responsive UI Workshop',
        description:
          'Hands-on workshop building accessible, mobile-first web interfaces with clean component patterns.',
        category: 'Workshop',
        date: addDays(7),
        time: '11:00',
        location: 'Creative Studio B, Bengaluru',
        capacity: 35,
        createdBy: admin._id,
      },
      {
        title: 'Founders & Developers Networking Mixer',
        description:
          'An evening social gathering for engineers, product builders, and tech founders to connect and share ideas.',
        category: 'Social Gathering',
        date: addDays(12),
        time: '18:30',
        location: 'Skyline Terrace Lounge',
        capacity: 80,
        createdBy: admin._id,
      },
    ]);

    await Registration.create({
      user: participant._id,
      event: sampleEvents[0]._id,
      status: 'registered',
    });
  }

  console.log('Database seeded successfully.');
  console.log('Demo Admin -> email: admin@ems.com | password: password123');
  console.log('Demo User  -> email: user@ems.com  | password: password123');
  await mongoose.disconnect();
}

if (require.main === module) {
  seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
