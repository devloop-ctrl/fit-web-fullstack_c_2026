# FitPulse - Full-Stack Health & Fitness Platform

FitPulse is a full-stack health and fitness web application built with the MERN stack
(MongoDB, Express, React, Node.js) and Redux Toolkit.

## Features

- **Health Calculators:** BMI, daily calorie and daily step target calculators.
- **Personal Measurement Log:** save body measurements to MongoDB (BMI, calories, and step targets are calculated on the server).
- **T-Shirt Store:** training apparel catalog with navbar search and a shopping cart.
- **Cart & Invoicing:** checkout validates availability and stock on the server, reduces inventory, and creates a bill stored in MongoDB.
- **Workout Routines:** routines by muscle group (Upper Body, Lower Body, Cardio) with navbar search and saved member workout plans.
- **Admin Dashboard:** full CRUD for workouts and t-shirts; view/add/delete measurement records; read-only views for users and invoices (with navbar search on invoices); and **Admin Insights** (`/admin/insights`) for generating user/bill/country snapshots.
- **Authentication:** email-only login, registration, old-password verification, and password renewal.
- **Edit Profile & Live Location (LBS):** members and admins can update their username, full name, and phone, and optionally enable live location sharing via the browser Geolocation API. Real GPS coordinates are reverse-geocoded to a country via OpenStreetMap Nominatim, displayed on an embedded Google Map (`MapEmbed`), and saved to MongoDB.
- **About the Developers (`/about`):** in-app documentation listing team members, roles, external libraries/services, references, and AI tools used.

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React 19, Redux Toolkit, React Router 7, Formik + Yup, Tailwind CSS 4, react-icons, Axios, Vite, Vitest + React Testing Library |
| Backend | Node.js, Express 5, Mongoose 9, bcrypt, dotenv |
| Database | MongoDB Atlas |

## Project Structure

```
client/                       React app (Vite)
  src/App.jsx                 Routes (public, member, and admin including /about and /admin/insights)
  src/store.js                Redux Toolkit store configuration
  src/components/             Header, Footer, Home, About, Login, Registration, Calculators,
                              Store, Cart, Workouts, Profile, Avatar, MapEmbed
  src/components/admin/       Admin pages: Dashboard, Bills, Users, Tshirts, Workouts, Records, Insights
  src/components/__test__/    Vitest + React Testing Library automated test suites
  src/features/               Redux Toolkit slices: UserSlice, FitnessSlice, StoreSlice
  src/validations/            Yup schemas used by Formik forms
  src/utils/location.js       Browser Geolocation API, Nominatim reverse geocoding, and Google Maps embed URL
server/                       Express API
  index.js                    All REST API routes (/api/...), server-side validation, business logic, and error handling
  models/                     Mongoose models: Users, Workouts, Tshirts, Records, Bills, AdminInsight (+ Location sub-schema)
docker-compose.yml            Multi-container build & run configuration (server + client)
```

## Setup

> **IMPORTANT:** Never commit `.env` files or API secrets to version control.

### 1. Backend

```bash
cd server
cp .env.example .env      # then put your MongoDB Atlas connection string in .env
npm install
npm run dev
```

`server/.env`:
```env
PORT=3002
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/fitpulse?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

### 2. Frontend

```bash
cd client
cp .env.example .env      # sets VITE_API_URL=http://localhost:3002
npm install
npm run dev
```

The app runs on `http://localhost:5173`. During development Vite forwards `/api` requests to
the server on port `3002`.

### 3. Automated Tests

```bash
cd client
npm run test:run
```

Runs the Vitest + React Testing Library test suite (`Calculators`, `Login`, `Registration`, and `Profile`).

### 4. Docker Build & Run

Ensure `server/.env` contains a valid `MONGODB_URI`, then run from the repository root:

```bash
docker compose up --build
```

- Frontend (Nginx): `http://localhost:5173`
- Backend API: `http://localhost:3002`

### 5. Profile Location (LBS)

Sign in, open **Profile**, and enable **Show my location map & country next to my username** (allow
location permission when the browser prompts). Browsers only share location on `https://` pages or
`localhost`, so public deployments must use HTTPS. Google Maps embeds and OpenStreetMap Nominatim
reverse geocoding require no API key.

## Starter Accounts

Every user has a **User ID** (U-101, U-102, ...), the users' primary key. The server gives each new
user the next one, and no page can change it.

| User ID | Username | Password | Role |
|---|---|---|---|
| U-105 | `admin` | `admin123` | Admin |
| U-101 | `alexsmith` | `password123` | Member |
| U-102 | `sarajones` | `password123` | Trainer |
| U-103 | `omarali` | `password123` | Member |
| U-104 | `lailasaid` | `password123` | Member |
