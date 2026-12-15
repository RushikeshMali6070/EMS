# EventFlow — Event Management System (EMS)

A full-stack Event Management System built with **React.js**, **Node.js**, **Express.js**, **MongoDB**, and **JWT + bcrypt** authentication.

## Features

### Minimum Requirements
- **User Authentication (`JWT + bcrypt`)**:
  - Register, log in, and maintain authenticated sessions.
  - Password hashing with `bcryptjs` and stateless JWT Bearer authentication.
- **User Functions**:
  - **Browse Events**: View available events with date, time, location, category, and description.
  - **Register for Events**: One-click registration with instant updates to event lists and seat counts.
  - **View Registered Events**: Track registered events, statuses (`Confirmed`, `Cancelled`, `Completed`), and event details.
  - **Cancel Registration**: Cancel any active registration before the event date.
- **Admin Functions**:
  - Create new events (name, description, category, date, time, location, capacity).
  - Update event details and delete events.
  - View and manage registrations for each event, including participant list and total participant count.
- **Responsive UI/UX**:
  - Mobile-friendly navigation drawer, clean dashboard, filterable event grid, and intuitive admin management tables.

### Bonus Features Implemented
- **Participant & Admin Registration**: Users can register either as an event participant (`user`) or an organizer (`admin`).
- **Event Categories & Filtering**: Events support categories (`Conference`, `Seminar`, `Workshop`, `Social Gathering`, `Networking`, `Cultural`, `Sports`, `Other`) with category pills, keyword search, and upcoming-only filtering.
- **On-Screen Event Reminders**: Automated reminder banner and navbar notification bell highlighting registered events starting within the next 48 hours.
- **Event Capacity Tracking**: Live tracking and visual progress bar showing registered count and remaining spots, preventing overbooking.

## Project Structure

```text
EMS/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EventCard.jsx
│   │   │   ├── EventFormModal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RegistrationsModal.jsx
│   │   │   └── ReminderBanner.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Events.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── MyRegistrations.jsx
│   │   │   └── Register.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── eventService.js
│   │   │   └── registrationService.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── seed.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── eventController.js
│   │   └── registrationController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Event.js
│   │   ├── Registration.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── eventRoutes.js
│   │   └── registrationRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── README.md
```

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (local MongoDB Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
# Review or update .env (copied from .env.example)
npm run seed   # Optional: seeds demo admin, user, and sample events
npm run dev    # Starts API server on http://localhost:5000
```

Default seeded accounts (when running `npm run seed`):
- **Admin**: `admin@ems.com` / `password123`
- **Participant**: `user@ems.com` / `password123`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a participant or admin account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Get current authenticated user profile

### Events
- `GET /api/events` — List events (supports `?category=`, `?search=`, `?upcoming=true`)
- `GET /api/events/:id` — Get single event details with capacity stats
- `POST /api/events` — Create event *(Admin)*
- `PUT /api/events/:id` — Update event *(Admin)*
- `DELETE /api/events/:id` — Delete event and its registrations *(Admin)*
- `GET /api/events/:id/registrations` — List event participants and counts *(Admin)*

### Registrations
- `GET /api/registrations/my` — List current user's registrations and 48h reminders *(Auth)*
- `POST /api/registrations/:eventId/register` — Register for an event *(Auth)*
- `PATCH /api/registrations/:id/cancel` — Cancel registration before event date *(Auth)*
- `GET /api/registrations` — List all registrations across events *(Admin)*

## Running Verification

- **Backend unit tests**:
  ```bash
  cd backend
  npm test
  ```
- **Frontend production build**:
  ```bash
  cd frontend
  npm run build
  ```
