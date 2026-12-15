# FitPulse - Full-Stack Health & Fitness Platform

FitPulse is a full-stack health and fitness web application built with the MERN stack
(MongoDB, Express, React, Node.js) and Redux Toolkit.

## Features

- **Health Calculators:** BMI, daily calorie and daily step target calculators.
- **Personal Measurement Log:** save body measurements to MongoDB (the BMI is calculated on the server).
- **T-Shirt Store:** training apparel catalog with a shopping cart.
- **Cart & Invoicing:** checkout creates a bill stored in MongoDB.
- **Workout Routines:** routines by muscle group (Upper Body, Lower Body, Cardio).
- **Admin Dashboard:** add, edit and delete workouts and t-shirts; add and view users and measurement
  records; view invoices and mark them paid or pending. Admins cannot edit or delete users, records
  or invoices.
- **Authentication:** login (username or email), registration, password reset message, password change.
- **Edit Profile:** every user (members and admins) can change their username, name, email, phone and
  profile picture. A new username or email needs the current password. The picture is shrunk to
  200×200 in the browser and stored in MongoDB.
- **Live Location Delivery (Google Maps):** at checkout a member chooses *Pick up at the shop* (free) or
  *Deliver to my location*. Delivery follows the member's live location (browser Geolocation API) on a
  Google Map. The server measures the distance to the shop (Haversine formula), charges $1 + $0.50 per km
  (only within 50 km) and saves the location, distance and fee on the bill. Admins see each delivery on a
  map with directions from the shop. An admin sets the shop location from their own device, so no
  coordinates are written in the code.

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React 19, Redux Toolkit, React Router 7, Formik + Yup, Tailwind CSS 4, react-icons, Axios, Vite |
| Backend | Node.js, Express 5, Mongoose 9, bcrypt, dotenv |
| Database | MongoDB Atlas |

## Project Structure

```
client/                 React app (Vite)
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox, Avatar, MapEmbed
  src/App.jsx           The 14 routes: one page = one route
  src/pages/            Public and member pages: Home, Login, Register, ResetPassword,
                        Calculators, Store, Workouts, Profile
  src/pages/admin/      Admin pages: Dashboard, Bills, Users, Tshirts, Workouts, Records
  src/features/         Redux slices: User, Workout, Tshirt, Record, Bill, Cart, Shop, Toast
  src/validations/      Yup schemas used by the Formik forms
  src/utils/format.js   Helpers for dates, invoice numbers, bill item lists and delivery
  src/utils/image.js    Shrinks a chosen profile picture before it is uploaded
  src/utils/location.js The device's real location and the Google Maps links
  src/utils/useLiveLocation.js  Follows the device's location while delivery is chosen
server/                 Express API
  index.js              All API routes (/api/...) and error handling
  models/               Mongoose models with their field rules: Users, Workouts, Tshirts, Records, Bills,
                        Shop (+ Location, used inside Shop and Bills)
  calculations.js       Business logic: BMI, calories, steps, bill totals, delivery distance and fee
  seedData.js           Starter data, inserted once when a collection is empty
  resetDb.js            Empties the collections and reseeds them (npm run seed:reset; keeps the shop location)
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
PORT=3003
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/fitpulse?retryWrites=true&w=majority
```

On first start the server fills an empty database with starter data.
To start again from clean starter data at any time:

```bash
cd server
npm run seed:reset
```

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

The app runs on `http://localhost:5173`. During development Vite forwards every `/api` request to
the server on port 3003.

### 3. Shop location (needed for delivery)

Delivery is off until the shop has a location. Sign in as `admin`, open the dashboard and press
**Set shop location to where I am now** (allow location when the browser asks). `npm run seed:reset`
keeps the shop location. Browsers only share location on `https://` pages or on `localhost`, so the
public deploy must use https. The Google Maps embeds and links need no API key.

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
