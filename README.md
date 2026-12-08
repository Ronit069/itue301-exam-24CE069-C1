# MediSlot — Clinic Appointment Booking System (Set B)

MediSlot is a full-stack clinic appointment booking web application built with React (Vite), Express.js, and MongoDB (Mongoose). Patients can register, log in, view available doctors with dynamically calculated consultation fees (20% discount for video visits), book non-overlapping time slots, filter appointments, and cancel booked visits. Doctors can toggle availability and advance appointment status through the clinic workflow (`booked → checked-in → in-consultation → completed`).

---

## Project Structure

```text
├── backend/
│   ├── controllers/        # Auth, Doctor, and Appointment handlers
│   ├── events/             # Custom Node.js EventEmitter instance
│   ├── listeners/          # Async reminder listener (2s simulated SMS)
│   ├── middleware/         # requestLogger, authGuard, authorize, validateAppointment
│   ├── models/             # Mongoose schemas: User, Doctor, Appointment
│   ├── routes/             # /api/v1/auth, /api/v1/doctors, /api/v1/appointments
│   ├── scripts/seed.js     # Seeds 4 doctors (1 unavailable) + doctor & patient accounts
│   ├── utils/              # Shared node-cache & UTC date helpers
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/     # AppointmentCard, NavBar, ProtectedRoute
    │   ├── context/        # AuthContext ({ user, token, role, login, logout })
    │   ├── pages/          # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
    │   ├── App.jsx         # Routes + React.lazy/Suspense for DoctorPanel
    │   ├── main.jsx
    │   └── styles.css
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## MongoDB Setup & Environment Variables

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/medislot`) or use your MongoDB Atlas connection string.
2. Copy the environment templates and fill in your values (never commit `.env`):
   - `backend/.env` (from `backend/.env.example`):
     - `PORT=5000`
     - `MONGO_URI=mongodb://127.0.0.1:27017/medislot`
     - `JWT_SECRET=<your-secret>`
   - `frontend/.env` (from `frontend/.env.example`):
     - `VITE_API_URL=http://localhost:5000`

---

## Setup, Seed & Run Instructions

### 1. Backend
```bash
cd backend
npm install
npm run seed
npm start        # or: node server.js
```
`npm run seed` creates:
- 4 doctors (including `Dr. Neha Verma` with `isAvailable: false`)
- Doctor login: `doctor@medislot.com` / `doctor123` (`role: "doctor"` set directly in MongoDB)
- Sample patient login: `patient@medislot.com` / `patient123` (`role: "patient"`)

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Richardson Maturity Model

This API reaches **Level 2** of the Richardson Maturity Model because it models distinct resources under `/api/v1/doctors`, `/api/v1/appointments`, and `/api/v1/auth` and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) together with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed hypermedia (HATEOAS) navigation links.

---

## Bundle Size Measurement (Task 2)

Measured using `npm run build` (`vite v5.4.21`) before and after switching `DoctorPanel` to `React.lazy` + `Suspense`:

| Build Mode | Main JS Bundle File | Main Bundle Size (Raw / Gzip) | Separate `DoctorPanel` Chunk |
| --- | --- | --- | --- |
| Before lazy loading (eager import) | `dist/assets/index-CkYNzFBO.js` | `177.67 kB` (`57.21 kB` gzip) | None |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-Ch-KDSjP.js` | `177.57 kB` (`57.42 kB` gzip) | `dist/assets/DoctorPanel-DgjrV7Kv.js` (`2.12 kB` / `1.02 kB` gzip) |

---

## Cache Response-Time Evidence (Task 5)

Measured against `GET http://localhost:5000/api/v1/doctors` (`node-cache`, 60s TTL, cache key `doctors:all`, invalidated via `PATCH /api/v1/doctors/:id`):

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `17.83 ms` | `1.08 ms` |
| 2 | `2.95 ms` | `1.05 ms` |
| 3 | `2.88 ms` | `1.06 ms` |
| **Average** | **`7.89 ms`** | **`1.06 ms`** |

**Interpretation:** Cache `HIT` responses average `1.06 ms` compared to `7.89 ms` for `MISS` (~7.4× faster) because serving the doctor list from in-memory `node-cache` avoids MongoDB query round-trips and Mongoose/BSON deserialization.

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 instances breaks our current design because `node-cache` lives in each instance's private RAM (causing stale reads when another instance invalidates `doctors:all`), the in-process `EventEmitter` drops pending 2-second reminders on crash and cannot share background work across instances, and the `findOne` slot-clash check has a race condition where two concurrent bookings on different instances both pass before either writes. To fix this, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a durable external **message queue** (e.g., BullMQ/RabbitMQ), and enforce slot uniqueness at the database layer using a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status !== 'cancelled'` (or a MongoDB transaction). Moving caching, async job state, and concurrency locks out of Node.js memory into shared infrastructure achieves **stateless service design**, allowing any load-balanced instance to serve any request interchangeably.
