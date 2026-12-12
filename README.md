# LibraFlow — Smart Library Management System

A full-stack, production-style **Smart Library Management System** built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

- **Live App:** https://library-management-system-ehpz.netlify.app
- **Live API Health Check:** https://libraflow-api.onrender.com/api/health

---

## Features

- **Role-Based Portals (JWT + bcrypt):**
  - **Admin (`/admin`):** Full analytics dashboard (Recharts), Book & Category CRUD, Student & Librarian account management, Borrow transactions, Reservations, Overdue & Fine management, Borrowing reports, and System Activity Logs.
  - **Librarian (`/librarian`):** Circulation desk dashboard, Book search, Issue & Return workflow, QR Code Scanner (webcam, QR image upload, or token lookup), Reservation queue management, Fine collection, and Borrowing reports.
  - **Student (`/student`):** Self-registration, Personal dashboard, Catalog search (title, author, ISBN, category), Book details & QR preview, Unavailable book reservation queue, Borrowing history & deadlines, Fine breakdown, Notification center, and Profile management.
- **Automated Library Policy Engine:**
  - Maximum **3 active borrowed books** per student.
  - **14-day** default borrowing period with automatic due-date calculation.
  - Prevents duplicate active borrows and issuing unavailable books.
  - Automatic overdue detection and late fee calculation at **₹5 per day**.
  - FIFO reservation waiting queue with automatic notifications when a returned book becomes available.
- **QR Code Integration:**
  - Unique QR token generated for every book with downloadable PNG label.
  - Live camera QR scanner, QR image file upload, and manual token/ISBN lookup supporting direct issue and return.
- **Notifications & Optional Email Alerts:**
  - In-app notification center for book issues, returns, upcoming due reminders (within 2 days), overdue alerts, reservation availability, and fine receipts.
  - Configurable SMTP email delivery via `nodemailer` environment variables.

---

## Project Structure

```text
library-management-system/
  frontend/
    src/
      assets/
      components/
      context/
      hooks/
      layouts/
      pages/
      services/
  backend/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    utils/
    server.js
  README.md
  .gitignore
```

---

## Setup & Local Execution

### Prerequisites
- **Node.js** v18+ (tested on v20)
- **MongoDB** Community Server (v7.0+) or MongoDB Atlas URI

### 1. Configure Backend
```bash
cd backend
cp .env.example .env
# Edit .env and verify MONGO_URI, JWT_SECRET, ADMIN_SETUP_KEY, and optional SMTP_* values
npm install
```

### 2. Seed Demo Data (Recommended for Demo)
```bash
cd backend
npm run seed
```
This populates categories, 10 books with QR codes, sample transactions (active, returned, overdue), fines, reservations, notifications, and demo accounts:
- **Admin:** `admin@library.edu` / `Password@123`
- **Librarian:** `librarian@library.edu` / `Password@123`
- **Student:** `student@library.edu` / `Password@123`

#### Creating the First Admin Account Without Demo Seed
If you want to start with a clean database and create only your first Admin account securely:
- **Option A (CLI):** `cd backend && npm run create-admin`
- **Option B (Web UI):** Start the app and visit `/setup-admin` (uses `ADMIN_SETUP_KEY` from `backend/.env`; locked automatically once an admin exists).

### 3. Start Backend Server
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

### 4. Configure & Start Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
# Runs on http://localhost:5173
```

---

## Key API Endpoints

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Login, student registration, first-admin setup, profile & password |
| `/api/users` | Admin user/staff CRUD & librarian student lookup |
| `/api/books` | Catalog CRUD, search/filtering, and QR code resolution |
| `/api/categories` | Category CRUD |
| `/api/borrow` | Issue, return, QR actions, active loans, overdue sync |
| `/api/reservations` | Waiting queue reservations, notify, fulfill, cancel |
| `/api/fines` | Overdue fine tracking, mark paid, waive |
| `/api/notifications` | In-app notification center |
| `/api/reports` | Role dashboards, borrowing reports, activity logs |


---

## Live Links

- **Frontend (React):** https://library-management-system-ehpz.netlify.app
- **Backend API (Express):** https://libraflow-api.onrender.com (Health check: https://libraflow-api.onrender.com/api/health)
- **Portfolio:** https://sujatha439.github.io/portfolio/

---

## Attribution

Made by me while learning “Full-Stack Web Developer: Zero to Job-Ready” with TTA Africa · [ttaafrica.com](https://ttaafrica.com)

---

## Deployment Guide (MongoDB Atlas + Render + Vercel)

### 1. Database (MongoDB Atlas)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for Render).
3. Copy the connection string for `MONGO_URI`.

### 2. Backend (Render)
1. Create a **Web Service** pointing to this repo with **Root Directory** `backend`.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Set **Environment Variables**:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<long-random-secret>`
   - `CLIENT_URL=<your-vercel-frontend-url>`
   - `ADMIN_SETUP_KEY=<your-admin-setup-key>`

### 3. Frontend (Vercel)
1. Import this repo on [Vercel](https://vercel.com) with **Root Directory** `frontend`.
2. **Build Command:** `npm run build` | **Output Directory:** `dist`
3. Set **Environment Variable**:
   - `VITE_API_URL=<your-render-backend-url>/api`
4. `frontend/vercel.json` is included so client-side routes work on refresh without 404 errors.
