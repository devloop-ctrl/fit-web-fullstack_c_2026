# FitPulse - Full-Stack Health & Fitness Platform

FitPulse is a full-stack health and fitness web application built with the MERN stack
(MongoDB, Express, React, Node.js) and Redux Toolkit.

## Features

- **Authentication (`/login`, `/register`):** Email + password login with `bcrypt` hashing, normalized email (`.trim().toLowerCase()`), unique email registration, and 8-digit Omani phone validation (`7` or `9` prefix).
- **Health Calculators (`/calculators`):** Client-side BMI, calorie (radio buttons + extra calories checkbox), and daily step calculation on clicking **Calculate BMI**, with insert, view, and delete measurement records linked to the user's email.
- **T-Shirt Store & Cart (`/store`, `/cart`):** Training apparel catalog with navbar search, client-side Highest/Lowest Price sort, client-side shopping cart, and checkout that reduces stock and generates a date-based unique `billId`.
- **Bills Page (`/bills` & `/admin/bills`):** Dedicated `Bill.jsx` page where normal users see only their own bills by email, and admins see all customer invoices.
- **Nearby Gyms Map (`/map`):** Client-side Google Maps Embed using browser Geolocation (`navigator.geolocation.getCurrentPosition`) to find and display the 2 nearest real gyms, with UTAS - Muscat (`23.58024, 58.424993`) as fallback when geolocation is denied/unavailable.
- **Profile (`/profile`):** Read-only profile view that unlocks `Username` and `Phone` when clicking **Edit Profile** (`Email` remains read-only), plus **Renew Password** with `bcrypt` old-password verification.
- **Admin Panel (`/admin/bills`, `/admin/users`, `/admin/tshirts`, `/admin/records`):** Redirects directly to `/admin/bills` after admin login; full CRUD for T-shirts (`Title`, `Price`, `Stock`, `Photo URL`) and read-only views for bills, users, and records.
- **About the Developers (`/about`):** Team members, roles, external libraries/services, references, and AI tools used.

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React 19, Redux Toolkit, React Router 7, Formik + Yup, Tailwind CSS 4, react-icons, Axios, Vite, Vitest + React Testing Library |
| Backend | Node.js, Express 5, Mongoose 9, bcrypt, dotenv |
| Database | MongoDB Atlas |

## Project Structure

```
client/                       React app (Vite)
  src/App.jsx                 Routes (public, member, and admin)
  src/store.js                Redux Toolkit store
  src/components/             Header, Footer, Home, About, Login, Registration,
                              Calculators, Store, Cart, Bill, Map, Profile, Avatar
  src/components/admin/       Admin pages: Bills, Users, Tshirts, Records
  src/components/__test__/    Vitest + React Testing Library tests (Login, Registration)
  src/features/               Redux Toolkit slices: UserSlice, FitnessSlice, StoreSlice
  src/validations/            Yup schemas (Login, Registration, Profile, ChangePassword)
server/                       Express API
  index.js                    REST API routes using Mongoose CRUD & query chaining
  models/                     Mongoose models: Users, Tshirts, Records, Bills
docker-compose.yml            Multi-container build & run (server on 3005, client on 8080)
```

## Setup & Run (Local)

> **IMPORTANT:** Never commit `.env` files or database credentials.

### 1. Backend (`http://localhost:3002`)

```bash
cd server
cp .env.example .env      # add your MONGODB_URI
npm install
npm run dev
```

### 2. Frontend (`http://localhost:5173`)

```bash
cd client
cp .env.example .env      # sets VITE_API_URL=http://localhost:3002
npm install
npm run dev
```

### 3. Automated Tests (4 Tests)

```bash
cd client
npm run test:run
```

Runs the Vitest + React Testing Library suite (4 tests: 2 in `Login.test.jsx`, 2 in `Registration.test.jsx`).

### 4. Docker Build & Run

Ensure Docker Desktop is running and `server/.env` has a valid `MONGODB_URI`, then run from the project root:

```bash
docker compose up --build -d
```

- Frontend (Nginx): `http://localhost:8080`
- Backend API: `http://localhost:3005`
(Uses separate host ports so Docker and local `npm run dev` on `5173`/`3002` can run at the same time.)
