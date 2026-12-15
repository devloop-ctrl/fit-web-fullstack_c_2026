# Part A — Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restructure FitPulse to follow the lecturer's PostIT patterns (per-collection Redux slices, MongoDB `_id`, Formik + Yup, react-icons, PascalCase files) while keeping FitPulse's REST API, `.env` secrets, status codes and deployment setup — with no change in features.

**Architecture:** Backend stays one `server/index.js` plus `models/`; models switch to `_id`, and records/bills link to users by `userId` (ObjectId). Frontend replaces the generic `FitnessSlice` with one slice per collection; each page loads its own data in `useEffect`. Tailwind moves from the CDN script to the npm Vite plugin.

**Tech Stack:** Node 26, Express 5.3, Mongoose 9.11, bcrypt 6 · React 19, Redux Toolkit 2.13, React Router 7, Formik 2.4, Yup 1.7, react-icons 5.7 (`react-icons/fa`), Tailwind CSS 4.3.5 + `@tailwindcss/vite`, Vite 8.

**Spec:** `docs/design/2026-12-03-part-a-alignment.md`

---

## Ground rules

- All commands run in **Git Bash from the repo root** (`fit-web-fullstack_c_2026/`) unless a step says otherwise.
- Use `npm exec` / `npm run`, **not `npx`**: this PC has an old `npx` in `%APPDATA%\npm` that crashes.
- There is no automated test framework yet (the four React tests are a later part). Each task is verified with `npm run build` / `npm run lint`, `curl` calls against the API, and a browser click-through.
- Never open or print `server/.env` (it holds the Atlas password). It already exists with `PORT = 3003`.
- Commit at the end of each task. Every commit message ends with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- Seed accounts after Task 2: `admin` / `admin123` (Admin), `alexsmith` / `password123` (Member), `sarajones` / `password123` (Trainer).

## Running the app for browser checks

Create `.claude/launch.json` in the repo root (local only — Step 1.4 excludes it from git):

```json
{
  "version": "0.0.1",
  "configurations": [
    { "name": "fitpulse-server", "runtimeExecutable": "npm", "runtimeArgs": ["--prefix", "server", "start"], "port": 3003 },
    { "name": "fitpulse-client", "runtimeExecutable": "npm", "runtimeArgs": ["--prefix", "client", "run", "dev"], "port": 5173 }
  ]
}
```

Start them with the browser pane's `preview_start` (`fitpulse-server`, then `fitpulse-client`), or in two terminals with `npm --prefix server start` and `npm --prefix client run dev`. The app is at `http://localhost:5173`.

## File map

| File | Task | Responsibility |
|---|---|---|
| `server/models/Users.js` (was `User.js`) | 2 | `UserModel` |
| `server/models/Workouts.js` (was `Workout.js`) | 2 | `WorkoutModel` |
| `server/models/Tshirts.js` (was `Tshirt.js`) | 2 | `TshirtModel` |
| `server/models/Records.js` (was `Record.js`) | 2 | `RecordModel`, `userId` → Users |
| `server/models/Bills.js` (was `Bill.js`) | 2 | `BillModel`, `userId` → Users |
| `server/seedData.js` | 2 | Seed users first, link records/bills by `_id` |
| `server/index.js` | 2 | Routes use `_id`, `publicUser()`, password min 6 |
| `server/.env.example` | 2 | `PORT=3003` |
| `client/vite.config.js`, `client/index.html`, `client/src/index.css` | 3, 11 | Tailwind via npm; FA CDN removed in 11 |
| `client/src/pages/*.jsx` | 4 | Renamed to PascalCase |
| `client/src/features/ToastSlice.js` | 5 | Toast messages |
| `client/src/components/ToastContainer.jsx` | 5 | Reads `state.toast` |
| `client/src/components/ErrorBox.jsx` | 6 | Red error message box (like reactstrap `<Alert>`) |
| `client/src/features/UserSlice.js` | 6 | Auth + admin users list + status flags |
| `client/src/validations/{Login,Register,ResetPassword}Validation.js` | 6 | Yup schemas |
| `client/src/validations/ChangePasswordValidation.js` | 10 | Yup schema |
| `client/src/features/WorkoutSlice.js` | 7 | Workouts CRUD + category filter |
| `client/src/features/TshirtSlice.js` | 8 | T-shirts CRUD |
| `client/src/features/CartSlice.js` | 8 | Cart with `_id`, new storage key, clears on logout |
| `client/src/features/RecordSlice.js` | 9 | Records C/R/D |
| `client/src/features/BillSlice.js` | 10 | Bills read + new bill on checkout |
| `client/src/features/FitnessSlice.js` | 5, 11 | Toasts removed in 5; file deleted in 11 |
| `client/src/store.js` | 5, 7, 8, 9, 10, 11 | Adds each new slice |
| `client/src/App.jsx` | 4, 6 | Imports renamed; `fetchData` removed |
| `README.md` | 12 | Updated setup, accounts, structure |

---

### Task 1: Baseline and database check

**Files:** none changed (local `.git/info/exclude` and `.claude/launch.json` only)

- [ ] **Step 1.1: Confirm branch and clean tree**

Run: `git status --short --branch`
Expected: `## refactor/align-structure` and no other lines.

- [ ] **Step 1.2: Install dependencies**

Run: `npm --prefix server ci && npm --prefix client ci`
Expected: both end with `added N packages`. (A warning that bcrypt's install script was skipped is fine — bcrypt 6 ships prebuilt binaries.)

- [ ] **Step 1.3: Baseline client build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: `✓ built in …` and lint prints no problems.

- [ ] **Step 1.4: Keep launch.json out of git**

```bash
grep -qxF '.claude/' .git/info/exclude || echo '.claude/' >> .git/info/exclude
mkdir -p .claude
```
Then create `.claude/launch.json` with the content from "Running the app for browser checks" above.
Run: `git status --short`
Expected: no output (`.claude/` is ignored).

- [ ] **Step 1.5: Check the database (read-only)**

Run from `server/`:
```bash
cd server && node --input-type=module -e "
import dns from 'node:dns'; import 'dotenv/config'; import mongoose from 'mongoose';
dns.setServers(['8.8.8.8', '8.8.4.4']);
await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
console.log('database:', db.databaseName);
for (const c of await db.listCollections().toArray()) console.log(' ', c.name, await db.collection(c.name).countDocuments());
await mongoose.disconnect();
"; cd ..
```
Expected: `database: <new name>` and no collections listed. If any of `Users`, `Workouts`, `Tshirts`, `Records`, `Bills` (capitalised) already exist, **stop and ask the user** before continuing. Lower-case collections (`users`, `workouts`, …) from the old code are harmless: the new models use capitalised names, so they are simply ignored.

No commit for this task.

---

### Task 2: Server — models renamed, MongoDB `_id`, records/bills linked by `userId`

**Files:**
- Rename + rewrite: `server/models/User.js` → `Users.js`, `Workout.js` → `Workouts.js`, `Tshirt.js` → `Tshirts.js`, `Record.js` → `Records.js`, `Bill.js` → `Bills.js`
- Rewrite: `server/seedData.js`, `server/index.js`
- Modify: `server/.env.example`

- [ ] **Step 2.1: Rename the model files with git**

```bash
git mv server/models/User.js server/models/Users.js
git mv server/models/Workout.js server/models/Workouts.js
git mv server/models/Tshirt.js server/models/Tshirts.js
git mv server/models/Record.js server/models/Records.js
git mv server/models/Bill.js server/models/Bills.js
```

- [ ] **Step 2.2: Write `server/models/Users.js`**

```js
import mongoose from 'mongoose';

// Users: everyone who can sign in (members, trainers and admins)
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  name: { type: String, default: '' },
  email: { type: String, required: true, unique: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'Member', enum: ['Member', 'Trainer', 'Admin'] },
  password: { type: String, required: true }
}, {
  timestamps: true
});

const UserModel = mongoose.model('Users', UserSchema, 'Users');
export default UserModel;
```

- [ ] **Step 2.3: Write `server/models/Workouts.js`**

```js
import mongoose from 'mongoose';

// Workouts: exercise routines shown to members
const WorkoutSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true, enum: ['Upper Body', 'Lower Body', 'Cardio'] },
  difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
  duration: { type: String, default: '45 mins' },
  exercises: { type: String, required: true }
}, {
  timestamps: true
});

const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'Workouts');
export default WorkoutModel;
```

- [ ] **Step 2.4: Write `server/models/Tshirts.js`**

```js
import mongoose from 'mongoose';

// Tshirts: training shirts sold in the store
const TshirtSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true, default: 0 },
  stock: { type: Number, required: true, default: 0 },
  color: { type: String, default: 'Black' },
  image: { type: String, default: '' },
  desc: { type: String, default: '' }
}, {
  timestamps: true
});

const TshirtModel = mongoose.model('Tshirts', TshirtSchema, 'Tshirts');
export default TshirtModel;
```

- [ ] **Step 2.5: Write `server/models/Records.js`**

```js
import mongoose from 'mongoose';

// Records: one saved set of body measurements.
// userId points to the member who owns the record (a link to the Users collection).
const RecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  height: { type: Number, required: true },
  weight: { type: Number, required: true },
  bmi: { type: Number, required: true },
  calories: { type: Number, required: true },
  steps: { type: Number, required: true },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] }
}, {
  timestamps: true
});

const RecordModel = mongoose.model('Records', RecordSchema, 'Records');
export default RecordModel;
```

- [ ] **Step 2.6: Write `server/models/Bills.js`**

```js
import mongoose from 'mongoose';

// Bills: an invoice created when a member checks out.
// userId links the bill to its owner. customerName and email are a copy of the
// buyer's details at the time of purchase (an invoice should not change later).
const BillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  customerName: { type: String, required: true },
  email: { type: String, default: '' },
  items: { type: String, required: true },
  total: { type: Number, required: true, default: 0 },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] },
  status: { type: String, default: 'Paid', enum: ['Paid', 'Pending'] }
}, {
  timestamps: true
});

const BillModel = mongoose.model('Bills', BillSchema, 'Bills');
export default BillModel;
```

- [ ] **Step 2.7: Write `server/seedData.js`**

```js
// ============================================================
// seedData: starter data inserted ONCE when a collection is empty.
// Users are inserted first, so records and bills can point to their real _id.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import bcrypt from 'bcrypt';
import UserModel from './models/Users.js';
import BillModel from './models/Bills.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';

// ------------------------------------------------------------
// 2. Starter data
// ------------------------------------------------------------
const INITIAL_USERS = [
  { username: 'alexsmith', name: 'Alex Smith', email: 'alex@fitpulse.io', phone: '+1 415 555 2671', role: 'Member', password: 'password123' },
  { username: 'sarajones', name: 'Sara Jones', email: 'sara@fitpulse.io', phone: '+1 415 555 8923', role: 'Trainer', password: 'password123' },
  { username: 'admin', name: 'System Admin', email: 'admin@fitpulse.io', phone: '+1 415 555 0000', role: 'Admin', password: 'admin123' }
];

const INITIAL_WORKOUTS = [
  { title: 'Chest & Arms Split', category: 'Upper Body', difficulty: 'Medium', duration: '45 mins', exercises: 'Bench Press 3x10, Incline Dumbbell Press 3x12, Push-ups 3x15, Bicep Curls 3x12.' },
  { title: 'Back & Shoulders', category: 'Upper Body', difficulty: 'Hard', duration: '50 mins', exercises: 'Pull-ups 4x8, Barbell Rows 4x10, Overhead Dumbbell Press 3x12, Lateral Raises 3x15.' },
  { title: 'Leg Day & Quads', category: 'Lower Body', difficulty: 'Hard', duration: '45 mins', exercises: 'Barbell Squats 4x8, Romanian Deadlifts 3x10, Lunges 3x12 per leg, Calf Raises 4x15.' },
  { title: 'Glutes & Hamstrings', category: 'Lower Body', difficulty: 'Medium', duration: '40 mins', exercises: 'Hip Thrusts 4x12, Leg Curls 3x15, Bulgarian Split Squats 3x10/leg.' },
  { title: 'HIIT Cardio Sprint', category: 'Cardio', difficulty: 'Hard', duration: '25 mins', exercises: 'Sprint intervals (30s sprint, 30s walk x 10), Mountain Climbers 4x45s.' },
  { title: 'Steady State Cardio', category: 'Cardio', difficulty: 'Easy', duration: '35 mins', exercises: 'Incline Treadmill Walk at 12% incline, 5 km/h for 30 minutes.' }
];

const INITIAL_TSHIRTS = [
  { title: 'Black Performance Training Shirt', price: 24.00, stock: 30, color: 'Black', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80', desc: 'Breathable lightweight poly-blend workout t-shirt.' },
  { title: 'White Classic Cotton Gym Tee', price: 22.00, stock: 25, color: 'White', image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=500&auto=format&fit=crop&q=80', desc: 'Comfortable 100% pre-shrunk cotton athletic t-shirt.' },
  { title: 'Heather Grey Athletic T-Shirt', price: 25.00, stock: 18, color: 'Grey', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500&auto=format&fit=crop&q=80', desc: 'Stretch athletic cut shirt with sweat-wicking fabric.' },
  { title: 'Navy Blue Quick-Dry Training Tee', price: 26.00, stock: 20, color: 'Navy', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=500&auto=format&fit=crop&q=80', desc: 'Quick-drying active tee for high intensity training.' }
];

// Records and bills name their owner by username here.
// linkToUser() below swaps the username for that user's real _id.
const INITIAL_RECORDS = [
  { username: 'alexsmith', height: 175, weight: 70, bmi: 22.9, calories: 2320, steps: 10000, date: '2026-03-30' },
  { username: 'sarajones', height: 165, weight: 58, bmi: 21.3, calories: 1950, steps: 8500, date: '2026-03-31' }
];

const INITIAL_BILLS = [
  { username: 'alexsmith', customerName: 'Alex Smith', email: 'alex@fitpulse.io', items: 'Black Performance Training Shirt (x1)', total: 25.20, date: '2026-04-10', status: 'Paid' },
  { username: 'sarajones', customerName: 'Sara Jones', email: 'sara@fitpulse.io', items: 'Heather Grey Athletic T-Shirt (x2)', total: 52.50, date: '2026-04-12', status: 'Pending' }
];

// ------------------------------------------------------------
// 3. Helpers
// ------------------------------------------------------------

// Insert the items only if the collection is empty.
// getItems is a function so the items are only built when they are needed.
const seedIfEmpty = async (Model, getItems, label) => {
  if ((await Model.countDocuments()) > 0) return;
  console.log(`Seeding initial ${label}...`);
  await Model.insertMany(await getItems());
};

// Replace each item's "username" with "userId" (the owner's real _id)
const linkToUser = (items, users) =>
  items.map(({ username, ...item }) => ({
    ...item,
    userId: users.find((user) => user.username === username)?._id
  }));

// Hash every starter password before saving it
const hashPasswords = () =>
  Promise.all(INITIAL_USERS.map(async (user) => ({ ...user, password: await bcrypt.hash(user.password, 10) })));

// ------------------------------------------------------------
// 4. Seed function (runs after the database connects)
// ------------------------------------------------------------
export async function seedDatabase() {
  try {
    await seedIfEmpty(UserModel, hashPasswords, 'users');
    await seedIfEmpty(WorkoutModel, () => INITIAL_WORKOUTS, 'workouts');
    await seedIfEmpty(TshirtModel, () => INITIAL_TSHIRTS, 't-shirts');

    // Records and bills need the users that are now in the database
    const users = await UserModel.find();
    await seedIfEmpty(RecordModel, () => linkToUser(INITIAL_RECORDS, users), 'records');
    await seedIfEmpty(BillModel, () => linkToUser(INITIAL_BILLS, users), 'bills');
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
}
```

- [ ] **Step 2.8: Write `server/index.js`**

```js
// ============================================================
// FitPulse server (Node + Express + MongoDB)
// Read from top to bottom: Imports -> Setup -> Routes -> Start
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import dns from 'node:dns';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';

import UserModel from './models/Users.js';
import BillModel from './models/Bills.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';
import { seedDatabase } from './seedData.js';

// ------------------------------------------------------------
// 2. Setup
// ------------------------------------------------------------

// Some networks cannot look up "mongodb+srv://" addresses with their own DNS server,
// so we ask Google's public DNS servers instead.
dns.setServers(['8.8.8.8', '8.8.4.4']);

// Settings come from server/.env (no secrets inside the code)
const PORT = process.env.PORT || 3003;
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is missing. Copy server/.env.example to server/.env and set it.');
}

// Connect to the database, then add starter data if it is empty
mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('Database connected');
    await seedDatabase();
  })
  .catch((err) => console.error('Database connection error:', err.message));

const app = express();
app.use(cors());
app.use(express.json());

// Small helpers
const MIN_PASSWORD_LENGTH = 6;

// Case-insensitive exact match, so "Admin" also finds "admin"
const exactText = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

// BMI = weight (kg) / height (m) squared, rounded to 1 decimal place
const calcBmi = (height, weight) => Number((weight / ((height / 100) * (height / 100))).toFixed(1));

// The user details we send to the browser (never the password)
const publicUser = (user) => ({
  _id: user._id,
  username: user.username,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role
});

// The member details shown next to each record
const RECORD_USER_FIELDS = 'username name email';

// ------------------------------------------------------------
// 3. Routes
// ------------------------------------------------------------

// ---------------- Auth ----------------

// Login: find the user by username or email, then check the password
app.post('/api/auth/login', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({ message: 'Username or email and password are required' });
    }

    const user = await UserModel.findOne({ $or: [{ username: exactText(username) }, { email: exactText(username) }] });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const passwordIsCorrect = await bcrypt.compare(password, user.password);
    if (!passwordIsCorrect) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    res.json({ user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Register: create a new member with a hashed password
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password || '';

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long` });
    }

    const exists = await UserModel.findOne({ $or: [{ username: exactText(username) }, { email: exactText(email) }] });
    if (exists) {
      return res.status(400).json({ message: 'Username or email is already registered' });
    }

    const user = await UserModel.create({
      username,
      name: username,
      email,
      phone,
      role: 'Member',
      password: await bcrypt.hash(password, 10)
    });

    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reset password (shows a message only)
