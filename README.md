# FitPulse - Full-Stack Health & Fitness Platform

FitPulse is a full-stack health and fitness web application built with the MERN stack
(MongoDB, Express, React, Node.js) and Redux Toolkit.

## Features

- **Health Calculators:** BMI, daily calorie and daily step target calculators.
- **Personal Measurement Log:** save body measurements to MongoDB (the BMI is calculated on the server).
- **T-Shirt Store:** training apparel catalog with a shopping cart.
- **Cart & Invoicing:** checkout creates a bill stored in MongoDB.
- **Workout Routines:** routines by muscle group (Upper Body, Lower Body, Cardio).
- **Admin Dashboard:** manage invoices, users, workouts, t-shirts and measurement records.
- **Authentication:** login (username or email), registration, password reset message, password change.
- **Edit Profile:** every user (members and admins) can change their username, name, email, phone and
  profile picture. A new username or email needs the current password. The picture is shrunk to
  200×200 in the browser and stored in MongoDB.

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React 19, Redux Toolkit, React Router 7, Formik + Yup, Tailwind CSS 4, react-icons, Axios, Vite |
| Backend | Node.js, Express 5, Mongoose 9, bcrypt, dotenv |
| Database | MongoDB Atlas |

## Project Structure

```
client/                 React app (Vite)
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox, Avatar
  src/pages/            One file per screen (*Member.jsx, *Admin.jsx, Login, Register, Profile, ...)
  src/features/         Redux slices: User, Workout, Tshirt, Record, Bill, Cart, Toast
  src/validations/      Yup schemas used by the Formik forms
  src/utils/format.js   Helpers for dates, invoice numbers and bill item lists
  src/utils/image.js    Shrinks a chosen profile picture before it is uploaded
server/                 Express API
  index.js              All API routes (/api/...) and error handling
  models/               Mongoose models with their field rules: Users, Workouts, Tshirts, Records, Bills
  calculations.js       Business logic: BMI, calories, steps, bill totals
  seedData.js           Starter data, inserted once when a collection is empty
  resetDb.js            Empties the collections and reseeds them (npm run seed:reset)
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

## Starter Accounts

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin |
| `alexsmith` | `password123` | Member |
| `sarajones` | `password123` | Trainer |
| `omarali` | `password123` | Member |
| `lailasaid` | `password123` | Member |
