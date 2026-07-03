# 🏢 Intelligent Room Booking System

A full-stack room booking application with role-based access, real-time availability checking, conflict detection, and an analytics dashboard.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, React Router, Recharts, Lucide Icons |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL (Neon) |
| Auth | JWT + bcryptjs |
| HTTP Client | Axios |

---

## ✨ Features

### 👤 User
- Register and login with JWT authentication
- Browse available rooms with name, capacity, amenities and priority level
- Filter rooms by name, minimum seats, and time slot availability
- Book a room with a meeting title — conflict detection with `FOR UPDATE` row lock
- On conflict: get suggested next available slots + alternate rooms
- View and cancel upcoming bookings

### 🛡️ Admin
- **Overview dashboard** with stat cards and charts:
  - Bookings over the last 7 days (area chart)
  - Bookings by status (donut chart)
  - Bookings per room (bar chart)
- Create, edit, and delete rooms with amenity tags and priority levels
- View all bookings with pagination and status filter
- Approve or reject pending bookings

### General
- Role-based access control (admin / user)
- Auto-logout on JWT expiry
- Toast notifications
- 404 page

---

## 📁 Project Structure

```
nodejs-project/          ← Backend (root)
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   └── roomController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   └── schema.sql
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── roomRoutes.js
│   └── utils/
│       └── bookingUtils.js
├── seed.js
├── .env.example
└── frontend/            ← Frontend (subfolder)
    ├── src/
    │   ├── components/
    │   │   ├── BookingModal.jsx
    │   │   └── Toast.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   └── NotFound.jsx
    │   └── services/
    │       └── api.js
    └── .env.example
```

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- A [Neon](https://neon.tech) PostgreSQL database (free tier)

### 1. Clone the repo

```bash
git clone https://github.com/your-username/your-repo.git
cd your-repo
```

### 2. Backend setup

```bash
# Install backend dependencies
npm install

# Create your .env file
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=your_secret_key
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

### 3. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Seed the database (optional)

```bash
# From the root directory
npm run seed
```

Creates sample rooms and two accounts:
| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | admin |
| user@example.com | user123 | user |

### 5. Run the app

Terminal 1 — Backend:
```bash
npm start          # or: npm run dev (with nodemon)
```

Terminal 2 — Frontend:
```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 🌐 Deployment

### Backend → [Render](https://render.com)

| Setting | Value |
|---------|-------|
| Root directory | `. ` (repo root) |
| Build command | `npm install` |
| Start command | `npm start` |

Environment variables to set on Render:
```
DATABASE_URL     = your neon connection string
JWT_SECRET       = your secret
NODE_ENV         = production
ALLOWED_ORIGINS  = https://your-app.vercel.app
```

### Frontend → [Vercel](https://vercel.com)

| Setting | Value |
|---------|-------|
| Root directory | `frontend` |
| Framework | Vite |

Environment variable to set on Vercel:
```
VITE_API_URL = https://your-render-app.onrender.com/api
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |

### Rooms
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/rooms` | User |
| POST | `/api/rooms` | Admin |
| PUT | `/api/rooms/:id` | Admin |
| DELETE | `/api/rooms/:id` | Admin |

### Bookings
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/bookings` | User |
| GET | `/api/bookings/my-bookings` | User |
| GET | `/api/bookings/availability` | User |
| PATCH | `/api/bookings/:id/cancel` | User |
| GET | `/api/bookings/all` | Admin |
| GET | `/api/bookings/stats` | Admin |
| PATCH | `/api/bookings/:id/status` | Admin |

---

## 📄 License

MIT