app.post('/api/auth/reset-password', (req, res) => {
  res.json({ message: `If ${req.body.email} is registered, reset instructions have been sent.` });
});

// Change password (logged-in user updates their own password)
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters long` });
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const passwordIsCorrect = await bcrypt.compare(currentPassword, user.password);
    if (!passwordIsCorrect) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------------- Users (Create & Read) ----------------

// READ all (without passwords)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE
app.post('/api/users', async (req, res) => {
  try {
    const { username, name, email, phone, role, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long` });
    }

    const user = await UserModel.create({
      username,
      name: name || username,
      email,
      phone,
      role,
      password: await bcrypt.hash(password, 10)
    });

    res.status(201).json(publicUser(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------------- Bills (created at checkout; admin reads all, member reads own) ----------------

// READ all, or only one member's bills with ?userId=...
app.get('/api/bills', async (req, res) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    res.json(await BillModel.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE
app.post('/api/bills', async (req, res) => {
  try {
    const { userId, customerName, email, items, total, status } = req.body;
    const bill = await BillModel.create({ userId, customerName, email, items, total, status });
    res.status(201).json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------------- Workouts (CRUD) ----------------

// READ all
app.get('/api/workouts', async (req, res) => {
  try {
    res.json(await WorkoutModel.find().sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE
app.post('/api/workouts', async (req, res) => {
  try {
    const { title, category, difficulty, duration, exercises } = req.body;
    const workout = await WorkoutModel.create({ title, category, difficulty, duration, exercises });
    res.status(201).json(workout);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE (returnDocument: 'after' sends back the workout after the change)
app.put('/api/workouts/:id', async (req, res) => {
  try {
    const { title, category, difficulty, duration, exercises } = req.body;
    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      { title, category, difficulty, duration, exercises },
      { returnDocument: 'after' }
    );

    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json(workout);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    await WorkoutModel.findByIdAndDelete(req.params.id);
    res.json({ message: 'Workout deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------------- T-shirts (CRUD) ----------------

// READ all
app.get('/api/tshirts', async (req, res) => {
  try {
    res.json(await TshirtModel.find().sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc } = req.body;
    const tshirt = await TshirtModel.create({
      title,
      price: Number(price),
      stock: Number(stock),
      color,
      image,
      desc
    });
    res.status(201).json(tshirt);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc } = req.body;
    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      { title, price: Number(price), stock: Number(stock), color, image, desc },
      { returnDocument: 'after' }
    );

    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });
    res.json(tshirt);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    await TshirtModel.findByIdAndDelete(req.params.id);
    res.json({ message: 'T-shirt deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------------- Records (Create, Read, Member Delete) ----------------

// READ: all records, or only one member's records with ?userId=...
// populate() replaces userId with the member's username, name and email
app.get('/api/records', async (req, res) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    const records = await RecordModel.find(filter).populate('userId', RECORD_USER_FIELDS).sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE (the BMI is calculated here from height and weight)
app.post('/api/records', async (req, res) => {
  try {
    const { userId, height, weight, calories, steps } = req.body;
    const h = Number(height);
    const w = Number(weight);

    // !(h > 0) is also true when h is not a number at all (NaN)
    if (!userId || !(h > 0) || !(w > 0)) {
      return res.status(400).json({ message: 'User ID, valid height, and valid weight are required' });
    }

    const record = await RecordModel.create({
      userId,
      height: h,
      weight: w,
      bmi: calcBmi(h, w),
      calories: Number(calories),
      steps: Number(steps)
    });

    await record.populate('userId', RECORD_USER_FIELDS);
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE (used by members on their own records)
app.delete('/api/records/:id', async (req, res) => {
  try {
    await RecordModel.findByIdAndDelete(req.params.id);
    res.json({ message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ------------------------------------------------------------
// 4. Start the server
// ------------------------------------------------------------
app.listen(PORT, () => console.log(`FitPulse server running on port ${PORT}`));
```

- [ ] **Step 2.9: Fix `server/.env.example`**

Replace the whole file with:
```
PORT=3003
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/fitpulse?retryWrites=true&w=majority
```

- [ ] **Step 2.10: Syntax check**

Run: `node --check server/index.js && node --check server/seedData.js && echo OK`
Expected: `OK`

- [ ] **Step 2.11: Start the server and confirm seeding**

Start `fitpulse-server` (or `npm --prefix server start` in a second terminal).
Expected log, in this order:
```
FitPulse server running on port 3003
Database connected
Seeding initial users...
Seeding initial workouts...
Seeding initial t-shirts...
Seeding initial records...
Seeding initial bills...
```

- [ ] **Step 2.12: API checks with curl**

Run each block. `j` is a small helper that runs JavaScript on the JSON response.
```bash
API=http://localhost:3003/api
j() { node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log($1)"; }

# Lists use _id and have no custom id; users never include a password
curl -s $API/workouts | j "d.length + ' workouts, _id:' + Boolean(d[0]._id) + ', id:' + ('id' in d[0])"
curl -s $API/tshirts  | j "d.length + ' tshirts, _id:' + Boolean(d[0]._id)"
curl -s $API/users    | j "d.length + ' users, password sent:' + ('password' in d[0])"
```
Expected:
```
6 workouts, _id:true, id:false
4 tshirts, _id:true
3 users, password sent:false
```

```bash
# Login (admin and member) returns _id and no password
curl -s -X POST $API/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin123"}' | j "d.user.role + ' ' + Boolean(d.user._id) + ' ' + ('password' in d.user)"
ALEX=$(curl -s -X POST $API/auth/login -H "Content-Type: application/json" -d '{"username":"alex@fitpulse.io","password":"password123"}' | j "d.user._id"); echo "ALEX=$ALEX"
```
Expected: `Admin true false` then `ALEX=` followed by a 24-character hex id.

```bash
# Alex's records (populated with his name) and bills
curl -s "$API/records?userId=$ALEX" | j "d.length + ' record, owner: ' + d[0].userId.name + ', bmi: ' + d[0].bmi"
curl -s "$API/bills?userId=$ALEX"   | j "d.length + ' bill, total: ' + d[0].total"
```
Expected: `1 record, owner: Alex Smith, bmi: 22.9` and `1 bill, total: 25.2`

```bash
# Workout create -> update -> delete
W=$(curl -s -X POST $API/workouts -H "Content-Type: application/json" -d '{"title":"Plan Test","category":"Cardio","difficulty":"Easy","duration":"10 mins","exercises":"Jog"}' | j "d._id")
curl -s -X PUT $API/workouts/$W -H "Content-Type: application/json" -d '{"title":"Plan Test 2","category":"Cardio","difficulty":"Easy","duration":"10 mins","exercises":"Jog"}' | j "d.title"
curl -s -X DELETE $API/workouts/$W | j "d.message"
curl -s $API/workouts | j "d.length"
```
Expected: `Plan Test 2`, `Workout deleted`, `6`

```bash
# T-shirt create -> update -> delete
T=$(curl -s -X POST $API/tshirts -H "Content-Type: application/json" -d '{"title":"Plan Tee","price":"10","stock":"5","color":"Red","image":"https://example.com/a.jpg","desc":"x"}' | j "d._id")
curl -s -X PUT $API/tshirts/$T -H "Content-Type: application/json" -d '{"title":"Plan Tee","price":"12.5","stock":"5","color":"Red","image":"https://example.com/a.jpg","desc":"x"}' | j "d.price"
curl -s -X DELETE $API/tshirts/$T | j "d.message"
```
Expected: `12.5`, `T-shirt deleted`

```bash
# Record create (BMI calculated on the server) -> delete
R=$(curl -s -X POST $API/records -H "Content-Type: application/json" -d "{\"userId\":\"$ALEX\",\"height\":180,\"weight\":80,\"calories\":2500,\"steps\":9000}")
echo "$R" | j "d.bmi + ' ' + d.userId.name"
curl -s -X DELETE $API/records/$(echo "$R" | j "d._id") | j "d.message"
curl -s -X POST $API/records -H "Content-Type: application/json" -d "{\"userId\":\"$ALEX\"}" | j "d.message"
```
Expected: `24.7 Alex Smith`, `Record deleted`, `User ID, valid height, and valid weight are required`

```bash
# Password rules (nothing is changed by these calls)
curl -s -X POST $API/auth/register -H "Content-Type: application/json" -d '{"username":"shorty","email":"s@x.io","password":"12345"}' | j "d.message"
curl -s -X POST $API/auth/change-password -H "Content-Type: application/json" -d "{\"userId\":\"$ALEX\",\"currentPassword\":\"wrong-pass\",\"newPassword\":\"newpass123\"}" | j "d.message"
```
Expected: `Password must be at least 6 characters long` and `Current password is incorrect`

- [ ] **Step 2.13: Commit**

```bash
git add server
git commit -F - <<'EOF'
refactor(server): use MongoDB _id and link records/bills to users

- Rename models to Users/Workouts/Tshirts/Records/Bills (UserModel, ...)
- Drop custom id field and newId(); routes use findById*
- Records and bills store userId (ObjectId ref to Users); records populate owner
- Seed users first, then link records/bills by real _id; admin seed password admin123
- Password minimum 6 on register, change-password and admin create
- Use returnDocument: 'after' (Mongoose 9 deprecates new: true)
- .env.example uses PORT=3003

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Tailwind through npm, unused packages removed

**Files:**
- Modify: `client/package.json`, `client/package-lock.json` (via npm), `client/vite.config.js`, `client/index.html`, `client/src/index.css`, `client/src/pages/home.jsx`
- Delete: `fitpulse_health_fitness_platform_v2.html`

- [ ] **Step 3.1: Install Tailwind and remove unused packages**

```bash
npm --prefix client install -D tailwindcss@4.3.5 @tailwindcss/vite@4.3.5
npm --prefix client uninstall reactstrap bootstrap
```
Expected: `client/package.json` has `tailwindcss` and `@tailwindcss/vite` under `devDependencies`, and no `reactstrap` / `bootstrap`.

- [ ] **Step 3.2: Write `client/vite.config.js`**

```js
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // tailwindcss() compiles the Tailwind classes we use into real CSS at build time
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3003',
        changeOrigin: true
      }
    }
  }
})
```

- [ ] **Step 3.3: Write `client/index.html`** (CDN script and duplicate styles removed; Font Awesome stays until Task 11)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FitPulse - Health & Fitness Platform</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 3.4: Write `client/src/index.css`**

```css
/* ============================================================
   FitPulse styles
   Tailwind is installed with npm and compiled by Vite (see vite.config.js).
   Our own classes live in the "components" layer, so Tailwind utility
   classes such as bg-slate-900 can still override them.
   ============================================================ */
@import "tailwindcss";

@layer base {
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background-color: #f8fafc;
    color: #0f172a;
    min-height: 100vh;
  }
}

@layer components {
  .flat-box {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
  }

  .flat-btn {
    border-radius: 6px;
    transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
  }

  .flat-input {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background-color: #ffffff;
    outline: none;
  }

  .flat-input:focus {
    border-color: #0f172a;
  }
}
```

- [ ] **Step 3.5: Write `client/src/pages/home.jsx`** (full class names instead of `bg-${color}-50`, react-icons)

```jsx
// ============================================================
// Route: /
// Home page: public landing page for visitors who are not signed in
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { Link } from 'react-router-dom';
import { FaWeight, FaDumbbell, FaTshirt, FaBolt, FaSignInAlt, FaUserPlus, FaLock } from 'react-icons/fa';

// ------------------------------------------------------------
// 2. Constants: service cards [Icon, icon box classes, label color, title, text]
// Tailwind only creates classes it can see written in full in the code,
// so each color is a complete class name (not built like `bg-${color}-50`).
// ------------------------------------------------------------
const SERVICES = [
  [FaWeight, 'bg-emerald-50 text-emerald-700', 'text-emerald-700', 'Personal Health & Weight Management', 'Calculate BMI, daily calorie targets, and activity steps. Every record is privately stored under your account.'],
  [FaDumbbell, 'bg-blue-50 text-blue-700', 'text-blue-700', 'Targeted Workout Programs', 'Browse structured workout routines for Upper Body, Lower Body, and Cardio with exercise guides.'],
  [FaTshirt, 'bg-purple-50 text-purple-700', 'text-purple-700', 'Training T-Shirt Store & Cart', 'Explore workout apparel, manage your cart, and complete orders with invoice tracking.']
];

// ------------------------------------------------------------
// 3. Home component
// ------------------------------------------------------------
const Home = () => (
  <div className="space-y-10 py-4 max-w-5xl mx-auto">
    {/* ---------------- Welcome box ---------------- */}
    <div className="flat-box p-8 sm:p-12 text-center space-y-6">
      <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mx-auto text-2xl">
        <FaBolt />
      </div>

      <div className="max-w-2xl mx-auto space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">FitPulse Health &amp; Fitness Platform</h1>
        <p className="text-sm text-slate-600">
          Personal health and weight tracking, workout routines, and training apparel. Sign in to access the services.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link to="/login" className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaSignInAlt className="text-xs" />Sign In to Access Services
        </Link>
        <Link to="/register" className="w-full sm:w-auto px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaUserPlus className="text-xs" />Register New Account
        </Link>
      </div>
    </div>

    {/* ---------------- Service cards ---------------- */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {SERVICES.map(([Icon, iconClass, labelClass, title, text]) => (
        <div key={title} className="flat-box p-5 space-y-3">
          <div className={`w-10 h-10 ${iconClass} rounded-lg flex items-center justify-center text-lg`}>
            <Icon />
          </div>
          <h3 className="font-bold text-sm text-slate-900">{title}</h3>
          <p className="text-xs text-slate-600">{text}</p>
          <span className={`text-[11px] font-semibold inline-flex items-center gap-1 ${labelClass}`}>
            <FaLock className="text-[10px]" />Available after sign in
          </span>
        </div>
      ))}
    </div>
  </div>
);

export default Home;
```

- [ ] **Step 3.6: Delete the leftover HTML mockup**

Run: `git rm fitpulse_health_fitness_platform_v2.html`
Expected: `rm 'fitpulse_health_fitness_platform_v2.html'`

- [ ] **Step 3.7: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: build succeeds and the CSS asset in the output is now well over 10 kB (it was 0.47 kB with the CDN); lint prints no problems.

- [ ] **Step 3.8: Visual check**

Start `fitpulse-client`, open `http://localhost:5173/` signed out.
Expected: Home looks as before: dark bolt tile, two buttons with icons on one line each, three cards with green/blue/purple icon tiles and "Available after sign in" labels. Open `/login`: the form box has a light grey header and bordered inputs.

- [ ] **Step 3.9: Commit**

```bash
git add client/package.json client/package-lock.json client/vite.config.js client/index.html client/src/index.css client/src/pages/home.jsx
git commit -F - <<'EOF'
build(client): install Tailwind through npm and drop unused packages

- Tailwind 4 via @tailwindcss/vite instead of the CDN script
- Custom flat-* classes moved into @layer components
- Home cards use full class names (dynamic bg-${color} cannot compile)
- Remove unused reactstrap and bootstrap
- Delete leftover static HTML mockup

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Rename pages to PascalCase

**Files:**
- Rename: all 15 files in `client/src/pages/`
- Modify: `client/src/App.jsx` (import paths only)

- [ ] **Step 4.1: Rename with git (two steps each, because Windows ignores letter case)**

```bash
cd client/src/pages
for pair in home:Home login:Login register:Register reset-password:ResetPassword \
  calculators-member:CalculatorsMember store-member:StoreMember workouts-member:WorkoutsMember \
  profile-member:ProfileMember access-denied-member:AccessDeniedMember dashboard-admin:DashboardAdmin \
  bills-admin:BillsAdmin users-admin:UsersAdmin workouts-admin:WorkoutsAdmin \
  tshirts-admin:TshirtsAdmin records-admin:RecordsAdmin; do
  old="${pair%%:*}"; new="${pair##*:}"
  git mv "$old.jsx" "tmp-$new.jsx" && git mv "tmp-$new.jsx" "$new.jsx"
done
cd ../../..
ls client/src/pages
```
Expected: the 15 PascalCase names (`AccessDeniedMember.jsx` … `WorkoutsMember.jsx`).

- [ ] **Step 4.2: Update the imports in `client/src/App.jsx`**

```bash
sed -i \
  -e "s#'./pages/home'#'./pages/Home'#" \
  -e "s#'./pages/login'#'./pages/Login'#" \
  -e "s#'./pages/register'#'./pages/Register'#" \
  -e "s#'./pages/reset-password'#'./pages/ResetPassword'#" \
  -e "s#'./pages/calculators-member'#'./pages/CalculatorsMember'#" \
  -e "s#'./pages/store-member'#'./pages/StoreMember'#" \
  -e "s#'./pages/workouts-member'#'./pages/WorkoutsMember'#" \
  -e "s#'./pages/profile-member'#'./pages/ProfileMember'#" \
  -e "s#'./pages/access-denied-member'#'./pages/AccessDeniedMember'#" \
  -e "s#'./pages/dashboard-admin'#'./pages/DashboardAdmin'#" \
  -e "s#'./pages/bills-admin'#'./pages/BillsAdmin'#" \
  -e "s#'./pages/users-admin'#'./pages/UsersAdmin'#" \
  -e "s#'./pages/workouts-admin'#'./pages/WorkoutsAdmin'#" \
  -e "s#'./pages/tshirts-admin'#'./pages/TshirtsAdmin'#" \
  -e "s#'./pages/records-admin'#'./pages/RecordsAdmin'#" \
  client/src/App.jsx
grep -n "./pages/" client/src/App.jsx
```
Expected: 15 import lines, every path PascalCase, none with a hyphen or lower-case first letter.

- [ ] **Step 4.3: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 4.4: Commit**

```bash
git add -A client/src/pages client/src/App.jsx
git commit -F - <<'EOF'
refactor(client): rename page files to PascalCase

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```
Then run `git show --stat HEAD | grep rename | head -3`
Expected: lines such as `rename client/src/pages/{home.jsx => Home.jsx} (100%)`.

---

### Task 5: ToastSlice

**Files:**
- Create: `client/src/features/ToastSlice.js`
- Modify: `client/src/features/FitnessSlice.js`, `client/src/components/ToastContainer.jsx`, `client/src/store.js`

- [ ] **Step 5.1: Create `client/src/features/ToastSlice.js`**

```js
// ============================================================
// ToastSlice: small popup messages (UI only, not database data)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice } from '@reduxjs/toolkit';

// ------------------------------------------------------------
// 2. Slice (state + reducers)
// ------------------------------------------------------------
const ToastSlice = createSlice({
  name: 'toast',
  initialState: { toasts: [] },

  reducers: {
    // Show a new message
    addToast: (state, action) => {
      state.toasts.push({ id: Date.now() + Math.random(), message: action.payload });
    },

    // Remove a message (ToastContainer calls this after 2.5 seconds)
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    }
  }
});

// ------------------------------------------------------------
// 3. Exports
// ------------------------------------------------------------
export const { addToast, removeToast } = ToastSlice.actions;
export default ToastSlice.reducer;
```

- [ ] **Step 5.2: Remove toasts from `client/src/features/FitnessSlice.js`** (this file is deleted in Task 11; until then pages that are not migrated yet still import `addToast` from it, so it re-exports the new one)

Make these four edits:

1. After the line `import { checkout } from './CartSlice';` add:
```js

// Toasts moved to ToastSlice. Re-exported here until every page imports it directly.
export { addToast } from './ToastSlice';
```

2. In `initialState`, replace
```js
  workoutCategory: 'all',
  toasts: []
};
```
with
```js
  workoutCategory: 'all'
};
```

3. In `reducers`, replace
```js
    setWorkoutCategory: (state, action) => {
      state.workoutCategory = action.payload;
    },
    addToast: (state, action) => {
      state.toasts.push({ id: Date.now() + Math.random(), message: action.payload });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    }
  },
```
with
```js
    setWorkoutCategory: (state, action) => {
      state.workoutCategory = action.payload;
    }
  },
```

4. Delete the `fetchData.rejected` case:
```js
      .addCase(fetchData.rejected, (state, action) => {
        state.toasts.push({ id: Date.now(), message: `Could not load data: ${action.payload}` });
      })
```
and change the last line of exports from
```js
export const { setWorkoutCategory, addToast, removeToast } = FitnessSlice.actions;
```
to
```js
export const { setWorkoutCategory } = FitnessSlice.actions;
```

- [ ] **Step 5.3: Write `client/src/components/ToastContainer.jsx`**

```jsx
// ============================================================
// ToastContainer: small popup messages at the bottom right
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { removeToast } from '../features/ToastSlice';

// ------------------------------------------------------------
// 2. One toast message (it removes itself after 2.5 seconds)
// ------------------------------------------------------------
const Toast = ({ toast }) => {
  const dispatch = useDispatch();

  // --- Effects ---
  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 2500);
    return () => clearTimeout(timer);
  }, [toast.id, dispatch]);

  // --- Render ---
  return (
    <div className="bg-slate-900 text-white text-xs px-3 py-2 rounded shadow border border-slate-700">
      {toast.message}
    </div>
  );
};

// ------------------------------------------------------------
// 3. The list of all toasts
// ------------------------------------------------------------
const ToastContainer = () => {
  // --- Data from Redux ---
  const toasts = useSelector((state) => state.toast.toasts);

  // --- Render ---
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 pointer-events-none">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
};

export default ToastContainer;
```

- [ ] **Step 5.4: Write `client/src/store.js`**

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import cart from './features/CartSlice';
import fitness from './features/FitnessSlice';
import toast from './features/ToastSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, cart, fitness, toast }
});
```

- [ ] **Step 5.5: Build, lint, check**

Run: `npm --prefix client run build && npm --prefix client run lint && grep -rn "toasts" client/src --include=*.js --include=*.jsx`
Expected: build and lint succeed; `toasts` only appears in `ToastSlice.js` and `ToastContainer.jsx`.

- [ ] **Step 5.6: Commit**

```bash
git add client/src/features/ToastSlice.js client/src/features/FitnessSlice.js client/src/components/ToastContainer.jsx client/src/store.js
git commit -F - <<'EOF'
refactor(client): move toast messages into their own ToastSlice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: UserSlice, validations, auth pages, Header, App, UsersAdmin

**Files:**
- Create: `client/src/components/ErrorBox.jsx`, `client/src/validations/LoginValidation.js`, `client/src/validations/RegisterValidation.js`, `client/src/validations/ResetPasswordValidation.js`
- Rewrite: `client/src/features/UserSlice.js`, `client/src/pages/Login.jsx`, `client/src/pages/Register.jsx`, `client/src/pages/ResetPassword.jsx`, `client/src/pages/AccessDeniedMember.jsx`, `client/src/pages/UsersAdmin.jsx`, `client/src/components/Header.jsx`, `client/src/App.jsx`

- [ ] **Step 6.1: Create `client/src/components/ErrorBox.jsx`**

```jsx
// ============================================================
// ErrorBox: red box that shows an error message from the server
// (FitPulse's version of the lecturer's reactstrap <Alert color="danger">)
// ============================================================
import { FaExclamationCircle } from 'react-icons/fa';

const ErrorBox = ({ message }) => (
  <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded flex items-center gap-2">
    <FaExclamationCircle className="text-red-500 shrink-0" />
    <span>{message}</span>
  </div>
);

export default ErrorBox;
```

- [ ] **Step 6.2: Create `client/src/validations/LoginValidation.js`**

```js
import * as yup from 'yup';

// Rules for the login form (the server checks them again)
export const LoginValidation = yup.object().shape({
  username: yup.string().trim().required('Username or email is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters')
});
```

- [ ] **Step 6.3: Create `client/src/validations/RegisterValidation.js`**

```js
import * as yup from 'yup';

// Rules for the register form (the server checks them again)
export const RegisterValidation = yup.object().shape({
  username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email'),
  phone: yup.string().trim().required('Phone number is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  repassword: yup.string().required('Please repeat the password').oneOf([yup.ref('password')], 'Passwords do not match')
});
```

- [ ] **Step 6.4: Create `client/src/validations/ResetPasswordValidation.js`**

```js
import * as yup from 'yup';

// Rules for the reset password form
export const ResetPasswordValidation = yup.object().shape({
  email: yup.string().trim().required('Email is required').email('Enter a valid email')
});
```

- [ ] **Step 6.5: Write `client/src/features/UserSlice.js`**

```js
// ============================================================
// UserSlice: the signed-in user (login, register, passwords, logout)
// and the list of all users for the admin pages
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// ------------------------------------------------------------
// 2. Helpers
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// The signed-in user is saved in the browser, so a refresh keeps them signed in
const STORAGE_KEY = 'fp_user';
const loadUser = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// Login
export const login = createAsyncThunk('user/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/login', credentials);
    return res.data.user;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Register
export const register = createAsyncThunk('user/register', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/register', userData);
    return res.data.user;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Reset password
export const resetPassword = createAsyncThunk('user/resetPassword', async (email, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/reset-password', { email });
    return res.data.message;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Change password (from the member profile)
export const changePassword = createAsyncThunk('user/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/change-password', payload);
    return res.data.message;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// READ all users (admin)
export const getUsers = createAsyncThunk('user/getUsers', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/users');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE a user (admin)
export const addUser = createAsyncThunk('user/addUser', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/users', userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  user: null,     // the signed-in person
  users: [],      // all users (admin pages)
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Every request goes through the same three steps
const startLoading = (state) => {
  state.isLoading = true;
  state.isSuccess = false;
  state.isError = false;
  state.message = '';
};
const finishLoading = (state) => {
  state.isLoading = false;
  state.isSuccess = true;
};
const setError = (state, action) => {
  state.isLoading = false;
  state.isError = true;
  state.message = action.payload;
};

// Login and register both end with a signed-in user
const saveUser = (state, action) => {
  finishLoading(state);
  state.user = action.payload;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
};

// Reset password and change password both end with a message from the server
const saveMessage = (state, action) => {
  finishLoading(state);
  state.message = action.payload;
};

const UserSlice = createSlice({
  name: 'user',
  initialState: { ...initialState, user: loadUser() },

  reducers: {
    // Sign out: forget the user (every other slice also clears itself on logout)
    logout: () => {
      localStorage.removeItem(STORAGE_KEY);
      return initialState;
    },

    // Clear old success/error messages (called when a form opens or is submitted)
    resetStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, startLoading)
      .addCase(login.fulfilled, saveUser)
      .addCase(login.rejected, setError)

      // Register
      .addCase(register.pending, startLoading)
      .addCase(register.fulfilled, saveUser)
      .addCase(register.rejected, setError)

      // Reset password
      .addCase(resetPassword.pending, startLoading)
      .addCase(resetPassword.fulfilled, saveMessage)
      .addCase(resetPassword.rejected, setError)

      // Change password
      .addCase(changePassword.pending, startLoading)
      .addCase(changePassword.fulfilled, saveMessage)
      .addCase(changePassword.rejected, setError)

      // READ users (admin)
      .addCase(getUsers.pending, startLoading)
      .addCase(getUsers.fulfilled, (state, action) => {
        finishLoading(state);
        state.users = action.payload;
      })
      .addCase(getUsers.rejected, setError)

      // CREATE user (admin): add the new user at the top of the list
      .addCase(addUser.pending, startLoading)
      .addCase(addUser.fulfilled, (state, action) => {
        finishLoading(state);
        state.users.unshift(action.payload);
      })
      .addCase(addUser.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { logout, resetStatus } = UserSlice.actions;
export default UserSlice.reducer;
```

- [ ] **Step 6.6: Write `client/src/pages/Login.jsx`**

```jsx
// ============================================================
// Route: /login
// Login page. Steps: type details -> check them (Yup) -> send to server -> go to the right dashboard
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { login, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { LoginValidation } from '../validations/LoginValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_FORM = { username: '', password: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Login component
// ------------------------------------------------------------
const Login = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  // --- Effects ---
  // Clear old messages when the page opens
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // --- Functions ---

  // Runs after Formik has checked the fields with LoginValidation
  const handleLogin = async (values) => {
    dispatch(resetStatus());

    // Step 1: send the details to the server (checked against the database)
    const result = await dispatch(login({ username: values.username.trim(), password: values.password }));

    if (login.fulfilled.match(result)) {
      // Step 2: welcome the user
      const user = result.payload;
      dispatch(addToast(`Welcome back, ${user.name || user.username}!`));

      // Step 3: go to the correct dashboard
      navigate(user.role === 'Admin' ? '/admin' : '/calculators', { replace: true });
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Account Login</h1>
        <p className="text-[11px] text-slate-500">Enter username or email and password to log in</p>
      </div>

      <Formik initialValues={EMPTY_FORM} validationSchema={LoginValidation} onSubmit={handleLogin}>
        <Form noValidate className="p-5 space-y-3">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Username ---------------- */}
          <div>
            <label htmlFor="username" className={labelClass}>Username or Email</label>
            <Field id="username" name="username" type="text" className={inputClass} />
            <ErrorMessage name="username" component="p" className={errorClass} />
          </div>

          {/* ---------------- Password ---------------- */}
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <Field id="password" name="password" type="password" className={inputClass} />
            <ErrorMessage name="password" component="p" className={errorClass} />
          </div>

          <Link to="/reset-password" className="block text-[11px] text-slate-500 hover:text-slate-900">
            Forgot password?
          </Link>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Authenticating...' : 'Log In'}
          </button>

          {/* ---------------- Link to register ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Don&apos;t have an account?
            <Link to="/register" className="text-slate-900 font-semibold underline ml-1">Register</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default Login;
```

- [ ] **Step 6.7: Write `client/src/pages/Register.jsx`**

```jsx
// ============================================================
// Route: /register
// Register page. Steps: type details -> check them (Yup) -> create account -> go to dashboard
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { register, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { RegisterValidation } from '../validations/RegisterValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_FORM = { username: '', email: '', phone: '', password: '', repassword: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Register component
// ------------------------------------------------------------
const Register = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  // --- Effects ---
  // Clear old messages when the page opens
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // --- Functions ---

  // Runs after Formik has checked the fields with RegisterValidation
  const handleRegister = async (values) => {
    dispatch(resetStatus());

    // Step 1: create the account in the database
    const result = await dispatch(
      register({
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password
      })
    );

    if (register.fulfilled.match(result)) {
      // Step 2: welcome the user and open the member dashboard
      const user = result.payload;
      dispatch(addToast(`Account registered successfully! Welcome, ${user.name || user.username}.`));
      navigate('/calculators', { replace: true });
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Create New Account</h1>
        <p className="text-[11px] text-slate-500">Join FitPulse with your personal details</p>
      </div>

      <Formik initialValues={EMPTY_FORM} validationSchema={RegisterValidation} onSubmit={handleRegister}>
        <Form noValidate className="p-5 space-y-2.5">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Username ---------------- */}
          <div>
            <label htmlFor="username" className={labelClass}>Username</label>
            <Field id="username" name="username" type="text" className={inputClass} />
            <ErrorMessage name="username" component="p" className={errorClass} />
          </div>

          {/* ---------------- Email ---------------- */}
          <div>
            <label htmlFor="email" className={labelClass}>Email Address</label>
            <Field id="email" name="email" type="email" className={inputClass} />
            <ErrorMessage name="email" component="p" className={errorClass} />
          </div>

          {/* ---------------- Phone ---------------- */}
          <div>
            <label htmlFor="phone" className={labelClass}>Phone Number</label>
            <Field id="phone" name="phone" type="tel" className={inputClass} />
            <ErrorMessage name="phone" component="p" className={errorClass} />
          </div>

          {/* ---------------- Passwords ---------------- */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="password" className={labelClass}>Password</label>
              <Field id="password" name="password" type="password" className={inputClass} />
              <ErrorMessage name="password" component="p" className={errorClass} />
            </div>
            <div>
              <label htmlFor="repassword" className={labelClass}>Repeat Password</label>
              <Field id="repassword" name="repassword" type="password" className={inputClass} />
              <ErrorMessage name="repassword" component="p" className={errorClass} />
            </div>
          </div>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Creating...' : 'Create Account'}
          </button>

          {/* ---------------- Link to login ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Already have an account?
            <Link to="/login" className="text-slate-900 font-semibold underline ml-1">Log in</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default Register;
```

- [ ] **Step 6.8: Write `client/src/pages/ResetPassword.jsx`**

```jsx
// ============================================================
// Route: /reset-password
// Reset password page. Steps: type email -> check it (Yup) -> server sends instructions -> back to login
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { resetPassword, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { ResetPasswordValidation } from '../validations/ResetPasswordValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. ResetPassword component
// ------------------------------------------------------------
const ResetPassword = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  // --- Effects ---
  // Clear old messages when the page opens
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // --- Functions ---

  // Runs after Formik has checked the email with ResetPasswordValidation
  const handleReset = async (values) => {
    dispatch(resetStatus());

    // Step 1: ask the server to send the instructions
    const result = await dispatch(resetPassword(values.email.trim()));

    if (resetPassword.fulfilled.match(result)) {
      // Step 2: show the server message and go back to login
      dispatch(addToast(result.payload));
      navigate('/login');
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Reset Password</h1>
        <p className="text-[11px] text-slate-500">Enter your email to receive a recovery link</p>
      </div>

      <Formik initialValues={{ email: '' }} validationSchema={ResetPasswordValidation} onSubmit={handleReset}>
        <Form noValidate className="p-5 space-y-3">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Email ---------------- */}
          <div>
            <label htmlFor="email" className={labelClass}>Email Address</label>
            <Field id="email" name="email" type="email" className={inputClass} />
            <ErrorMessage name="email" component="p" className={errorClass} />
          </div>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Sending...' : 'Send Reset Instructions'}
          </button>

          {/* ---------------- Link to login ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Remember password?
            <Link to="/login" className="text-slate-900 font-semibold underline ml-1">Back to Login</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default ResetPassword;
```

- [ ] **Step 6.9: Write `client/src/pages/AccessDeniedMember.jsx`**

```jsx
// ============================================================
// Route: /admin/* (when a normal member tries to open an admin page)
// Access denied page
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { Link } from 'react-router-dom';
import { FaLock, FaArrowLeft } from 'react-icons/fa';

// ------------------------------------------------------------
// 2. AccessDeniedMember component
// ------------------------------------------------------------
const AccessDeniedMember = () => (
  <div className="flat-box p-12 text-center max-w-lg mx-auto my-12 space-y-4">
    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-2xl">
      <FaLock />
    </div>

    <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
    <p className="text-xs text-slate-600">The Administrator Dashboard requires administrator privileges.</p>

    <Link to="/calculators" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn">
      <FaArrowLeft />Return to Personal Dashboard
    </Link>
  </div>
);

export default AccessDeniedMember;
```

- [ ] **Step 6.10: Write `client/src/components/Header.jsx`**

```jsx
// ============================================================
// Header: the top bar. It changes depending on who is signed in
//   Admin  -> admin links
//   Member -> member links + cart button
//   Guest  -> sign in / register buttons
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector, useDispatch } from 'react-redux';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaWeight, FaUser,
  FaBolt, FaShieldAlt, FaSignOutAlt, FaSignInAlt, FaShoppingCart, FaRegUser, FaUserPlus
} from 'react-icons/fa';
import { addToast } from '../features/ToastSlice';
import { toggleCartDrawer } from '../features/CartSlice';
import { logout } from '../features/UserSlice';

// ------------------------------------------------------------
// 2. Constants: navigation links [url, label, Icon]
// ------------------------------------------------------------
const ADMIN_LINKS = [
  ['/admin/bills', 'Invoices', FaFileInvoiceDollar],
  ['/admin/users', 'Users', FaUsers],
  ['/admin/workouts', 'Workouts', FaDumbbell],
  ['/admin/tshirts', 'Inventory', FaTshirt],
  ['/admin/records', 'Records', FaNotesMedical]
];

const MEMBER_LINKS = [
  ['/calculators', 'Calculators', FaWeight],
  ['/store', 'T-Shirts', FaTshirt],
  ['/workouts', 'Workouts', FaDumbbell],
  ['/profile', 'Profile', FaUser]
];

// ------------------------------------------------------------
// 3. Small part: the logo (used by member and guest headers)
// ------------------------------------------------------------
const Logo = ({ subtitle, to }) => (
  <Link to={to} className="flex items-center space-x-2 select-none">
    <div className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded">
      <FaBolt className="text-sm" />
    </div>
    <div>
      <span className="text-lg font-bold tracking-tight text-slate-900">FitPulse</span>
      <span className="hidden sm:block text-[10px] text-slate-400 -mt-1 font-mono">{subtitle}</span>
    </div>
  </Link>
);

// ------------------------------------------------------------
// 4. Header component
// ------------------------------------------------------------
const Header = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const cartCount = useSelector((state) => state.cart.items.reduce((sum, item) => sum + item.qty, 0));

  // --- Functions ---

  // Sign out and go back to the home page
  const handleLogout = () => {
    dispatch(logout());
    dispatch(addToast('You have signed out.'));
    navigate('/');
  };

  // --- Render: ADMIN header ---
  if (user?.role === 'Admin') {
    return (
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* ---------------- Logo ---------------- */}
          <Link to="/admin" className="flex items-center space-x-2.5 select-none">
            <div className="w-8 h-8 bg-amber-500 text-black flex items-center justify-center rounded">
              <FaShieldAlt className="text-sm" />
            </div>
            <div className="text-base font-extrabold tracking-tight text-white">
              FitPulse <span className="text-amber-400 font-semibold text-xs uppercase ml-1">Admin</span>
            </div>
          </Link>

          {/* ---------------- Admin links ---------------- */}
          <nav className="flex items-center space-x-1 overflow-x-auto">
            {ADMIN_LINKS.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${
                    isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="text-[11px]" />{label}
              </NavLink>
            ))}
          </nav>

          {/* ---------------- User name + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <span className="border border-amber-600/40 text-amber-300 text-xs px-2.5 py-1 rounded-md font-semibold">
              {user.name || user.username}
            </span>
            <button onClick={handleLogout} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flat-btn cursor-pointer inline-flex items-center">
              <FaSignOutAlt />
              <span className="hidden sm:inline ml-1.5">Sign Out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // --- Render: MEMBER header ---
  if (user) {
    return (
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* ---------------- Logo ---------------- */}
          <Logo subtitle="Member Dashboard" to="/calculators" />

          {/* ---------------- Member links ---------------- */}
          <nav className="flex items-center space-x-1">
            {MEMBER_LINKS.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs sm:text-sm font-medium flat-btn inline-flex items-center gap-1 ${
                    isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="text-xs" />{label}
              </NavLink>
            ))}
          </nav>

          {/* ---------------- Cart + user name + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <button onClick={() => dispatch(toggleCartDrawer(true))} className="px-3 py-1.5 flat-box hover:bg-slate-50 text-xs sm:text-sm font-medium flex items-center space-x-2 cursor-pointer">
              <FaShoppingCart className="text-xs" />
              <span className="hidden sm:inline">Cart</span>
              <span className="bg-slate-900 text-white text-xs px-1.5 rounded font-mono">{cartCount}</span>
            </button>
            <Link to="/profile" className="bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-800 text-xs font-semibold max-w-[120px] inline-flex items-center gap-1.5 transition-colors">
              <FaRegUser className="shrink-0" />
              <span className="truncate">{user.name || user.username}</span>
            </Link>
            <button onClick={handleLogout} title="Sign Out" className="text-xs text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50 cursor-pointer">
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // --- Render: GUEST header ---
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* ---------------- Logo ---------------- */}
        <Logo subtitle="Health & Fitness Platform" to="/" />

        {/* ---------------- Sign in / Register ---------------- */}
        <div className="flex items-center space-x-2">
          <Link to="/login" className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn inline-flex items-center gap-1.5">
            <FaSignInAlt />Sign In
          </Link>
          <Link to="/register" className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn inline-flex items-center gap-1.5">
            <FaUserPlus />Register
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
```

- [ ] **Step 6.11: Write `client/src/pages/UsersAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/users
// Admin page: Create and Read users (no edit, update, or delete yet)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers, addUser, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { username: '', name: '', email: '', phone: '', role: 'Member', password: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. UsersAdmin component
// ------------------------------------------------------------
const UsersAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { users, isLoading, isError, message } = useSelector((state) => state.user);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the users when the page opens
  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add User": open an empty form
  const handleAdd = () => {
    dispatch(resetStatus());
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Save": CREATE
  const handleSave = async (e) => {
    e.preventDefault();
    const result = await dispatch(addUser(form));
    if (addUser.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('User saved'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: users table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Users ({users.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add User
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">ID</th>
                <th className="px-4 py-2">Username</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading users...</td>
                </tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No users found.</td>
                </tr>
              )}

              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-4 py-2 font-mono text-slate-400">{user._id}</td>
                  <td className="px-4 py-2 font-medium">{user.username}</td>
                  <td className="px-4 py-2">{user.email}</td>
                  <td className="px-4 py-2">{user.phone}</td>
                  <td className="px-4 py-2">{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">Add User</h3>
            {isError && <ErrorBox message={message} />}

            <input name="username" value={form.username} onChange={handleChange} placeholder="Username" required className={inputClass} />
            <input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required className={inputClass} />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" required className={inputClass} />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={inputClass} />

            <select name="role" value={form.role} onChange={handleChange} className={inputClass}>
              <option value="Member">Member</option>
              <option value="Trainer">Trainer</option>
              <option value="Admin">Admin</option>
            </select>

            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password (min 6 characters)" required className={inputClass} />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default UsersAdmin;
```

- [ ] **Step 6.12: Write `client/src/App.jsx`** (no more `fetchData` — each page loads its own data)

```jsx
// ============================================================
// App.jsx: decides which pages each type of visitor can open
//   Guest  -> public pages
//   Member -> member pages (*Member.jsx)
//   Admin  -> admin pages  (*Admin.jsx)
// Each page loads its own data from the server when it opens.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Shared layout parts
import Header from './components/Header';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import CartDrawer from './components/CartDrawer';

// Public pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

// Member pages
import CalculatorsMember from './pages/CalculatorsMember';
import StoreMember from './pages/StoreMember';
import WorkoutsMember from './pages/WorkoutsMember';
import ProfileMember from './pages/ProfileMember';
import AccessDeniedMember from './pages/AccessDeniedMember';

// Admin pages
import DashboardAdmin from './pages/DashboardAdmin';
import BillsAdmin from './pages/BillsAdmin';
import UsersAdmin from './pages/UsersAdmin';
import WorkoutsAdmin from './pages/WorkoutsAdmin';
import TshirtsAdmin from './pages/TshirtsAdmin';
import RecordsAdmin from './pages/RecordsAdmin';

// ------------------------------------------------------------
// 2. Routes for each type of visitor
// ------------------------------------------------------------

// Guest (not signed in)
const guestRoutes = (
  <>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </>
);

// Member (signed in, normal user)
const memberRoutes = (
  <>
    <Route path="/calculators" element={<CalculatorsMember />} />
    <Route path="/store" element={<StoreMember />} />
    <Route path="/workouts" element={<WorkoutsMember />} />
    <Route path="/profile" element={<ProfileMember />} />
    <Route path="/admin/*" element={<AccessDeniedMember />} />
    <Route path="*" element={<Navigate to="/calculators" replace />} />
  </>
);

// Admin (signed in, role = Admin)
const adminRoutes = (
  <>
    <Route path="/admin" element={<DashboardAdmin />} />
    <Route path="/admin/bills" element={<BillsAdmin />} />
    <Route path="/admin/users" element={<UsersAdmin />} />
    <Route path="/admin/workouts" element={<WorkoutsAdmin />} />
    <Route path="/admin/tshirts" element={<TshirtsAdmin />} />
    <Route path="/admin/records" element={<RecordsAdmin />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </>
);

// ------------------------------------------------------------
// 3. App component
// ------------------------------------------------------------
const App = () => {
  // --- Data from Redux ---
  const user = useSelector((state) => state.user.user);
  const isAdmin = user?.role === 'Admin';

  // --- Pick the routes for the current visitor ---
  const routes = !user ? guestRoutes : isAdmin ? adminRoutes : memberRoutes;

  // --- Render ---
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <ToastContainer />
        <Header />

        <main className="max-w-6xl mx-auto px-4 py-6 flex-1 w-full">
          <Routes>{routes}</Routes>
        </main>

        {/* The cart is only for members */}
        {user && !isAdmin && <CartDrawer />}

        <Footer />
      </div>
    </BrowserRouter>
  );
};

export default App;
```

- [ ] **Step 6.13: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 6.14: Browser check**

With both servers running, in `http://localhost:5173`:
1. `/login`, click **Log In** with empty fields → red messages "Username or email is required" and "Password is required" under the fields; no request is sent.
2. Log in with `admin` / `wrongpass1` → red box "Invalid username or password".
3. Log in with `admin` / `admin123` → toast "Welcome back, System Admin!", admin header with icons, `/admin` opens.
4. **Users** → table of 3 users with long `_id`s. **+ Add User** → `planuser` / Plan User / `planuser@fitpulse.io` / password `abc` → red box "Password must be at least 6 characters long" inside the form. Change the password to `abc12345` → toast "User saved", 4 users listed.
5. Sign out → toast "You have signed out.", guest header.
6. `/register`: type `x` as username and different passwords → per-field Yup messages. Register `planmember` / `planmember@fitpulse.io` / `12345678` / `pass1234` twice → toast "Account registered successfully!…", member header.
7. Refresh the page → still signed in (stored under `fp_user`).
8. Sign out, open `/reset-password`, submit `a@b.io` → toast "If a@b.io is registered…" and back on `/login`.

(The member pages still use the old FitnessSlice and will show empty lists until Tasks 7–10. That's expected.)

- [ ] **Step 6.15: Commit**

```bash
git add client/src/components/ErrorBox.jsx client/src/validations client/src/features/UserSlice.js client/src/pages/Login.jsx client/src/pages/Register.jsx client/src/pages/ResetPassword.jsx client/src/pages/AccessDeniedMember.jsx client/src/pages/UsersAdmin.jsx client/src/components/Header.jsx client/src/App.jsx
git commit -F - <<'EOF'
refactor(client): status flags in UserSlice, Formik + Yup auth forms

- UserSlice: isLoading/isSuccess/isError/message, resetStatus, admin users list
- Login, Register, Reset Password use Formik with schemas in validations/
- ErrorBox component for server errors; react-icons in Header and access page
- App no longer loads all data at sign-in; pages load their own
- Session stored under fp_user (old-format sessions are ignored)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: WorkoutSlice and workout pages

**Files:**
- Create: `client/src/features/WorkoutSlice.js`
- Rewrite: `client/src/pages/WorkoutsMember.jsx`, `client/src/pages/WorkoutsAdmin.jsx`, `client/src/store.js`

- [ ] **Step 7.1: Create `client/src/features/WorkoutSlice.js`**

```js
// ============================================================
// WorkoutSlice: workout routines from the database (CRUD)
// + the category filter used on the member Workouts page
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// READ
export const getWorkouts = createAsyncThunk('workout/getWorkouts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/workouts');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE
export const addWorkout = createAsyncThunk('workout/addWorkout', async (workout, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/workouts', workout);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the _id goes in the URL, the other fields in the body)
export const updateWorkout = createAsyncThunk('workout/updateWorkout', async ({ _id, ...workout }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/workouts/${_id}`, workout);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteWorkout = createAsyncThunk('workout/deleteWorkout', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/workouts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  workouts: [],
  category: 'all',   // filter on the member Workouts page
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Every request goes through the same three steps
const startLoading = (state) => {
  state.isLoading = true;
  state.isSuccess = false;
  state.isError = false;
  state.message = '';
};
const finishLoading = (state) => {
  state.isLoading = false;
  state.isSuccess = true;
};
const setError = (state, action) => {
  state.isLoading = false;
  state.isError = true;
  state.message = action.payload;
};

const WorkoutSlice = createSlice({
  name: 'workout',
  initialState,

  reducers: {
    setWorkoutCategory: (state, action) => {
      state.category = action.payload;
    },
    resetWorkoutStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getWorkouts.pending, startLoading)
      .addCase(getWorkouts.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts = action.payload;
      })
      .addCase(getWorkouts.rejected, setError)

      // CREATE: add the new workout at the top of the list
      .addCase(addWorkout.pending, startLoading)
      .addCase(addWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts.unshift(action.payload);
      })
      .addCase(addWorkout.rejected, setError)

      // UPDATE: replace the old workout with the new one
      .addCase(updateWorkout.pending, startLoading)
      .addCase(updateWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.workouts.findIndex((w) => w._id === action.payload._id);
        if (index !== -1) state.workouts[index] = action.payload;
      })
      .addCase(updateWorkout.rejected, setError)

      // DELETE: remove the workout from the list
      .addCase(deleteWorkout.pending, startLoading)
      .addCase(deleteWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts = state.workouts.filter((w) => w._id !== action.payload);
      })
      .addCase(deleteWorkout.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { setWorkoutCategory, resetWorkoutStatus } = WorkoutSlice.actions;
export default WorkoutSlice.reducer;
```

- [ ] **Step 7.2: Write `client/src/pages/WorkoutsMember.jsx`**

```jsx
// ============================================================
// Route: /workouts
// Member page: workout routines loaded from the database, filtered by category
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, setWorkoutCategory } from '../features/WorkoutSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const CATEGORIES = ['all', 'Upper Body', 'Lower Body', 'Cardio'];

// ------------------------------------------------------------
// 3. WorkoutsMember component
// ------------------------------------------------------------
const WorkoutsMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { workouts, category, isLoading, isError, message } = useSelector((state) => state.workout);

  // --- Effects ---
  // READ: load the workouts when the page opens
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // --- Calculated values ---
  // Show all workouts, or only the ones in the selected category
  const visibleWorkouts = category === 'all' ? workouts : workouts.filter((w) => w.category === category);

  // --- Functions ---

  // "Select" button on a workout card
  const handleSelect = (workout) => {
    dispatch(addToast(`Workout plan queued: ${workout.title}`));
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title + category buttons ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Workout Routines</h2>
          <p className="text-xs text-slate-500">Select a muscle group to view the exercise routine.</p>
        </div>

        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => dispatch(setWorkoutCategory(c))}
              className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${
                category === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>

      {/* ---------------- Error / loading / empty messages ---------------- */}
      {isError && <ErrorBox message={message} />}
      {isLoading && workouts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">Loading workouts...</p>}
      {!isLoading && visibleWorkouts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">No workouts in this category.</p>
      )}

      {/* ---------------- Workout cards ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleWorkouts.map((w) => (
          <div key={w._id} className="flat-box p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">{w.category}</span>
                <span className="text-slate-400 font-mono">{w.duration}</span>
              </div>
              <h3 className="font-bold text-sm text-slate-900">{w.title}</h3>
              <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100 font-mono">
                {w.exercises}
              </div>
            </div>

            <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
              <span className="text-slate-500">Level: <strong className="text-slate-800">{w.difficulty}</strong></span>
              <button onClick={() => handleSelect(w)} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WorkoutsMember;
```

- [ ] **Step 7.3: Write `client/src/pages/WorkoutsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/workouts
// Admin page: CRUD for workouts (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, addWorkout, updateWorkout, deleteWorkout, resetWorkoutStatus } from '../features/WorkoutSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { title: '', category: 'Upper Body', difficulty: 'Medium', duration: '40 mins', exercises: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. WorkoutsAdmin component
// ------------------------------------------------------------
const WorkoutsAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { workouts, isLoading, isError, message } = useSelector((state) => state.workout);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new workout
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the workouts when the page opens
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add Workout": open an empty form
  const handleAdd = () => {
    dispatch(resetWorkoutStatus());
    setEditId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Edit": open the form with the workout's data
  const handleEdit = (workout) => {
    dispatch(resetWorkoutStatus());
    setEditId(workout._id);
    setForm({ ...emptyForm, ...workout });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE
  const handleSave = async (e) => {
    e.preventDefault();
    const action = editId ? updateWorkout : addWorkout;
    const result = await dispatch(editId ? updateWorkout({ ...form, _id: editId }) : addWorkout(form));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Workout saved'));
    }
  };

  // "Delete": DELETE
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workout?')) return;

    const result = await dispatch(deleteWorkout(id));
    if (deleteWorkout.fulfilled.match(result)) {
      dispatch(addToast('Workout deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: workouts table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Workouts ({workouts.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add Workout
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Title</th>
                <th className="px-4 py-2">Category</th>
                <th className="px-4 py-2">Difficulty</th>
                <th className="px-4 py-2">Duration</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading workouts...</td>
                </tr>
              )}
              {!isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No workouts found.</td>
                </tr>
              )}

              {workouts.map((workout) => (
                <tr key={workout._id}>
                  <td className="px-4 py-2 font-medium">{workout.title}</td>
                  <td className="px-4 py-2">{workout.category}</td>
                  <td className="px-4 py-2">{workout.difficulty}</td>
                  <td className="px-4 py-2">{workout.duration}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(workout)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(workout._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE / UPDATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">{editId ? 'Edit Workout' : 'Add Workout'}</h3>
            {isError && <ErrorBox message={message} />}

            <input name="title" value={form.title} onChange={handleChange} placeholder="Title" required className={inputClass} />

            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              <option value="Upper Body">Upper Body</option>
              <option value="Lower Body">Lower Body</option>
              <option value="Cardio">Cardio</option>
            </select>

            <select name="difficulty" value={form.difficulty} onChange={handleChange} className={inputClass}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <input name="duration" value={form.duration} onChange={handleChange} placeholder="Duration" className={inputClass} />
            <textarea name="exercises" value={form.exercises} onChange={handleChange} placeholder="Exercises" rows="3" required className={inputClass} />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default WorkoutsAdmin;
```

- [ ] **Step 7.4: Write `client/src/store.js`**

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import cart from './features/CartSlice';
import fitness from './features/FitnessSlice';
import toast from './features/ToastSlice';
import workout from './features/WorkoutSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, cart, fitness, toast, workout }
});
```

- [ ] **Step 7.5: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 7.6: Browser check**

1. As `admin` / `admin123` → **Workouts**: 6 rows. **+ Add Workout** "Plan Workout", Cardio, Easy, exercises "Jog" → toast "Workout saved", 7 rows. **Edit** → title "Plan Workout 2" → row updates. **Delete** → confirm → toast "Workout deleted", 6 rows.
2. Sign out, log in as `alexsmith` / `password123` → **Workouts**: 6 cards; click **Cardio** → 2 cards; **All** → 6. **Select** → toast "Workout plan queued: …".

- [ ] **Step 7.7: Commit**

```bash
git add client/src/features/WorkoutSlice.js client/src/pages/WorkoutsMember.jsx client/src/pages/WorkoutsAdmin.jsx client/src/store.js
git commit -F - <<'EOF'
refactor(client): add WorkoutSlice and load workouts per page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 8: TshirtSlice, cart and store pages

**Files:**
- Create: `client/src/features/TshirtSlice.js`
- Rewrite: `client/src/features/CartSlice.js`, `client/src/components/CartDrawer.jsx`, `client/src/pages/StoreMember.jsx`, `client/src/pages/TshirtsAdmin.jsx`, `client/src/store.js`

- [ ] **Step 8.1: Create `client/src/features/TshirtSlice.js`**

```js
// ============================================================
// TshirtSlice: t-shirts from the database (CRUD)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// READ
export const getTshirts = createAsyncThunk('tshirt/getTshirts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/tshirts');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE
export const addTshirt = createAsyncThunk('tshirt/addTshirt', async (tshirt, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/tshirts', tshirt);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the _id goes in the URL, the other fields in the body)
export const updateTshirt = createAsyncThunk('tshirt/updateTshirt', async ({ _id, ...tshirt }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/tshirts/${_id}`, tshirt);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteTshirt = createAsyncThunk('tshirt/deleteTshirt', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/tshirts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  tshirts: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Every request goes through the same three steps
const startLoading = (state) => {
  state.isLoading = true;
  state.isSuccess = false;
  state.isError = false;
  state.message = '';
};
const finishLoading = (state) => {
  state.isLoading = false;
  state.isSuccess = true;
};
const setError = (state, action) => {
  state.isLoading = false;
  state.isError = true;
  state.message = action.payload;
};

const TshirtSlice = createSlice({
  name: 'tshirt',
  initialState,

  reducers: {
    resetTshirtStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getTshirts.pending, startLoading)
      .addCase(getTshirts.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts = action.payload;
      })
      .addCase(getTshirts.rejected, setError)

      // CREATE: add the new t-shirt at the top of the list
      .addCase(addTshirt.pending, startLoading)
      .addCase(addTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts.unshift(action.payload);
      })
      .addCase(addTshirt.rejected, setError)

      // UPDATE: replace the old t-shirt with the new one
      .addCase(updateTshirt.pending, startLoading)
      .addCase(updateTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.tshirts.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.tshirts[index] = action.payload;
      })
      .addCase(updateTshirt.rejected, setError)

      // DELETE: remove the t-shirt from the list
      .addCase(deleteTshirt.pending, startLoading)
      .addCase(deleteTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts = state.tshirts.filter((t) => t._id !== action.payload);
      })
      .addCase(deleteTshirt.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetTshirtStatus } = TshirtSlice.actions;
export default TshirtSlice.reducer;
```

- [ ] **Step 8.2: Write `client/src/features/CartSlice.js`**

```js
// ============================================================
// CartSlice: shopping cart items, drawer visibility, and checkout
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Async thunk (talk to the server)
// ------------------------------------------------------------

// CREATE a bill in the database when the member pays
export const checkout = createAsyncThunk('cart/checkout', async (bill, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/bills', bill);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// ------------------------------------------------------------
// 3. Slice (state + reducers)
// ------------------------------------------------------------

// Save the cart in the browser so it stays after a refresh
const STORAGE_KEY = 'fp_cart';
const saveCart = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

const emptyCart = { items: [], isDrawerOpen: false, isLoading: false };

const CartSlice = createSlice({
  name: 'cart',
  initialState: {
    ...emptyCart,
    items: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  },

  reducers: {
    // Open or close the drawer (true / false)
    toggleCartDrawer: (state, action) => {
      state.isDrawerOpen = action.payload;
    },

    // Add a shirt, or +1 if it is already in the cart
    addToCart: (state, action) => {
      const shirt = action.payload;
      const existing = state.items.find((item) => item._id === shirt._id);

      if (existing) {
        existing.qty += 1;
      } else {
        state.items.push({ _id: shirt._id, title: shirt.title, price: shirt.price, qty: 1 });
      }
      saveCart(state.items);
    },

    // Change quantity by +1 or -1 (remove the item when it reaches 0)
    updateCartQty: (state, action) => {
      const item = state.items.find((x) => x._id === action.payload._id);
      if (!item) return;

      item.qty += action.payload.delta;

      if (item.qty <= 0) {
        state.items = state.items.filter((x) => x._id !== item._id);
      }
      saveCart(state.items);
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: empty the cart so the next person starts fresh
      .addCase(logout, () => {
        saveCart([]);
        return emptyCart;
      })

      // Paying
      .addCase(checkout.pending, (state) => {
        state.isLoading = true;
      })
      // After payment: empty the cart and close the drawer
      .addCase(checkout.fulfilled, (state) => {
        state.items = [];
        state.isDrawerOpen = false;
        state.isLoading = false;
        saveCart([]);
      })
      .addCase(checkout.rejected, (state) => {
        state.isLoading = false;
      });
  }
});

// ------------------------------------------------------------
// 4. Exports
// ------------------------------------------------------------
export const { toggleCartDrawer, addToCart, updateCartQty } = CartSlice.actions;
export default CartSlice.reducer;
```

- [ ] **Step 8.3: Write `client/src/components/CartDrawer.jsx`**

```jsx
// ============================================================
// CartDrawer: the sliding shopping cart (members only)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector, useDispatch } from 'react-redux';
import { FaTimes } from 'react-icons/fa';
import { toggleCartDrawer, updateCartQty, checkout } from '../features/CartSlice';
import { addToast } from '../features/ToastSlice';

// ------------------------------------------------------------
// 2. CartDrawer component
// ------------------------------------------------------------
const CartDrawer = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { items, isDrawerOpen, isLoading } = useSelector((state) => state.cart);
  const user = useSelector((state) => state.user.user);

  // --- Totals ---
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  // --- Functions ---

  // Pay: create a bill in the database
  const handleCheckout = async () => {
    const bill = {
      userId: user._id,
      customerName: user.name || user.username,
      email: user.email,
      items: items.map((item) => `${item.title} (x${item.qty})`).join(', '),
      total: Number(total.toFixed(2)),
      status: 'Paid'
    };

    const result = await dispatch(checkout(bill));
    if (checkout.fulfilled.match(result)) {
      dispatch(addToast(`Bill created: $${Number(result.payload.total).toFixed(2)}`));
    } else {
      dispatch(addToast(`Checkout error: ${result.payload}`));
    }
  };

  // --- Render ---
  return (
    <>
      {/* ---------------- Dark background (click to close) ---------------- */}
      {isDrawerOpen && (
        <div onClick={() => dispatch(toggleCartDrawer(false))} className="fixed inset-0 bg-black/40 z-40" />
      )}

      {/* ---------------- Drawer ---------------- */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white border-l border-slate-200 z-50 transition-transform duration-200 flex flex-col ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* ---------------- Title ---------------- */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-sm text-slate-900">Shopping Cart</span>
          <button onClick={() => dispatch(toggleCartDrawer(false))} className="text-slate-500 hover:text-black cursor-pointer">
            <FaTimes />
          </button>
        </div>

        {/* ---------------- Cart items ---------------- */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 && <div className="text-center text-xs text-slate-400 py-10">Cart is empty.</div>}

          {items.map((item) => (
            <div key={item._id} className="p-2 border border-slate-200 rounded flex justify-between items-center text-xs">
              <div className="flex-1 pr-2">
                <div className="font-bold text-slate-900">{item.title}</div>
                <div className="text-slate-500 font-mono">${(item.price * item.qty).toFixed(2)}</div>
              </div>

              <div className="flex items-center space-x-1.5">
                <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer">-</button>
                <span className="w-4 text-center font-mono">{item.qty}</span>
                <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))} className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer">+</button>
              </div>
            </div>
          ))}
        </div>

        {/* ---------------- Totals + pay button ---------------- */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Tax (5%)</span>
            <span>${tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || isLoading}
            className="w-full py-2.5 text-white font-medium text-xs mt-2 cursor-pointer bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      </div>
    </>
  );
};

export default CartDrawer;
```

- [ ] **Step 8.4: Write `client/src/pages/StoreMember.jsx`**

```jsx
// ============================================================
// Route: /store
// Member page: t-shirt catalog loaded from the database
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts } from '../features/TshirtSlice';
import { addToCart, toggleCartDrawer } from '../features/CartSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. StoreMember component
// ------------------------------------------------------------
const StoreMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { tshirts, isLoading, isError, message } = useSelector((state) => state.tshirt);

  // --- Effects ---
  // READ: load the t-shirts when the page opens
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // --- Functions ---

  // Add a shirt to the cart and show a message
  const handleAddToCart = (shirt) => {
    dispatch(addToCart(shirt));
    dispatch(addToast(`Added ${shirt.title}`));
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">T-Shirt Store</h2>
          <p className="text-xs text-slate-500">Training t-shirts designed for workouts.</p>
        </div>
        <button onClick={() => dispatch(toggleCartDrawer(true))} className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer">
          View Cart
        </button>
      </div>

      {/* ---------------- Error / loading / empty messages ---------------- */}
      {isError && <ErrorBox message={message} />}
      {isLoading && tshirts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">Loading t-shirts...</p>}
      {!isLoading && tshirts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">No t-shirts available.</p>}

      {/* ---------------- Shirts grid ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tshirts.map((shirt) => (
          <div key={shirt._id} className="flat-box overflow-hidden flex flex-col justify-between">
            <div className="bg-slate-100 h-52 overflow-hidden border-b border-slate-200">
              <img src={shirt.image} alt={shirt.title} className="w-full h-full object-cover" />
            </div>

            <div className="p-3 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase font-mono">{shirt.color}</div>
              <div className="font-bold text-xs text-slate-900">{shirt.title}</div>
              <div className="text-xs text-slate-500">{shirt.desc}</div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">${Number(shirt.price).toFixed(2)}</span>
              <button onClick={() => handleAddToCart(shirt)} className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer">
                Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default StoreMember;
```

- [ ] **Step 8.5: Write `client/src/pages/TshirtsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/tshirts
// Admin page: CRUD for t-shirts (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts, addTshirt, updateTshirt, deleteTshirt, resetTshirtStatus } from '../features/TshirtSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { title: '', price: '', stock: '', color: '', image: '', desc: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. TshirtsAdmin component
// ------------------------------------------------------------
const TshirtsAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { tshirts, isLoading, isError, message } = useSelector((state) => state.tshirt);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new t-shirt
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the t-shirts when the page opens
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add T-Shirt": open an empty form
  const handleAdd = () => {
    dispatch(resetTshirtStatus());
    setEditId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Edit": open the form with the t-shirt's data
  const handleEdit = (tshirt) => {
    dispatch(resetTshirtStatus());
    setEditId(tshirt._id);
    setForm({ ...emptyForm, ...tshirt });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE
  const handleSave = async (e) => {
    e.preventDefault();
    const action = editId ? updateTshirt : addTshirt;
    const result = await dispatch(editId ? updateTshirt({ ...form, _id: editId }) : addTshirt(form));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('T-Shirt saved'));
    }
  };

  // "Delete": DELETE
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this t-shirt?')) return;

    const result = await dispatch(deleteTshirt(id));
    if (deleteTshirt.fulfilled.match(result)) {
      dispatch(addToast('T-Shirt deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: t-shirts table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">T-Shirts ({tshirts.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add T-Shirt
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Shirt</th>
                <th className="px-4 py-2">Price</th>
                <th className="px-4 py-2">Stock</th>
                <th className="px-4 py-2">Color</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading t-shirts...</td>
                </tr>
              )}
              {!isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No t-shirts found.</td>
                </tr>
              )}

              {tshirts.map((tshirt) => (
                <tr key={tshirt._id}>
                  <td className="px-4 py-2 font-medium">{tshirt.title}</td>
                  <td className="px-4 py-2">${tshirt.price}</td>
                  <td className="px-4 py-2">{tshirt.stock}</td>
                  <td className="px-4 py-2">{tshirt.color}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(tshirt)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(tshirt._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE / UPDATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">{editId ? 'Edit T-Shirt' : 'Add T-Shirt'}</h3>
            {isError && <ErrorBox message={message} />}

            <input name="title" value={form.title} onChange={handleChange} placeholder="Title" required className={inputClass} />
            <input name="price" type="number" step="0.01" value={form.price} onChange={handleChange} placeholder="Price" required className={inputClass} />
            <input name="stock" type="number" value={form.stock} onChange={handleChange} placeholder="Stock" required className={inputClass} />
            <input name="color" value={form.color} onChange={handleChange} placeholder="Color" required className={inputClass} />
            <input name="image" type="url" value={form.image} onChange={handleChange} placeholder="Photo URL" required className={inputClass} />
            <input name="desc" value={form.desc} onChange={handleChange} placeholder="Description" className={inputClass} />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default TshirtsAdmin;
```

- [ ] **Step 8.6: Write `client/src/store.js`**

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import cart from './features/CartSlice';
import fitness from './features/FitnessSlice';
import toast from './features/ToastSlice';
import workout from './features/WorkoutSlice';
import tshirt from './features/TshirtSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, cart, fitness, toast, workout, tshirt }
});
```

- [ ] **Step 8.7: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 8.8: Browser check**

1. As `admin` → **Inventory**: 4 rows. Add "Plan Tee", price 10, stock 5, Red, image `https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500`, → 5 rows. Edit price to 12.5 → row shows `$12.5`. Delete → 4 rows.
2. As `alexsmith` → **T-Shirts**: 4 cards with photos. **Add to Cart** twice on one shirt, once on another → cart badge `3`. Open cart: `-` / `+` change quantities; reaching 0 removes the item. **Complete Order & Generate Bill** → toast "Bill created: $…", cart empties and closes.
3. Sign out → sign in again as `alexsmith` → cart badge `0` (cart cleared on logout).

- [ ] **Step 8.9: Commit**

```bash
git add client/src/features/TshirtSlice.js client/src/features/CartSlice.js client/src/components/CartDrawer.jsx client/src/pages/StoreMember.jsx client/src/pages/TshirtsAdmin.jsx client/src/store.js
git commit -F - <<'EOF'
refactor(client): add TshirtSlice; cart uses _id and sends userId

- Store and inventory pages load t-shirts per page
- Cart items keyed by _id, stored under fp_cart, cleared on logout
- Checkout sends the buyer's userId with the bill

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 9: RecordSlice and record pages

**Files:**
- Create: `client/src/features/RecordSlice.js`
- Rewrite: `client/src/pages/CalculatorsMember.jsx`, `client/src/pages/RecordsAdmin.jsx`, `client/src/store.js`

- [ ] **Step 9.1: Create `client/src/features/RecordSlice.js`**

```js
// ============================================================
// RecordSlice: saved body measurement records (Create, Read, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// READ: with a userId -> only that member's records; without -> all records (admin)
export const getRecords = createAsyncThunk('record/getRecords', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `/api/records?userId=${userId}` : '/api/records';
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE (the server calculates the BMI)
export const addRecord = createAsyncThunk('record/addRecord', async (record, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/records', record);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteRecord = createAsyncThunk('record/deleteRecord', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/records/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  records: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Every request goes through the same three steps
const startLoading = (state) => {
  state.isLoading = true;
  state.isSuccess = false;
  state.isError = false;
  state.message = '';
};
const finishLoading = (state) => {
  state.isLoading = false;
  state.isSuccess = true;
};
const setError = (state, action) => {
  state.isLoading = false;
  state.isError = true;
  state.message = action.payload;
};

const RecordSlice = createSlice({
  name: 'record',
  initialState,

  reducers: {
    resetRecordStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getRecords.pending, startLoading)
      .addCase(getRecords.fulfilled, (state, action) => {
        finishLoading(state);
        state.records = action.payload;
      })
      .addCase(getRecords.rejected, setError)

      // CREATE: add the new record at the top of the list
      .addCase(addRecord.pending, startLoading)
      .addCase(addRecord.fulfilled, (state, action) => {
        finishLoading(state);
        state.records.unshift(action.payload);
      })
      .addCase(addRecord.rejected, setError)

      // DELETE: remove the record from the list
      .addCase(deleteRecord.pending, startLoading)
      .addCase(deleteRecord.fulfilled, (state, action) => {
        finishLoading(state);
        state.records = state.records.filter((r) => r._id !== action.payload);
      })
      .addCase(deleteRecord.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetRecordStatus } = RecordSlice.actions;
export default RecordSlice.reducer;
```

- [ ] **Step 9.2: Write `client/src/pages/CalculatorsMember.jsx`**

```jsx
// ============================================================
// Route: /calculators
// Member page: BMI, calories, and steps calculators + saved records (Create, Read, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, deleteRecord } from '../features/RecordSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const inputClass = 'w-full px-3 py-1.5 text-sm flat-input';

// ------------------------------------------------------------
// 3. CalculatorsMember component
// ------------------------------------------------------------
const CalculatorsMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isError, message } = useSelector((state) => state.record);

  // --- Page state (what the user types) ---
  const [form, setForm] = useState({
    height: 175,
    weight: 70,
    age: 26,
    gender: 'male',
    goal: 0,
    activity: 10000,
    fatLoss: false
  });

  // --- Effects ---
  // READ: load this member's saved records when the page opens
  useEffect(() => {
    dispatch(getRecords(user._id));
  }, [dispatch, user._id]);

  // --- Calculations (updated automatically when the form changes) ---
  const height = Number(form.height);
  const weight = Number(form.weight);
  const age = Number(form.age);

  const bmi = height > 0 && weight > 0 ? Number((weight / ((height / 100) * (height / 100))).toFixed(1)) : 0;
  const bmiStatus = bmi === 0 ? '-' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

  const bmr = 10 * weight + 6.25 * height - 5 * age + (form.gender === 'male' ? 5 : -161);
  const calories = Math.round(bmr * 1.4 + Number(form.goal));

  const steps = Number(form.activity) + (form.fatLoss ? 2000 : 0);

  // --- Functions ---

  // Update one field when the user types
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // CREATE: save the results as a new record
  const handleSave = async () => {
    if (height <= 0 || weight <= 0) {
      dispatch(addToast('Please enter valid height and weight'));
      return;
    }

    const result = await dispatch(addRecord({ userId: user._id, height, weight, calories, steps }));
    if (addRecord.fulfilled.match(result)) {
      dispatch(addToast('Record saved'));
    }
  };

  // DELETE: remove a record
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;

    const result = await dispatch(deleteRecord(id));
    if (deleteRecord.fulfilled.match(result)) {
      dispatch(addToast('Record deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Personal Health &amp; Weight Management</h2>
        <p className="text-xs text-slate-500">Change the values and the results update automatically.</p>
      </div>

      {/* ---------------- The three calculators ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ---------------- BMI ---------------- */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">BMI Calculator</h3>

          <label className="block text-xs text-slate-600">Height (cm)</label>
          <input type="number" name="height" value={form.height} onChange={handleChange} className={inputClass} />

          <label className="block text-xs text-slate-600">Weight (kg)</label>
          <input type="number" name="weight" value={form.weight} onChange={handleChange} className={inputClass} />

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
            <div className="flex justify-between"><span>Score:</span><b>{bmi}</b></div>
            <div className="flex justify-between"><span>Status:</span><b>{bmiStatus}</b></div>
          </div>
        </div>

        {/* ---------------- Calories ---------------- */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Calorie Calculator</h3>

          <label className="block text-xs text-slate-600">Age</label>
          <input type="number" name="age" value={form.age} onChange={handleChange} className={inputClass} />

          <label className="block text-xs text-slate-600">Gender</label>
          <select name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          <label className="block text-xs text-slate-600">Goal</label>
          <select name="goal" value={form.goal} onChange={handleChange} className={inputClass}>
            <option value="-400">Weight Loss (-400 kcal)</option>
            <option value="0">Maintenance</option>
            <option value="350">Muscle Gain (+350 kcal)</option>
          </select>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between"><span>Target:</span><b>{calories} kcal</b></div>
          </div>
        </div>

        {/* ---------------- Steps ---------------- */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Daily Step Target</h3>

          <label className="block text-xs text-slate-600">Activity Level</label>
          <select name="activity" value={form.activity} onChange={handleChange} className={inputClass}>
            <option value="7000">Low Activity</option>
            <option value="10000">Moderate Activity</option>
            <option value="13000">High Activity</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" name="fatLoss" checked={form.fatLoss} onChange={handleChange} />
            My focus is fat loss (+2000 steps)
          </label>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between"><span>Target:</span><b>{steps} steps</b></div>
          </div>
        </div>
      </div>

      {/* ---------------- Error from the server ---------------- */}
      {isError && <ErrorBox message={message} />}

      {/* ---------------- Save button ---------------- */}
      <div className="flat-box p-4 flex items-center justify-between">
        <p className="text-xs text-slate-500">Save these results to your account ({user.email}).</p>
        <button onClick={handleSave} disabled={isLoading} className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer">
          Save Record
        </button>
      </div>

      {/* ---------------- Saved records table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">My Measurement History</div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No saved records yet.</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                  <td className="px-4 py-2 text-slate-400">{record.date}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => handleDelete(record._id)} className="text-red-500 hover:text-red-700 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default CalculatorsMember;
```

- [ ] **Step 9.3: Write `client/src/pages/RecordsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/records
// Admin page: Create and Read measurement records of all members (no edit or delete yet)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, resetRecordStatus } from '../features/RecordSlice';
import { getUsers } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { userId: '', height: '', weight: '', calories: '', steps: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. RecordsAdmin component
// ------------------------------------------------------------
const RecordsAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { records, isLoading, isError, message } = useSelector((state) => state.record);
  const users = useSelector((state) => state.user.users);

  // Only members and trainers own measurement records
  const members = users.filter((u) => u.role !== 'Admin');

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load all records, and the users for the member dropdown
  useEffect(() => {
    dispatch(getRecords());
    dispatch(getUsers());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add Record": open an empty form
  const handleAdd = () => {
    dispatch(resetRecordStatus());
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Save": CREATE (the server calculates the BMI)
  const handleSave = async (e) => {
    e.preventDefault();
    const result = await dispatch(addRecord(form));
    if (addRecord.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Record saved'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: records table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Measurement Records ({records.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add Record
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Member</th>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  {/* userId was filled in by the server with the member's name and email */}
                  <td className="px-4 py-2 font-medium">
                    {record.userId?.name || record.userId?.username || 'Deleted user'}
                    <span className="block text-[10px] text-slate-400 font-mono">{record.userId?.email}</span>
                  </td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">Add Record</h3>
            {isError && <ErrorBox message={message} />}

            {/* Pick the member from a list (a MongoDB _id cannot be typed by hand) */}
            <select name="userId" value={form.userId} onChange={handleChange} required className={inputClass}>
              <option value="">Select a member...</option>
              {members.map((u) => (
                <option key={u._id} value={u._id}>{u.name || u.username} ({u.email})</option>
              ))}
            </select>

            <input name="height" type="number" step="any" value={form.height} onChange={handleChange} placeholder="Height (cm)" required className={inputClass} />
            <input name="weight" type="number" step="any" value={form.weight} onChange={handleChange} placeholder="Weight (kg)" required className={inputClass} />
            <input name="calories" type="number" value={form.calories} onChange={handleChange} placeholder="Calories" required className={inputClass} />
            <input name="steps" type="number" value={form.steps} onChange={handleChange} placeholder="Steps" required className={inputClass} />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default RecordsAdmin;
```

- [ ] **Step 9.4: Write `client/src/store.js`**

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import cart from './features/CartSlice';
import fitness from './features/FitnessSlice';
import toast from './features/ToastSlice';
import workout from './features/WorkoutSlice';
import tshirt from './features/TshirtSlice';
import record from './features/RecordSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, cart, fitness, toast, workout, tshirt, record }
});
```

- [ ] **Step 9.5: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 9.6: Browser check**

1. As `alexsmith` → **Calculators**: history shows 1 seeded record (175 cm / 70 kg, BMI 22.9). Set height 180, weight 80 → **Save Record** → toast "Record saved", new top row BMI 24.7. **Delete** it → toast "Record deleted".
2. As `admin` → **Records**: 2 rows, member column shows "Alex Smith / alex@fitpulse.io" and "Sara Jones / sara@fitpulse.io". **+ Add Record**: dropdown lists members and trainers (not the admin). Pick Sara, 165 / 60 / 2000 / 8000 → toast "Record saved", new row "Sara Jones", BMI 22.

- [ ] **Step 9.7: Commit**

```bash
git add client/src/features/RecordSlice.js client/src/pages/CalculatorsMember.jsx client/src/pages/RecordsAdmin.jsx client/src/store.js
git commit -F - <<'EOF'
refactor(client): add RecordSlice; admin picks the member from a list

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 10: BillSlice, bills page and profile

**Files:**
- Create: `client/src/features/BillSlice.js`, `client/src/validations/ChangePasswordValidation.js`
- Rewrite: `client/src/pages/BillsAdmin.jsx`, `client/src/pages/ProfileMember.jsx`, `client/src/store.js`

- [ ] **Step 10.1: Create `client/src/features/BillSlice.js`**

```js
// ============================================================
// BillSlice: invoices from the database (Read)
// New bills are created by the cart checkout (see CartSlice)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';
import { checkout } from './CartSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunk (talk to the server)
// ------------------------------------------------------------

// READ: with a userId -> only that member's bills; without -> all bills (admin)
export const getBills = createAsyncThunk('bill/getBills', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `/api/bills?userId=${userId}` : '/api/bills';
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  bills: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

const BillSlice = createSlice({
  name: 'bill',
  initialState,

  reducers: {
    resetBillStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getBills.pending, (state) => {
        state.isLoading = true;
        state.isSuccess = false;
        state.isError = false;
        state.message = '';
      })
      .addCase(getBills.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.bills = action.payload;
      })
      .addCase(getBills.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Checkout done: add the new bill at the top of the list
      .addCase(checkout.fulfilled, (state, action) => {
        state.bills.unshift(action.payload);
      });
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetBillStatus } = BillSlice.actions;
export default BillSlice.reducer;
```

- [ ] **Step 10.2: Create `client/src/validations/ChangePasswordValidation.js`**

```js
import * as yup from 'yup';

// Rules for the change password form (the server checks them again)
export const ChangePasswordValidation = yup.object().shape({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: yup.string().required('New password is required').min(6, 'New password must be at least 6 characters'),
  confirmPassword: yup.string().required('Please confirm the new password').oneOf([yup.ref('newPassword')], 'New passwords do not match')
});
```

- [ ] **Step 10.3: Write `client/src/pages/BillsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/bills
// Admin page: read-only list of invoices created by member checkouts
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FaLock } from 'react-icons/fa';
import { getBills } from '../features/BillSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Short invoice number from the last 6 characters of the MongoDB _id
const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;

// ------------------------------------------------------------
// 3. BillsAdmin component
// ------------------------------------------------------------
const BillsAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { bills, isLoading, isError, message } = useSelector((state) => state.bill);

  // --- Effects ---
  // READ: load every bill when the page opens
  useEffect(() => {
    dispatch(getBills());
  }, [dispatch]);

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && <ErrorBox message={message} />}

      <div className="flat-box overflow-hidden">
        {/* ---------------- Title ---------------- */}
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div>
            <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({bills.length})</span>
            <p className="text-[11px] text-slate-500">System-generated order invoices (read-only audit).</p>
          </div>
          <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-xs font-mono rounded inline-flex items-center gap-1">
            <FaLock className="text-[10px]" />Read-Only Audit
          </span>
        </div>

        {/* ---------------- Table ---------------- */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <tr key={bill._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                  <td className="px-4 py-2">
                    {bill.customerName}
                    <span className="block text-[10px] text-slate-400">{bill.email}</span>
                  </td>
                  <td className="px-4 py-2 max-w-xs truncate text-slate-600">{bill.items}</td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">{bill.date}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        bill.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {bill.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default BillsAdmin;
```

- [ ] **Step 10.4: Write `client/src/pages/ProfileMember.jsx`**

```jsx
// ============================================================
// Route: /profile
// Member page: view personal details (read-only), change password, and view bills
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { changePassword, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/BillSlice';
import { addToast } from '../features/ToastSlice';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_PASSWORD_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// Short invoice number from the last 6 characters of the MongoDB _id
const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;

// ------------------------------------------------------------
// 3. ProfileMember component
// ------------------------------------------------------------
const ProfileMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { user, isLoading, isError, message } = useSelector((state) => state.user);
  const {
    bills,
    isLoading: billsLoading,
    isError: billsError,
    message: billsMessage
  } = useSelector((state) => state.bill);

  // --- Effects ---
  // When the page opens: clear old messages and load this member's bills
  useEffect(() => {
    dispatch(resetStatus());
    dispatch(getBills(user._id));
  }, [dispatch, user._id]);

  // --- Functions ---

  // Runs after Formik has checked the fields with ChangePasswordValidation
  const handlePasswordSubmit = async (values, { resetForm }) => {
    dispatch(resetStatus());

    const result = await dispatch(
      changePassword({
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );

    if (changePassword.fulfilled.match(result)) {
      resetForm();
      dispatch(addToast(result.payload));
    }
  };

  // --- User detail rows (read-only) ---
  const details = [
    ['User ID', user._id],
    ['Username', user.username],
    ['Full Name', user.name || '-'],
    ['Email', user.email],
    ['Phone', user.phone || '-'],
    ['Role', user.role]
  ];

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">View your account details, update your password, and check your bills.</p>
      </div>

      {/* ---------------- Details (read-only) + Change password ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ---------------- Account details ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <span className="font-bold text-xs text-slate-800">Account Details</span>
            <span className="px-2 py-0.5 bg-slate-200 text-slate-700 text-[10px] font-mono rounded">Read-Only</span>
          </div>

          <div className="p-4 divide-y divide-slate-100 text-xs">
            {details.map(([label, value]) => (
              <div key={label} className="py-2.5 flex justify-between items-center gap-4">
                <span className="text-slate-500">{label}</span>
                <span className="font-semibold text-slate-900 text-right break-all">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ---------------- Change password ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Change Password</span>
          </div>

          <Formik initialValues={EMPTY_PASSWORD_FORM} validationSchema={ChangePasswordValidation} onSubmit={handlePasswordSubmit}>
            <Form noValidate className="p-4 space-y-3">
              {isError && <ErrorBox message={message} />}

              <div>
                <label htmlFor="currentPassword" className={labelClass}>Current Password</label>
                <Field id="currentPassword" name="currentPassword" type="password" className={inputClass} />
                <ErrorMessage name="currentPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="newPassword" className={labelClass}>New Password</label>
                <Field id="newPassword" name="newPassword" type="password" className={inputClass} />
                <ErrorMessage name="newPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>Confirm New Password</label>
                <Field id="confirmPassword" name="confirmPassword" type="password" className={inputClass} />
                <ErrorMessage name="confirmPassword" component="p" className={errorClass} />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
              >
                {isLoading ? 'Updating...' : 'Update Password'}
              </button>
            </Form>
          </Formik>
        </div>
      </div>

      {/* ---------------- My Bills ---------------- */}
      {billsError && <ErrorBox message={billsMessage} />}

      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">My Bills ({bills.length})</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {billsLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                </tr>
              )}
              {!billsLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <tr key={bill._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                  <td className="px-4 py-2 text-slate-600">{bill.items}</td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">{bill.date}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        bill.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {bill.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default ProfileMember;
```

- [ ] **Step 10.5: Write `client/src/store.js`**

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import cart from './features/CartSlice';
import fitness from './features/FitnessSlice';
import toast from './features/ToastSlice';
import workout from './features/WorkoutSlice';
import tshirt from './features/TshirtSlice';
import record from './features/RecordSlice';
import bill from './features/BillSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, cart, fitness, toast, workout, tshirt, record, bill }
});
```

- [ ] **Step 10.6: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 10.7: Browser check**

1. As `alexsmith` → **Profile**: details show a 24-character User ID. **My Bills** shows the seeded bill plus the one from Task 8, with `INV-XXXXXX` numbers.
2. Change password with empty fields → three Yup messages. Current `wrong-pass`, new `newpass123` twice → red box "Current password is incorrect". Current `password123`, new `newpass123` twice → toast "Password updated successfully", fields cleared.
3. Sign out, log in as `alexsmith` / `newpass123` → works. Change it back to `password123` the same way.
4. Buy one shirt from **T-Shirts** → open **Profile** → the new bill is at the top of My Bills.
5. As `admin` → **Invoices**: every bill (both members' and the new ones) with customer name and email.

- [ ] **Step 10.8: Commit**

```bash
git add client/src/features/BillSlice.js client/src/validations/ChangePasswordValidation.js client/src/pages/BillsAdmin.jsx client/src/pages/ProfileMember.jsx client/src/store.js
git commit -F - <<'EOF'
refactor(client): add BillSlice; profile password form uses Formik + Yup

- Bills are read by userId (not email) and the new bill appears after checkout
- Invoice numbers come from the bill's _id
- Change password uses ChangePasswordValidation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 11: Dashboard, remove FitnessSlice and the Font Awesome CDN

**Files:**
- Rewrite: `client/src/pages/DashboardAdmin.jsx`, `client/src/store.js`, `client/index.html`
- Delete: `client/src/features/FitnessSlice.js`

- [ ] **Step 11.1: Write `client/src/pages/DashboardAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin
// Admin page: overview with a card and a count for each section
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical } from 'react-icons/fa';
import { getBills } from '../features/BillSlice';
import { getUsers } from '../features/UserSlice';
import { getWorkouts } from '../features/WorkoutSlice';
import { getTshirts } from '../features/TshirtSlice';
import { getRecords } from '../features/RecordSlice';

// ------------------------------------------------------------
// 2. Constants: sections [count key, url, title, description, Icon]
// ------------------------------------------------------------
const SECTIONS = [
  ['bills', '/admin/bills', 'Billing & Invoices', 'Read-only audit log of customer checkout invoices', FaFileInvoiceDollar],
  ['users', '/admin/users', 'Users', 'Create and view member and trainer accounts', FaUsers],
  ['workouts', '/admin/workouts', 'Workouts', 'Manage workout routines and exercise plans', FaDumbbell],
  ['tshirts', '/admin/tshirts', 'T-Shirts Inventory', 'Manage store apparel, pricing, and stock', FaTshirt],
  ['records', '/admin/records', 'Measurement Records', 'Create and view member body measurement logs', FaNotesMedical]
];

// ------------------------------------------------------------
// 3. DashboardAdmin component
// ------------------------------------------------------------
const DashboardAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();

  // How many items each section has
  const counts = {
    bills: useSelector((state) => state.bill.bills.length),
    users: useSelector((state) => state.user.users.length),
    workouts: useSelector((state) => state.workout.workouts.length),
    tshirts: useSelector((state) => state.tshirt.tshirts.length),
    records: useSelector((state) => state.record.records.length)
  };

  // --- Effects ---
  // READ: load every collection so the counts are up to date
  useEffect(() => {
    dispatch(getBills());
    dispatch(getUsers());
    dispatch(getWorkouts());
    dispatch(getTshirts());
    dispatch(getRecords());
  }, [dispatch]);

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Top banner with counts ---------------- */}
      <div className="flat-box p-4 bg-slate-900 text-white flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-base font-bold">Admin Management Dashboard</h2>
          <p className="text-xs text-slate-400">Select a section below to manage database records.</p>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-mono">
          {SECTIONS.map(([key, , title]) => (
            <span key={key}>{title}: <b>{counts[key]}</b></span>
          ))}
        </div>
      </div>

      {/* ---------------- Section cards ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTIONS.map(([key, url, title, description, Icon]) => (
          <Link key={key} to={url} className="flat-box p-5 hover:border-slate-400 transition-colors flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
                <Icon />
              </div>
              <span className="text-xl font-bold font-mono text-slate-900">{counts[key]}</span>
            </div>

            <div>
              <h3 className="font-bold text-sm text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500 mt-1">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default DashboardAdmin;
```

- [ ] **Step 11.2: Write `client/src/store.js`** (final)

```js
// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import workout from './features/WorkoutSlice';
import tshirt from './features/TshirtSlice';
import record from './features/RecordSlice';
import bill from './features/BillSlice';
import cart from './features/CartSlice';
import toast from './features/ToastSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, workout, tshirt, record, bill, cart, toast }
});
```

- [ ] **Step 11.3: Delete FitnessSlice**

Run: `git rm client/src/features/FitnessSlice.js`
Expected: `rm 'client/src/features/FitnessSlice.js'`

- [ ] **Step 11.4: Write `client/index.html`** (Font Awesome CDN removed)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FitPulse - Health & Fitness Platform</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 11.5: Leftover checks**

```bash
grep -rn "FitnessSlice\|state\.fitness\|fetchData" client/src
grep -rn "fa-\|<i className" client/src client/index.html
grep -rnE "\.id\b" client/src --include=*.jsx --include=*.js | grep -v "toast.id"
grep -rnE "\bborder(-[trblxy])?\b" client/src --include=*.jsx | grep -vE "border-(slate|red|amber|white|black)" | grep -v "flat-"
```
Expected: the first three commands print nothing. The fourth (Tailwind 4 defaults un-coloured borders to the text colour) prints nothing, or only lines where a colour class sits elsewhere on the same element — check each line it prints and add a `border-slate-200` class to any element that has a border but no border colour.

- [ ] **Step 11.6: Build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 11.7: Browser check**

As `admin` → `/admin`: banner and cards show real counts (Invoices ≥ 3, Users ≥ 5, Workouts 6, T-Shirts 4, Records ≥ 3); every icon renders. Visit each member and admin page once: all icons show (no empty squares), and no page shows "Loading…" forever.

- [ ] **Step 11.8: Commit**

```bash
git add client/src/pages/DashboardAdmin.jsx client/src/store.js client/index.html
git commit -F - <<'EOF'
refactor(client): dashboard loads its own counts; remove FitnessSlice

- Store is now user, workout, tshirt, record, bill, cart, toast
- Font Awesome CDN removed; every icon comes from react-icons

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 12: README and full verification

**Files:**
- Rewrite: `README.md`

- [ ] **Step 12.1: Write `README.md`**

````markdown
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

## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React 19, Redux Toolkit, React Router 7, Formik + Yup, Tailwind CSS 4, react-icons, Axios, Vite |
| Backend | Node.js, Express 5, Mongoose 9, bcrypt, dotenv |
| Database | MongoDB Atlas |

## Project Structure

```
client/                 React app (Vite)
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox
  src/pages/            One file per screen (*Member.jsx, *Admin.jsx, Login, Register, ...)
  src/features/         Redux slices: User, Workout, Tshirt, Record, Bill, Cart, Toast
  src/validations/      Yup schemas used by the Formik forms
server/                 Express API
  index.js              All API routes (/api/...)
  models/               Mongoose models: Users, Workouts, Tshirts, Records, Bills
  seedData.js           Starter data, inserted once when a collection is empty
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
````

- [ ] **Step 12.2: Final server checks**

Restart `fitpulse-server`, then re-run every block of **Step 2.12**.
Expected: the same outputs as in Step 2.12, except the counts that the browser checks raised (users ≥ 5, records ≥ 3, bills ≥ 3).

- [ ] **Step 12.3: Final client build and lint**

Run: `npm --prefix client run build && npm --prefix client run lint`
Expected: both succeed.

- [ ] **Step 12.4: Final browser click-through**

In a fresh browser tab (`http://localhost:5173`):
1. Guest: Home, Login, Register and Reset Password render with icons; Yup messages appear on empty submits.
2. Member `alexsmith`: Calculators (save + delete a record), Workouts (filter + select), T-Shirts (add to cart, change quantity, checkout), Profile (new bill listed; password change and change back). `/admin/users` → "Access Restricted" page.
3. Sign out → sign in as `admin`: Dashboard counts, Invoices (all bills), Users (add one), Workouts and Inventory (add, edit, delete), Records (add one through the member dropdown).
4. **Data isolation:** sign out, sign in as `sarajones` → Calculators shows only Sara's records, Profile only Sara's bills, cart badge `0`.
5. Refresh while signed in → still signed in. Sign out → refresh → still signed out.

- [ ] **Step 12.5: Commit**

```bash
git add README.md
git commit -F - <<'EOF'
docs: update README for the new structure and starter accounts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline main..HEAD
```
Expected: 13 commits on `refactor/align-structure` (design doc, plan, and one per Task 2–12). Do **not** push — ask the user first.
