# FitPulse (`fit-web`) — Full-Stack MERN Fitness Platform

FitPulse is a full-stack **MERN** (MongoDB, Express, React, Node.js) fitness management web application built with **Redux Toolkit**, **React Router**, **Formik + Yup**, **Mongoose**, **bcrypt**, **Vitest**, and **Docker**.

- **Live Frontend (Render):** https://fit-web-front-end.onrender.com/
- **Live Backend (Render):** https://fit-web-fullstack-backend.onrender.com/

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC):**
  - Email + password login with `bcrypt` password hashing.
  - Registration with Formik + Yup validation (letters-only username, unique email, 8-digit Omani phone starting with `7` or `9`, password confirmation).
  - Strict role separation between `member` and `admin`.
- **Health Calculators & Measurement History:**
  - Server-side BMI, daily calorie target, and daily step calculations (`POST /api/records`, `PUT /api/records/:id`).
  - Full CRUD for a member's own measurement history.
- **Workout Management:**
  - Admins can add, edit inline, and delete workouts.
  - Members can check/uncheck workouts with immediate database persistence and view their selected workouts table.
- **T-Shirt Store, Shopping Cart & Bills:**
  - Keyword search in the Navbar, client-side price sorting (Highest / Lowest), unlimited cart quantities (`-` stops at `1`, `Remove` deletes).
  - Checkout generates a bill with default status `"not checked"`.
  - Admins can mark `"not checked"` bills as `"paid"` or delete `"not checked"` bills; `"paid"` bills are locked.
- **Real-Location Nearby Gyms Map:**
  - Uses `navigator.geolocation.getCurrentPosition(...)` on button click (no hard-coded coordinates) with Google Maps Embed and nearby gym lookup.
- **Profile & Password Renewal:**
  - Separate read-only Profile and Edit Profile pages for both Members and Admins, plus a dedicated Reset Password page with old-password verification.
- **Automated Testing & Containerization:**
  - Vitest + React Testing Library automated tests for Login and Registration.
  - Multi-stage Dockerfiles and `docker-compose.yml` for one-command deployment.

---

## Pages Overview

### Public Pages
| Route | Component | Description |
|---|---|---|
| `/` | `Home.jsx` | Landing page with Sign In, Register, and About links |
| `/login` | `Login.jsx` | Email & password login |
| `/register` | `Registration.jsx` | New member account registration |
| `/about` | `About.jsx` | About the project, developers, libraries, and AI tools |

### Member Pages (`role: "member"`)
| Route | Component | Description |
|---|---|---|
| `/calculators` | `Calculators.jsx` | BMI, Calorie & Step calculator + personal history (Create, Read, Update, Delete) |
| `/store` | `Store.jsx` | T-shirt catalog with navbar search, price sort, and Add to Cart |
| `/cart` | `Cart.jsx` | Shopping cart (`+` / `-` / `Remove`) and order checkout |
| `/bills` | `Bill.jsx` | Member's own bills |
| `/map` | `Map.jsx` | Real-location map and nearby gyms finder |
| `/workouts` | `Workouts.jsx` | Select workouts with checkboxes + My Selected Workouts table |
| `/profile` | `Profile.jsx` | Read-only member profile |
| `/edit-profile` | `EditProfile.jsx` | Edit member username and phone |
| `/reset-password` | `Resetpassword.jsx` | Verify old password and set a new password |

### Admin Pages (`role: "admin"`)
| Route | Component | Description |
|---|---|---|
| `/admin/bills` | `admin/Bills.jsx` | View all bills, search by email, Mark Paid or Delete `"not checked"` bills |
| `/admin/users` | `admin/Users.jsx` | Read-only table of all registered users |
| `/admin/tshirts` | `admin/Tshirts.jsx` | Full CRUD for store t-shirts (with title & price validation) |
| `/admin/records` | `admin/Records.jsx` | Read-only table of all member measurement records |
| `/admin/workouts/add` | `admin/adminworkoutAdd.jsx` | Add a new workout (letters-only validation) |
| `/admin/workouts/update` | `admin/adminworkoutUpdate.jsx` | Edit workout names inline |
| `/admin/workouts/delete` | `admin/adminworkoutDelete.jsx` | Delete workouts |
| `/admin/profile` | `admin/AdminProfile.jsx` | Read-only admin profile |
| `/admin/edit-profile` | `admin/AdminEditProfile.jsx` | Edit admin username and phone |

---

## Environment Setup

Copy the example environment files and fill in your values:

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

- `server/.env` requires `MONGODB_URI` and `PORT` (default `3002`).
- `client/.env` requires `VITE_API_URL` (default `http://localhost:3002`).

---

## How to Run the Project

### 1. Run Locally (Terminal)

**Step 1 — Start the Backend (Terminal 1):**
```bash
cd server
npm install
npm run dev
```
Backend runs on `http://localhost:3002`.

*(Optional) Seed the database with 5 clean documents per collection:*
```bash
cd server
node seed.js
```

**Step 2 — Start the Frontend (Terminal 2):**
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

### 2. Run Automated Tests (Client)

```bash
cd client
npm test
```
Or run once without watch mode:
```bash
cd client
npm run test:run
```

---

### 3. Run with Docker

Make sure **Docker Desktop** is running, then from the project root:

```bash
docker compose up --build -d
```

- **Docker Frontend:** `http://localhost:8080`
- **Docker Backend:** `http://localhost:3005`

To stop the containers:
```bash
docker compose down
```

---

## Default Seeded Test Accounts (`node server/seed.js`)

| Role | Email | Password |
|---|---|---|
| `admin` | `admin@fitpulse.com` | `Admin123` |
| `member` | `alwarith@fitpulse.com` | `Member123` |
| `member` | `ali@fitpulse.com` | `Member123` |
| `member` | `sara@fitpulse.com` | `Member123` |
| `member` | `omar@fitpulse.com` | `Member123` |
