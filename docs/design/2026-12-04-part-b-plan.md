# Part B — Full CRUD, Validation and Business Logic Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every FitPulse collection full CRUD, enforce validation and business rules on the server, meet the handbook's ≥5-documents / Text-Number-Boolean-Date rule, and add a Radio group and Date-pickers.

**Architecture:** Rules live in the Mongoose schemas (with friendly messages) and run on every update; one `sendError()` helper turns failures into 400/404/500. All maths lives in a new `server/calculations.js`, shared by routes and seed. Checkout is computed entirely on the server from database prices and stock. The client gains update/delete thunks and edit/delete UI following Part A's slice pattern.

**Tech Stack:** Node 26, Express 5.3, Mongoose 9.11 · React 19, Redux Toolkit 2.13, Formik/Yup (unchanged), Tailwind 4, react-icons.

**Spec:** `docs/design/2026-12-04-part-b-crud-design.md`

---

## Ground rules

- Git Bash, from the repo root `fit-web-fullstack_c_2026/`, on branch `feature/part-b-crud`.
- Use `npm exec` / `npm run`, never `npx` (a broken old `npx` exists on this PC).
- Never open or print `server/.env`.
- The server and client run in the browser pane (`fitpulse-server`, `fitpulse-client` in `Final Project/.claude/launch.json`). After changing server code, restart `fitpulse-server`. If the server log says "Database connection error", restart it again (Atlas can refuse a first connection briefly).
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Starter accounts after Task 3: `admin`/`admin123`; `alexsmith`, `sarajones` (Trainer), `omarali`, `lailasaid` — all `password123`.

Shell helpers used by the curl checks (paste once per terminal):
```bash
API=http://localhost:3003/api
j() { node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log($1)"; }
send() { curl -s -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
status() { curl -s -o /dev/null -w '%{http_code}' -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
id_of() { send GET "$1" | j "d.find((x) => x.$2 === '$3')._id"; }
```

## File map

| File | Task | Responsibility |
|---|---|---|
| `server/calculations.js` (new) | 1 | BMI, calories, steps, bill totals |
| `server/models/*.js` | 2 | New fields + rules with messages |
| `server/seedData.js` | 3 | 5 users, 6 of each collection, numbers from calculations.js |
| `server/resetDb.js` (new), `server/package.json` | 3 | `npm run seed:reset` |
| `server/index.js` | 4 | `sendError`, new routes, checkout logic |
| `client/src/pages/WorkoutsAdmin.jsx`, `WorkoutsMember.jsx` | 5 | durationMins, needsEquipment |
| `client/src/utils/format.js` (new) | 6 | Date and bill display helpers |
| `client/src/features/CartSlice.js`, `components/CartDrawer.jsx`, `pages/StoreMember.jsx`, `pages/TshirtsAdmin.jsx` | 6 | Stock-aware store and cart, new checkout payload, availability and release date |
| `client/src/features/RecordSlice.js`, `pages/CalculatorsMember.jsx`, `pages/RecordsAdmin.jsx` | 7 | updateRecord, Radio, Date-picker, record edit/delete |
| `client/src/features/BillSlice.js`, `pages/BillsAdmin.jsx`, `pages/ProfileMember.jsx` | 8 | updateBill/deleteBill, item lists, paid status |
| `client/src/features/UserSlice.js`, `pages/UsersAdmin.jsx` | 9 | updateUser/deleteUser, edit/delete users |
| `README.md` | 10 | Reset script, accounts, structure |

---

### Task 1: Business logic — `server/calculations.js`

**Files:** Create `server/calculations.js`

- [ ] **Step 1.1: Write the check first (it must fail)**

Run:
```bash
cd server && node --input-type=module -e "
import assert from 'node:assert/strict';
import { calcBmi, calcCalories, calcSteps, calcBillTotals, calcRecordResults } from './calculations.js';
assert.equal(calcBmi(175, 70), 22.9);
assert.equal(calcBmi(180, 80), 24.7);
assert.equal(calcCalories({ weight: 70, height: 175, age: 26, gender: 'male', goal: 'maintain' }), 2336);
assert.equal(calcCalories({ weight: 70, height: 175, age: 26, gender: 'female', goal: 'lose' }), 1704);
assert.equal(calcSteps({ activity: 'moderate', fatLossFocus: false }), 10000);
assert.equal(calcSteps({ activity: 'low', fatLossFocus: true }), 9000);
assert.deepEqual(calcBillTotals([{ price: 24, qty: 3 }]), { subtotal: 72, tax: 3.6, total: 75.6 });
assert.deepEqual(calcBillTotals([{ price: 22, qty: 1 }, { price: 26, qty: 2 }]), { subtotal: 74, tax: 3.7, total: 77.7 });
assert.deepEqual(calcRecordResults({ height: 180, weight: 80, age: 30, gender: 'male', goal: 'gain', activity: 'high', fatLossFocus: true }), { bmi: 24.7, calories: 2842, steps: 15000 });
console.log('All calculations OK');
"; cd ..
```
Expected: an error `Cannot find module ... calculations.js`.

- [ ] **Step 1.2: Create `server/calculations.js`**

```js
// ============================================================
// calculations.js: all of FitPulse's business logic (the maths)
// Used by the routes in index.js and by the starter data in seedData.js,
// so the numbers saved in the database are always calculated the same way.
// ============================================================

// Round to a number of decimal places, e.g. round(2.345, 2) -> 2.35
const round = (value, decimals) => Number(value.toFixed(decimals));

// ------------------------------------------------------------
// Measurement records
// ------------------------------------------------------------

// Body Mass Index = weight (kg) / height (m) squared
export const calcBmi = (height, weight) => round(weight / (height / 100) ** 2, 1);

// How many calories each goal adds or removes per day
export const GOAL_CALORIES = { lose: -400, maintain: 0, gain: 350 };

// Daily calories: Mifflin-St Jeor BMR x 1.4 (light activity), then adjusted for the goal
export const calcCalories = ({ weight, height, age, gender, goal }) => {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
  return Math.round(bmr * 1.4) + GOAL_CALORIES[goal];
};

// Daily steps for each activity level
export const ACTIVITY_STEPS = { low: 7000, moderate: 10000, high: 13000 };

// Daily step target: the activity level's steps, +2000 when the focus is fat loss
export const calcSteps = ({ activity, fatLossFocus }) => ACTIVITY_STEPS[activity] + (fatLossFocus ? 2000 : 0);

// Every number saved with a measurement record
export const calcRecordResults = (record) => ({
  bmi: calcBmi(record.height, record.weight),
  calories: calcCalories(record),
  steps: calcSteps(record)
});

// ------------------------------------------------------------
// Bills
// ------------------------------------------------------------
export const TAX_RATE = 0.05;

// Bill totals from its items [{ price, qty }]
export const calcBillTotals = (items) => {
  const subtotal = round(items.reduce((sum, item) => sum + item.price * item.qty, 0), 2);
  const tax = round(subtotal * TAX_RATE, 2);
  return { subtotal, tax, total: round(subtotal + tax, 2) };
};
```

- [ ] **Step 1.3: Run the check again**

Run the command from Step 1.1.
Expected: `All calculations OK`

- [ ] **Step 1.4: Commit**

```bash
git add server/calculations.js
git commit -F - <<'EOF'
feat(server): add calculations.js for BMI, calories, steps and bill totals

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: Models with rules

**Files:** Rewrite `server/models/Users.js`, `Workouts.js`, `Tshirts.js`, `Records.js`, `Bills.js`

- [ ] **Step 2.1: Write the rule check first (it must fail on the old models)**

Run:
```bash
cd server && node --input-type=module -e "
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';
import BillModel from './models/Bills.js';
const firstError = (doc) => { const err = doc.validateSync(); return err ? Object.values(err.errors)[0].message : null; };
const id = new mongoose.Types.ObjectId();
const workout = { title: 'A', category: 'Cardio', difficulty: 'Easy', durationMins: 30, exercises: 'Run' };
assert.equal(firstError(new WorkoutModel(workout)), null);
assert.equal(firstError(new WorkoutModel({ ...workout, durationMins: 2 })), 'Duration must be at least 5 minutes');
assert.equal(firstError(new WorkoutModel({ ...workout, durationMins: 30.5 })), 'Duration must be a whole number of minutes');
assert.equal(firstError(new WorkoutModel({ ...workout, category: 'Yoga' })), 'Category must be Upper Body, Lower Body or Cardio');
const shirt = { title: 'T', price: 10, stock: 5, image: 'https://x.io/a.jpg' };
assert.equal(firstError(new TshirtModel(shirt)), null);
assert.equal(firstError(new TshirtModel({ ...shirt, price: -1 })), 'Price cannot be negative');
assert.equal(firstError(new TshirtModel({ ...shirt, stock: 2.5 })), 'Stock must be a whole number');
const record = { userId: id, height: 175, weight: 70, age: 26, gender: 'male' };
assert.equal(firstError(new RecordModel(record)), null);
assert.equal(firstError(new RecordModel({ ...record, date: new Date(Date.now() + 3 * 864e5) })), 'Date cannot be in the future');
assert.equal(firstError(new RecordModel({ ...record, gender: 'x' })), 'Gender must be male or female');
assert.equal(firstError(new RecordModel({ ...record, height: 300 })), 'Height must be at most 250 cm');
const bill = { userId: id, customerName: 'A', subtotal: 10, tax: 0.5, total: 10.5, items: [{ tshirtId: id, title: 'T', price: 10, qty: 1 }] };
assert.equal(firstError(new BillModel(bill)), null);
assert.equal(firstError(new BillModel({ ...bill, items: [] })), 'A bill needs at least one item');
assert.equal(firstError(new BillModel({ ...bill, items: [{ tshirtId: id, title: 'T', price: 10, qty: 11 }] })), 'Quantity must be at most 10');
const user = { username: 'abc', email: 'a@b.io', password: 'x' };
assert.equal(firstError(new UserModel(user)), null);
assert.equal(firstError(new UserModel({ ...user, email: 'bad' })), 'Enter a valid email');
assert.equal(firstError(new UserModel({ ...user, username: 'ab' })), 'Username must be at least 3 characters');
console.log('All model rules OK');
"; cd ..
```
Expected: an `AssertionError` (the old Workouts model has no `durationMins` rules).

- [ ] **Step 2.2: Write `server/models/Users.js`**

```js
import mongoose from 'mongoose';

// Users: everyone who can sign in (members, trainers and admins)
const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters']
  },
  name: { type: String, default: '', trim: true },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Enter a valid email']
  },
  phone: { type: String, default: '', trim: true },
  role: {
    type: String,
    default: 'Member',
    enum: { values: ['Member', 'Trainer', 'Admin'], message: 'Role must be Member, Trainer or Admin' }
  },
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
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [80, 'Title must be at most 80 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: { values: ['Upper Body', 'Lower Body', 'Cardio'], message: 'Category must be Upper Body, Lower Body or Cardio' }
  },
  difficulty: {
    type: String,
    required: [true, 'Difficulty is required'],
    enum: { values: ['Easy', 'Medium', 'Hard'], message: 'Difficulty must be Easy, Medium or Hard' }
  },
  durationMins: {
    type: Number,
    required: [true, 'Duration is required'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [180, 'Duration must be at most 180 minutes'],
    validate: { validator: Number.isInteger, message: 'Duration must be a whole number of minutes' }
  },
  exercises: { type: String, required: [true, 'Exercises are required'], trim: true },
  needsEquipment: { type: Boolean, default: false }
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
  title: { type: String, required: [true, 'Title is required'], trim: true },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  stock: {
    type: Number,
    required: [true, 'Stock is required'],
    min: [0, 'Stock cannot be negative'],
    validate: { validator: Number.isInteger, message: 'Stock must be a whole number' }
  },
  color: { type: String, default: 'Black', trim: true },
  image: { type: String, required: [true, 'Photo URL is required'], trim: true },
  desc: { type: String, default: '', trim: true },
  isAvailable: { type: Boolean, default: true },   // false = hidden from the store
  releaseDate: { type: Date, default: Date.now }    // the store shows "New" for 30 days after it
}, {
  timestamps: true
});

const TshirtModel = mongoose.model('Tshirts', TshirtSchema, 'Tshirts');
export default TshirtModel;
```

- [ ] **Step 2.5: Write `server/models/Records.js`**

```js
import mongoose from 'mongoose';

const ONE_DAY = 24 * 60 * 60 * 1000;

// Records: one saved set of body measurements.
// The member sends the inputs; bmi, calories and steps are calculated by the server (calculations.js).
const RecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: [true, 'Member is required'], index: true },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now,
    // One day of slack: a date picker's "YYYY-MM-DD" is read as midnight UTC, and Oman is UTC+4
    validate: { validator: (value) => value <= Date.now() + ONE_DAY, message: 'Date cannot be in the future' }
  },
  height: {
    type: Number,
    required: [true, 'Height is required'],
    min: [50, 'Height must be at least 50 cm'],
    max: [250, 'Height must be at most 250 cm']
  },
  weight: {
    type: Number,
    required: [true, 'Weight is required'],
    min: [20, 'Weight must be at least 20 kg'],
    max: [300, 'Weight must be at most 300 kg']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [10, 'Age must be at least 10'],
    max: [100, 'Age must be at most 100'],
    validate: { validator: Number.isInteger, message: 'Age must be a whole number' }
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: { values: ['male', 'female'], message: 'Gender must be male or female' }
  },
  goal: {
    type: String,
    default: 'maintain',
    enum: { values: ['lose', 'maintain', 'gain'], message: 'Goal must be lose, maintain or gain' }
  },
  activity: {
    type: String,
    default: 'moderate',
    enum: { values: ['low', 'moderate', 'high'], message: 'Activity must be low, moderate or high' }
  },
  fatLossFocus: { type: Boolean, default: false },

  // Calculated by the server, never taken from the request
  bmi: Number,
  calories: Number,
  steps: Number
}, {
  timestamps: true
});

const RecordModel = mongoose.model('Records', RecordSchema, 'Records');
export default RecordModel;
```

- [ ] **Step 2.6: Write `server/models/Bills.js`**

```js
import mongoose from 'mongoose';

// One line of a bill: which shirt, its price at the time of purchase, and how many
const BillItemSchema = new mongoose.Schema({
  tshirtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tshirts', required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    max: [10, 'Quantity must be at most 10'],
    validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' }
  }
}, { _id: false });

// Bills: an invoice created when a member checks out.
// customerName and email are copied from the user at the time of purchase.
// subtotal, tax and total are calculated by the server (calculations.js).
const BillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  customerName: { type: String, required: true },
  email: { type: String, default: '' },
  items: {
    type: [BillItemSchema],
    validate: { validator: (items) => items.length > 0, message: 'A bill needs at least one item' }
  },
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  isPaid: { type: Boolean, default: true },
  date: { type: Date, default: Date.now }
}, {
  timestamps: true
});

const BillModel = mongoose.model('Bills', BillSchema, 'Bills');
export default BillModel;
```

- [ ] **Step 2.7: Run the rule check again**

Run the command from Step 2.1.
Expected: `All model rules OK`

- [ ] **Step 2.8: Commit**

```bash
git add server/models
git commit -F - <<'EOF'
feat(server): add field rules and Boolean/Date fields to every model

- Workouts: durationMins (5-180), needsEquipment
- Tshirts: price/stock rules, isAvailable, releaseDate
- Records: calculator inputs, real date (no future), computed results
- Bills: item list, subtotal/tax/total, isPaid, real date
- Users: username length and email format

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Starter data and reset script

**Files:** Rewrite `server/seedData.js`; create `server/resetDb.js`; modify `server/package.json`

- [ ] **Step 3.1: Write `server/seedData.js`**

```js
// ============================================================
// seedData: starter data inserted ONCE when a collection is empty.
// Users and t-shirts go in first, so records and bills can point to their real _id.
// The numbers in records and bills come from calculations.js, just like new ones.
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
import { calcRecordResults, calcBillTotals } from './calculations.js';

// A date some days before today, so the starter data always looks recent
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

// ------------------------------------------------------------
// 2. Starter data
// ------------------------------------------------------------
const INITIAL_USERS = [
  { username: 'alexsmith', name: 'Alex Smith', email: 'alex@fitpulse.io', phone: '+1 415 555 2671', role: 'Member', password: 'password123' },
  { username: 'sarajones', name: 'Sara Jones', email: 'sara@fitpulse.io', phone: '+1 415 555 8923', role: 'Trainer', password: 'password123' },
  { username: 'omarali', name: 'Omar Ali', email: 'omar@fitpulse.io', phone: '+968 9100 1234', role: 'Member', password: 'password123' },
  { username: 'lailasaid', name: 'Laila Said', email: 'laila@fitpulse.io', phone: '+968 9200 5678', role: 'Member', password: 'password123' },
  { username: 'admin', name: 'System Admin', email: 'admin@fitpulse.io', phone: '+1 415 555 0000', role: 'Admin', password: 'admin123' }
];

const INITIAL_WORKOUTS = [
  { title: 'Chest & Arms Split', category: 'Upper Body', difficulty: 'Medium', durationMins: 45, needsEquipment: true, exercises: 'Bench Press 3x10, Incline Dumbbell Press 3x12, Push-ups 3x15, Bicep Curls 3x12.' },
  { title: 'Back & Shoulders', category: 'Upper Body', difficulty: 'Hard', durationMins: 50, needsEquipment: true, exercises: 'Pull-ups 4x8, Barbell Rows 4x10, Overhead Dumbbell Press 3x12, Lateral Raises 3x15.' },
  { title: 'Leg Day & Quads', category: 'Lower Body', difficulty: 'Hard', durationMins: 45, needsEquipment: true, exercises: 'Barbell Squats 4x8, Romanian Deadlifts 3x10, Lunges 3x12 per leg, Calf Raises 4x15.' },
  { title: 'Glutes & Hamstrings', category: 'Lower Body', difficulty: 'Medium', durationMins: 40, needsEquipment: true, exercises: 'Hip Thrusts 4x12, Leg Curls 3x15, Bulgarian Split Squats 3x10/leg.' },
  { title: 'HIIT Cardio Sprint', category: 'Cardio', difficulty: 'Hard', durationMins: 25, needsEquipment: false, exercises: 'Sprint intervals (30s sprint, 30s walk x 10), Mountain Climbers 4x45s.' },
  { title: 'Steady State Cardio', category: 'Cardio', difficulty: 'Easy', durationMins: 35, needsEquipment: true, exercises: 'Incline Treadmill Walk at 12% incline, 5 km/h for 30 minutes.' }
];

const INITIAL_TSHIRTS = [
  { title: 'Black Performance Training Shirt', price: 24, stock: 30, color: 'Black', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80', desc: 'Breathable lightweight poly-blend workout t-shirt.', isAvailable: true, releaseDate: daysAgo(120) },
  { title: 'White Classic Cotton Gym Tee', price: 22, stock: 25, color: 'White', image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=500&auto=format&fit=crop&q=80', desc: 'Comfortable 100% pre-shrunk cotton athletic t-shirt.', isAvailable: true, releaseDate: daysAgo(90) },
  { title: 'Heather Grey Athletic T-Shirt', price: 25, stock: 18, color: 'Grey', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500&auto=format&fit=crop&q=80', desc: 'Stretch athletic cut shirt with sweat-wicking fabric.', isAvailable: true, releaseDate: daysAgo(60) },
  { title: 'Navy Blue Quick-Dry Training Tee', price: 26, stock: 3, color: 'Navy', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=500&auto=format&fit=crop&q=80', desc: 'Quick-drying active tee for high intensity training.', isAvailable: true, releaseDate: daysAgo(45) },
  { title: 'Olive Green Dri-Fit Tee', price: 23, stock: 15, color: 'Olive', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=500&auto=format&fit=crop&q=80', desc: 'Soft dri-fit fabric that keeps you cool during cardio.', isAvailable: true, releaseDate: daysAgo(7) },
  { title: 'Limited Edition Red Tee', price: 30, stock: 0, color: 'Red', image: 'https://images.unsplash.com/photo-1622445275463-afa2ab738c34?w=500&auto=format&fit=crop&q=80', desc: 'Limited run, back soon.', isAvailable: false, releaseDate: daysAgo(3) }
];

// Records name their owner by username; buildRecords() swaps it for the real _id
const INITIAL_RECORDS = [
  { username: 'alexsmith', date: daysAgo(30), height: 175, weight: 72, age: 26, gender: 'male', goal: 'lose', activity: 'moderate', fatLossFocus: true },
  { username: 'alexsmith', date: daysAgo(2), height: 175, weight: 70, age: 26, gender: 'male', goal: 'maintain', activity: 'moderate', fatLossFocus: false },
  { username: 'sarajones', date: daysAgo(10), height: 165, weight: 58, age: 29, gender: 'female', goal: 'maintain', activity: 'high', fatLossFocus: false },
  { username: 'omarali', date: daysAgo(20), height: 180, weight: 88, age: 34, gender: 'male', goal: 'lose', activity: 'low', fatLossFocus: true },
  { username: 'omarali', date: daysAgo(5), height: 180, weight: 85, age: 34, gender: 'male', goal: 'lose', activity: 'moderate', fatLossFocus: true },
  { username: 'lailasaid', date: daysAgo(8), height: 160, weight: 52, age: 22, gender: 'female', goal: 'gain', activity: 'moderate', fatLossFocus: false }
];

// Bills name the buyer by username and each shirt by title; buildBills() looks them up
const INITIAL_BILLS = [
  { username: 'alexsmith', date: daysAgo(40), isPaid: true, items: [{ title: 'Black Performance Training Shirt', qty: 1 }] },
  { username: 'alexsmith', date: daysAgo(6), isPaid: true, items: [{ title: 'White Classic Cotton Gym Tee', qty: 2 }, { title: 'Olive Green Dri-Fit Tee', qty: 1 }] },
  { username: 'sarajones', date: daysAgo(25), isPaid: false, items: [{ title: 'Heather Grey Athletic T-Shirt', qty: 2 }] },
  { username: 'omarali', date: daysAgo(15), isPaid: true, items: [{ title: 'Navy Blue Quick-Dry Training Tee', qty: 1 }] },
  { username: 'omarali', date: daysAgo(4), isPaid: false, items: [{ title: 'Black Performance Training Shirt', qty: 2 }] },
  { username: 'lailasaid', date: daysAgo(9), isPaid: true, items: [{ title: 'White Classic Cotton Gym Tee', qty: 1 }] }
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

// Hash every starter password before saving it
const hashPasswords = () =>
  Promise.all(INITIAL_USERS.map(async (user) => ({ ...user, password: await bcrypt.hash(user.password, 10) })));

const findUser = (users, username) => users.find((user) => user.username === username);

// Records: real userId + the numbers from calculations.js
const buildRecords = (users) =>
  INITIAL_RECORDS.map(({ username, ...record }) => ({
    ...record,
    userId: findUser(users, username)?._id,
    ...calcRecordResults(record)
  }));

// Bills: real userId, the buyer's name and email, real shirt ids and prices, totals from calculations.js
const buildBills = (users, tshirts) =>
  INITIAL_BILLS.map(({ username, items, ...bill }) => {
    const user = findUser(users, username);
    const billItems = items.map(({ title, qty }) => {
      const shirt = tshirts.find((t) => t.title === title);
      return { tshirtId: shirt?._id, title, price: shirt?.price, qty };
    });

    return {
      ...bill,
      userId: user?._id,
      customerName: user?.name,
      email: user?.email,
      items: billItems,
      ...calcBillTotals(billItems)
    };
  });

// ------------------------------------------------------------
// 4. Seed function (runs after the database connects, and from resetDb.js)
// ------------------------------------------------------------
export async function seedDatabase() {
  try {
    await seedIfEmpty(UserModel, hashPasswords, 'users');
    await seedIfEmpty(WorkoutModel, () => INITIAL_WORKOUTS, 'workouts');
    await seedIfEmpty(TshirtModel, () => INITIAL_TSHIRTS, 't-shirts');

    // Records and bills need the users and t-shirts that are now in the database
    const users = await UserModel.find();
    const tshirts = await TshirtModel.find();
    await seedIfEmpty(RecordModel, () => buildRecords(users), 'records');
    await seedIfEmpty(BillModel, () => buildBills(users, tshirts), 'bills');
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
}
```

- [ ] **Step 3.2: Create `server/resetDb.js`**

```js
// ============================================================
// resetDb.js: empty the FitPulse collections and insert the starter data again
// Run it with:  npm run seed:reset   (it uses the same server/.env as the server)
// ============================================================
import dns from 'node:dns';
import mongoose from 'mongoose';
import 'dotenv/config';

import UserModel from './models/Users.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';
import BillModel from './models/Bills.js';
import { seedDatabase } from './seedData.js';

// Same DNS fix as index.js (some networks cannot look up mongodb+srv:// addresses)
dns.setServers(['8.8.8.8', '8.8.4.4']);

const MODELS = [UserModel, WorkoutModel, TshirtModel, RecordModel, BillModel];

try {
  await mongoose.connect(process.env.MONGODB_URI);

  // Step 1: empty every collection
  for (const Model of MODELS) await Model.deleteMany({});
  console.log('Collections emptied');

  // Step 2: insert the starter data and show how many documents each collection has
  await seedDatabase();
  for (const Model of MODELS) console.log(`${Model.modelName}: ${await Model.countDocuments()}`);
} catch (err) {
  console.error('Reset failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
```

- [ ] **Step 3.3: Add the script to `server/package.json`**

In `"scripts"`, replace
```json
    "dev": "nodemon index.js"
```
with
```json
    "dev": "nodemon index.js",
    "seed:reset": "node resetDb.js"
```

- [ ] **Step 3.4: Run the reset**

Run: `npm --prefix server run seed:reset`
Expected (last lines):
```
Collections emptied
Seeding initial users...
Seeding initial workouts...
Seeding initial t-shirts...
Seeding initial records...
Seeding initial bills...
Users: 5
Workouts: 6
Tshirts: 6
Records: 6
Bills: 6
```

- [ ] **Step 3.5: Commit**

```bash
git add server/seedData.js server/resetDb.js server/package.json
git commit -F - <<'EOF'
feat(server): 6 starter documents per collection and npm run seed:reset

- Records and bills get their numbers from calculations.js
- Two more starter members (omarali, lailasaid)
- resetDb.js empties the collections and reseeds

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Routes, error handling and checkout

**Files:** Rewrite `server/index.js`

- [ ] **Step 4.1: Write `server/index.js`**

```js
// ============================================================
// FitPulse server (Node + Express + MongoDB)
// Read from top to bottom: Imports -> Setup -> Helpers -> Routes -> Start
// The rules for each field are in models/, the maths is in calculations.js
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
import { calcRecordResults, calcBillTotals } from './calculations.js';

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

// ------------------------------------------------------------
// 3. Helpers
// ------------------------------------------------------------
const MIN_PASSWORD_LENGTH = 6;
const MAX_ITEM_QTY = 10;

// For updates: send back the changed document, and check the model's rules on updates too
const UPDATE_OPTIONS = { returnDocument: 'after', runValidators: true };

// Case-insensitive exact match, so "Admin" also finds "admin"
const exactText = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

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

// Copy only the listed fields that the request actually sent,
// so an update keeps the old value of any field that was left out
const pickFields = (body, fields) =>
  Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));

// The record fields a member or admin may send (bmi, calories and steps are always calculated here)
const RECORD_FIELDS = ['date', 'height', 'weight', 'age', 'gender', 'goal', 'activity', 'fatLossFocus'];

// The user fields an admin may edit (the password is changed from the profile page)
const USER_EDIT_FIELDS = ['name', 'email', 'phone', 'role'];

// How many admins exist (there must always be at least one)
const countAdmins = () => UserModel.countDocuments({ role: 'Admin' });

// Send the right error response:
//   a model rule was broken      -> 400 with that rule's message
//   a bad id or a bad number     -> 400 "Invalid ..."
//   a duplicate username / email -> 400 "... already exists"
//   anything else                -> 500
const sendError = (res, err) => {
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    const message = first.name === 'CastError' ? `Invalid ${first.path}` : first.message;
    return res.status(400).json({ message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path === '_id' ? 'id' : err.path}` });
  }
  if (err.code === 11000) {
    return res.status(400).json({ message: `${Object.keys(err.keyValue)[0]} already exists` });
  }
  res.status(500).json({ message: err.message });
};

// ------------------------------------------------------------
// 4. Routes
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
    sendError(res, err);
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
    sendError(res, err);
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
    sendError(res, err);
  }
});

// ---------------- Users (CRUD) ----------------

// READ all (without passwords)
app.get('/api/users', async (req, res) => {
  try {
    res.json(await UserModel.find().select('-password').sort({ createdAt: -1 }));
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE (admin)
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
    sendError(res, err);
  }
});

// UPDATE (admin): name, email, phone and role. The password is changed from the profile page.
app.put('/api/users/:id', async (req, res) => {
  try {
    const changes = pickFields(req.body, USER_EDIT_FIELDS);
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Business rule: there must always be at least one Admin
    const losesAdmin = user.role === 'Admin' && changes.role !== undefined && changes.role !== 'Admin';
    if (losesAdmin && (await countAdmins()) === 1) {
      return res.status(400).json({ message: 'You cannot remove the role of the last Admin' });
    }

    user.set(changes);
    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE (admin): also deletes the user's records. Their bills stay for the invoice history.
app.delete('/api/users/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Business rule: there must always be at least one Admin
    if (user.role === 'Admin' && (await countAdmins()) === 1) {
      return res.status(400).json({ message: 'You cannot delete the last Admin' });
    }

    const { deletedCount } = await RecordModel.deleteMany({ userId: user._id });
    await user.deleteOne();
    res.json({ message: `User deleted (and ${deletedCount} records)` });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- Bills (checkout creates them; admin reads all, member reads own) ----------------

// READ all, or only one member's bills with ?userId=...
app.get('/api/bills', async (req, res) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    res.json(await BillModel.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE (checkout). The browser only sends { userId, items: [{ tshirtId, qty }] }.
// Names, prices, totals and stock all come from the database.
app.post('/api/bills', async (req, res) => {
  try {
    const { userId, items } = req.body;

    // Step 1: the buyer (name and email come from the database, not from the browser)
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Step 2: check every item against the database
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const billItems = [];
    for (const { tshirtId, qty } of items) {
      const shirt = await TshirtModel.findById(tshirtId);
      if (!shirt || !shirt.isAvailable) {
        return res.status(400).json({ message: 'One of the t-shirts is no longer available' });
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_ITEM_QTY) {
        return res.status(400).json({ message: `Quantity of ${shirt.title} must be between 1 and ${MAX_ITEM_QTY}` });
      }
      if (shirt.stock < qty) {
        return res.status(400).json({ message: `Only ${shirt.stock} left of ${shirt.title}` });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty });
    }

    // Step 3: totals from the real prices
    const totals = calcBillTotals(billItems);

    // Step 4: take the shirts out of stock (only while enough is left), then save the bill
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
    }

    const bill = await BillModel.create({
      userId: user._id,
      customerName: user.name || user.username,
      email: user.email,
      items: billItems,
      ...totals,
      isPaid: true
    });

    res.status(201).json(bill);
  } catch (err) {
    sendError(res, err);
  }
});

// UPDATE (admin): only the paid status. An invoice's items and totals never change.
app.put('/api/bills/:id', async (req, res) => {
  try {
    if (typeof req.body.isPaid !== 'boolean') {
      return res.status(400).json({ message: 'isPaid must be true or false' });
    }

    const bill = await BillModel.findByIdAndUpdate(req.params.id, { isPaid: req.body.isPaid }, UPDATE_OPTIONS);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    res.json(bill);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE (admin): removes the invoice only (stock is not put back)
app.delete('/api/bills/:id', async (req, res) => {
  try {
    const bill = await BillModel.findByIdAndDelete(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    res.json({ message: 'Bill deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- Workouts (CRUD) ----------------

// READ all
app.get('/api/workouts', async (req, res) => {
  try {
    res.json(await WorkoutModel.find().sort({ createdAt: -1 }));
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE
app.post('/api/workouts', async (req, res) => {
  try {
    const { title, category, difficulty, durationMins, exercises, needsEquipment } = req.body;
    const workout = await WorkoutModel.create({ title, category, difficulty, durationMins, exercises, needsEquipment });
    res.status(201).json(workout);
  } catch (err) {
    sendError(res, err);
  }
});

// UPDATE
app.put('/api/workouts/:id', async (req, res) => {
  try {
    const { title, category, difficulty, durationMins, exercises, needsEquipment } = req.body;
    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      { title, category, difficulty, durationMins, exercises, needsEquipment },
      UPDATE_OPTIONS
    );

    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json(workout);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    const workout = await WorkoutModel.findByIdAndDelete(req.params.id);
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    res.json({ message: 'Workout deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- T-shirts (CRUD) ----------------

// READ all
app.get('/api/tshirts', async (req, res) => {
  try {
    res.json(await TshirtModel.find().sort({ createdAt: -1 }));
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;
    const tshirt = await TshirtModel.create({ title, price, stock, color, image, desc, isAvailable, releaseDate });
    res.status(201).json(tshirt);
  } catch (err) {
    sendError(res, err);
  }
});

// UPDATE
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;
    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      { title, price, stock, color, image, desc, isAvailable, releaseDate },
      UPDATE_OPTIONS
    );

    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });
    res.json(tshirt);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const tshirt = await TshirtModel.findByIdAndDelete(req.params.id);
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });
    res.json({ message: 'T-shirt deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- Records (CRUD) ----------------

// READ: all records, or only one member's records with ?userId=...
// populate() replaces userId with the member's username, name and email
app.get('/api/records', async (req, res) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    const records = await RecordModel.find(filter).populate('userId', RECORD_USER_FIELDS).sort({ date: -1 });
    res.json(records);
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE: check the inputs, calculate the results, then save
app.post('/api/records', async (req, res) => {
  try {
    // Step 1: check the inputs against the model's rules
    const record = new RecordModel({ userId: req.body.userId, ...pickFields(req.body, RECORD_FIELDS) });
    await record.validate();
    if (!(await UserModel.exists({ _id: record.userId }))) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Step 2: calculate BMI, calories and steps on the server
    record.set(calcRecordResults(record));

    // Step 3: save, and send it back with the member's name and email
    await record.save();
    await record.populate('userId', RECORD_USER_FIELDS);
    res.status(201).json(record);
  } catch (err) {
    sendError(res, err);
  }
});

// UPDATE: same steps as CREATE (the owner of a record never changes)
app.put('/api/records/:id', async (req, res) => {
  try {
    const record = await RecordModel.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    record.set(pickFields(req.body, RECORD_FIELDS));
    await record.validate();
    record.set(calcRecordResults(record));
    await record.save();

    await record.populate('userId', RECORD_USER_FIELDS);
    res.json(record);
  } catch (err) {
    sendError(res, err);
  }
});

// DELETE
app.delete('/api/records/:id', async (req, res) => {
  try {
    const record = await RecordModel.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// ------------------------------------------------------------
// 5. Start the server
// ------------------------------------------------------------
app.listen(PORT, () => console.log(`FitPulse server running on port ${PORT}`));
```

- [ ] **Step 4.2: Syntax check and restart**

Run: `node --check server/index.js && echo OK` → `OK`.
Restart `fitpulse-server`. Expected log: `FitPulse server running on port 3003` then `Database connected` (no seeding: the collections are full).

- [ ] **Step 4.3: API checks**

Paste the shell helpers from "Ground rules", then run each block.

```bash
# Counts and shapes
for c in users workouts tshirts records bills; do send GET $c | j "'$c: ' + d.length"; done
send GET bills | j "'items ' + d[0].items.length + ', total ' + d[0].total + ', isPaid ' + typeof d[0].isPaid + ', real date ' + !isNaN(Date.parse(d[0].date))"
ALEX=$(id_of users username alexsmith); OMAR=$(id_of users username omarali); LAILA=$(id_of users username lailasaid); ADMIN=$(id_of users username admin)
NAVY=$(id_of tshirts color Navy); RED=$(id_of tshirts color Red)
```
Expected: `users: 5`, `workouts: 6`, `tshirts: 6`, `records: 6`, `bills: 6`, then `items 1, total …, isPaid boolean, real date true` (the first line's numbers depend on which bill is newest).

```bash
# Workouts: rules on create and update, 404 on a missing id
W='{"title":"Plan W","category":"Cardio","difficulty":"Easy","durationMins":30,"exercises":"Jog","needsEquipment":false}'
send POST workouts '{"title":"Plan W","category":"Cardio","difficulty":"Easy","durationMins":2,"exercises":"Jog"}' | j "d.message"
WID=$(send POST workouts "$W" | j "d._id")
send PUT workouts/$WID '{"title":"Plan W","category":"Cardio","difficulty":"Easy","durationMins":500,"exercises":"Jog"}' | j "d.message"
send PUT workouts/$WID '{"title":"Plan W2","category":"Cardio","difficulty":"Easy","durationMins":20,"exercises":"Jog","needsEquipment":true}' | j "d.title + ' ' + d.durationMins + ' ' + d.needsEquipment"
send DELETE workouts/$WID | j "d.message"
status DELETE workouts/$WID; echo
```
Expected: `Duration must be at least 5 minutes`, `Duration must be at most 180 minutes`, `Plan W2 20 true`, `Workout deleted`, `404`.

```bash
# T-shirts: rules and bad ids
send POST tshirts '{"title":"Plan T","price":-5,"stock":1,"image":"https://x.io/a.jpg"}' | j "d.message"
send PUT tshirts/not-an-id '{"title":"X"}' | j "d.message"
send POST tshirts '{"title":"Plan T","price":"abc","stock":1,"image":"https://x.io/a.jpg"}' | j "d.message"
```
Expected: `Price cannot be negative`, `Invalid id`, `Invalid price`.

```bash
# Records: rules, server-side results (a fake bmi is ignored), recalculated on update
FUTURE=$(node -p "new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10)")
send POST records "{\"userId\":\"$ALEX\",\"height\":175,\"weight\":70,\"age\":26,\"gender\":\"x\"}" | j "d.message"
send POST records "{\"userId\":\"$ALEX\",\"date\":\"$FUTURE\",\"height\":175,\"weight\":70,\"age\":26,\"gender\":\"male\"}" | j "d.message"
R=$(send POST records "{\"userId\":\"$ALEX\",\"height\":180,\"weight\":80,\"age\":30,\"gender\":\"male\",\"goal\":\"gain\",\"activity\":\"high\",\"fatLossFocus\":true,\"bmi\":99}")
echo "$R" | j "d.bmi + ' ' + d.calories + ' ' + d.steps + ' ' + d.userId.name"
RID=$(echo "$R" | j "d._id")
send PUT records/$RID '{"height":180,"weight":90,"age":30,"gender":"male","goal":"gain","activity":"high","fatLossFocus":true}' | j "d.bmi + ' ' + d.calories"
send DELETE records/$RID | j "d.message"
```
Expected: `Gender must be male or female`, `Date cannot be in the future`, `24.7 2842 15000 Alex Smith`, `27.8 2982`, `Record deleted`.

```bash
# Checkout: stock, availability, empty cart, server totals (the fake total is ignored)
send POST bills "{\"userId\":\"$ALEX\",\"items\":[{\"tshirtId\":\"$NAVY\",\"qty\":5}]}" | j "d.message"
send POST bills "{\"userId\":\"$ALEX\",\"items\":[{\"tshirtId\":\"$RED\",\"qty\":1}]}" | j "d.message"
send POST bills "{\"userId\":\"$ALEX\",\"items\":[]}" | j "d.message"
B=$(send POST bills "{\"userId\":\"$ALEX\",\"items\":[{\"tshirtId\":\"$NAVY\",\"qty\":2}],\"total\":0}")
echo "$B" | j "d.subtotal + ' ' + d.tax + ' ' + d.total + ' ' + d.customerName"
send GET tshirts | j "d.find((t) => t.color === 'Navy').stock"
BID=$(echo "$B" | j "d._id")
send PUT bills/$BID '{"isPaid":false}' | j "d.isPaid"
send PUT bills/$BID '{"isPaid":"maybe"}' | j "d.message"
send DELETE bills/$BID | j "d.message"
```
Expected: `Only 3 left of Navy Blue Quick-Dry Training Tee`, `One of the t-shirts is no longer available`, `Your cart is empty`, `52 2.6 54.6 Alex Smith`, `1`, `false`, `isPaid must be true or false`, `Bill deleted`.

```bash
# Users: rules, duplicates, last-Admin protection, delete keeps bills
send PUT users/$LAILA '{"name":"Laila Said","email":"bad","phone":"","role":"Member"}' | j "d.message"
send PUT users/$LAILA '{"name":"Laila Said","email":"alex@fitpulse.io","phone":"","role":"Member"}' | j "d.message"
send PUT users/$LAILA '{"name":"Laila S.","email":"laila@fitpulse.io","phone":"+968 1","role":"Trainer"}' | j "d.name + ' ' + d.role"
send DELETE users/$ADMIN | j "d.message"
send PUT users/$ADMIN '{"name":"System Admin","email":"admin@fitpulse.io","phone":"","role":"Member"}' | j "d.message"
send DELETE users/$OMAR | j "d.message"
send GET "records?userId=$OMAR" | j "'Omar records left: ' + d.length"
send GET "bills?userId=$OMAR" | j "'Omar bills kept: ' + d.length"
send POST users '{"username":"dupe","email":"alex@fitpulse.io","password":"abc12345"}' | j "d.message"
```
Expected: `Enter a valid email`, `email already exists`, `Laila S. Trainer`, `You cannot delete the last Admin`, `You cannot remove the role of the last Admin`, `User deleted (and 2 records)`, `Omar records left: 0`, `Omar bills kept: 2`, `email already exists`.

- [ ] **Step 4.4: Restore clean data**

Run: `npm --prefix server run seed:reset`
Expected: ends with `Users: 5 … Bills: 6`.

- [ ] **Step 4.5: Commit**

```bash
git add server/index.js
git commit -F - <<'EOF'
feat(server): full CRUD with server-side rules and checkout logic

- sendError(): rule broken / bad id / duplicate -> 400, missing -> 404
- runValidators on every update
- Users: update and delete (records go, bills stay; last Admin protected)
- Records: results calculated on the server on create and update
- Bills: checkout uses database prices and stock; mark paid; delete

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Workout pages

**Files:** Rewrite `client/src/pages/WorkoutsAdmin.jsx`; modify `client/src/pages/WorkoutsMember.jsx`

- [ ] **Step 5.1: Write `client/src/pages/WorkoutsAdmin.jsx`**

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
const emptyForm = { title: '', category: 'Upper Body', difficulty: 'Medium', durationMins: 40, exercises: '', needsEquipment: false };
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

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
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

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, durationMins: Number(form.durationMins) };
    const action = editId ? updateWorkout : addWorkout;
    const result = await dispatch(editId ? updateWorkout({ ...data, _id: editId }) : addWorkout(data));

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
                <th className="px-4 py-2">Equipment</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading workouts...</td>
                </tr>
              )}
              {!isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No workouts found.</td>
                </tr>
              )}

              {workouts.map((workout) => (
                <tr key={workout._id}>
                  <td className="px-4 py-2 font-medium">{workout.title}</td>
                  <td className="px-4 py-2">{workout.category}</td>
                  <td className="px-4 py-2">{workout.difficulty}</td>
                  <td className="px-4 py-2">{workout.durationMins} mins</td>
                  <td className="px-4 py-2">{workout.needsEquipment ? 'Yes' : 'No'}</td>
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

            <label className="block text-xs text-slate-600">
              Duration (minutes)
              <input name="durationMins" type="number" min="5" max="180" value={form.durationMins} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <textarea name="exercises" value={form.exercises} onChange={handleChange} placeholder="Exercises" rows="3" required className={inputClass} />

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="needsEquipment" type="checkbox" checked={form.needsEquipment} onChange={handleChange} />
              Needs equipment
            </label>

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

- [ ] **Step 5.2: Update `client/src/pages/WorkoutsMember.jsx`**

Replace
```jsx
                <span className="text-slate-400 font-mono">{w.duration}</span>
```
with
```jsx
                <span className="text-slate-400 font-mono">{w.durationMins} mins</span>
```
and replace
```jsx
              <span className="text-slate-500">Level: <strong className="text-slate-800">{w.difficulty}</strong></span>
```
with
```jsx
              <span className="text-slate-500">
                Level: <strong className="text-slate-800">{w.difficulty}</strong>
                {w.needsEquipment && (
                  <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">Equipment</span>
                )}
              </span>
```

- [ ] **Step 5.3: Build, lint, browser check**

Run: `npm --prefix client run build && npm --prefix client run lint` → both succeed.
Browser (admin): Workouts table shows Duration "45 mins" and Equipment Yes/No. Add "Plan W", 2 minutes → red box "Duration must be at least 5 minutes" in the form; change to 20 → saved. Edit: tick Needs equipment → row shows Yes. Delete it.
Browser (member `alexsmith`): Workouts cards show "45 mins" and an "Equipment" tag on all but HIIT.

- [ ] **Step 5.4: Commit**

```bash
git add client/src/pages/WorkoutsAdmin.jsx client/src/pages/WorkoutsMember.jsx
git commit -F - <<'EOF'
feat(client): workout duration in minutes and equipment checkbox

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: T-shirts, store and cart

**Files:** Create `client/src/utils/format.js`; rewrite `client/src/features/CartSlice.js`, `client/src/components/CartDrawer.jsx`, `client/src/pages/StoreMember.jsx`, `client/src/pages/TshirtsAdmin.jsx`

- [ ] **Step 6.1: Create `client/src/utils/format.js`**

```js
// ============================================================
// format.js: small helpers for showing data on the pages
// ============================================================

// A date as text for tables, using the browser's language settings (e.g. "12/4/2026")
export const showDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');

// A date for <input type="date">, which needs "YYYY-MM-DD" in the user's own time zone
export const toInputDate = (value) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

// Today's date for <input type="date">
export const today = () => toInputDate(Date.now());

// Short invoice number from the last 6 characters of the MongoDB _id
export const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;

// A bill's items as one line, e.g. "Black Tee ×2, White Tee ×1"
export const formatItems = (items) => items.map((item) => `${item.title} ×${item.qty}`).join(', ');
```

- [ ] **Step 6.2: Write `client/src/features/CartSlice.js`**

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

// CREATE a bill. Only { userId, items: [{ tshirtId, qty }] } is sent:
// the server looks up the prices, works out the totals and checks the stock.
export const checkout = createAsyncThunk('cart/checkout', async (order, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/bills', order);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// ------------------------------------------------------------
// 3. Helpers
// ------------------------------------------------------------

// The most of one shirt a member can buy: what is in stock, and never more than 10 (the server's limit)
const MAX_PER_ITEM = 10;
export const maxQty = (stock) => Math.min(stock ?? MAX_PER_ITEM, MAX_PER_ITEM);

// Save the cart in the browser so it stays after a refresh
const STORAGE_KEY = 'fp_cart';
const saveCart = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

const emptyCart = { items: [], isDrawerOpen: false, isLoading: false };

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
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

    // Add a shirt, or +1 if it is already in the cart (never more than maxQty)
    addToCart: (state, action) => {
      const shirt = action.payload;
      const existing = state.items.find((item) => item._id === shirt._id);

      if (existing) {
        existing.stock = shirt.stock;
        existing.qty = Math.min(existing.qty + 1, maxQty(shirt.stock));
      } else {
        state.items.push({ _id: shirt._id, title: shirt.title, price: shirt.price, stock: shirt.stock, qty: 1 });
      }
      saveCart(state.items);
    },

    // Change quantity by +1 or -1 (never more than maxQty; removed when it reaches 0)
    updateCartQty: (state, action) => {
      const item = state.items.find((x) => x._id === action.payload._id);
      if (!item) return;

      item.qty = Math.min(item.qty + action.payload.delta, maxQty(item.stock));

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
// 5. Exports
// ------------------------------------------------------------
export const { toggleCartDrawer, addToCart, updateCartQty } = CartSlice.actions;
export default CartSlice.reducer;
```

- [ ] **Step 6.3: Write `client/src/components/CartDrawer.jsx`**

```jsx
// ============================================================
// CartDrawer: the sliding shopping cart (members only)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector, useDispatch } from 'react-redux';
import { FaTimes } from 'react-icons/fa';
import { toggleCartDrawer, updateCartQty, checkout, maxQty } from '../features/CartSlice';
import { getTshirts } from '../features/TshirtSlice';
import { addToast } from '../features/ToastSlice';

// ------------------------------------------------------------
// 2. CartDrawer component
// ------------------------------------------------------------
const CartDrawer = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { items, isDrawerOpen, isLoading } = useSelector((state) => state.cart);
  const user = useSelector((state) => state.user.user);

  // --- Totals (shown here as a preview; the server calculates the real bill) ---
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  // --- Functions ---

  // Pay: send only the shirt ids and quantities; the server does the rest
  const handleCheckout = async () => {
    const order = {
      userId: user._id,
      items: items.map((item) => ({ tshirtId: item._id, qty: item.qty }))
    };

    const result = await dispatch(checkout(order));
    if (checkout.fulfilled.match(result)) {
      dispatch(addToast(`Bill created: $${result.payload.total.toFixed(2)}`));
      dispatch(getTshirts()); // the stock has changed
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
                <button
                  onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))}
                  disabled={item.qty >= maxQty(item.stock)}
                  className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  +
                </button>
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

- [ ] **Step 6.4: Write `client/src/pages/StoreMember.jsx`**

```jsx
// ============================================================
// Route: /store
// Member page: t-shirt catalog loaded from the database
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts } from '../features/TshirtSlice';
import { addToCart, toggleCartDrawer, maxQty } from '../features/CartSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const NEW_FOR_DAYS = 30;
const ONE_DAY = 24 * 60 * 60 * 1000;

// ------------------------------------------------------------
// 3. StoreMember component
// ------------------------------------------------------------
const StoreMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { tshirts, isLoading, isError, message } = useSelector((state) => state.tshirt);
  const cartItems = useSelector((state) => state.cart.items);

  // The time when the page opened (used for the "New" badge)
  const [now] = useState(Date.now);

  // --- Effects ---
  // READ: load the t-shirts when the page opens
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // --- Calculated values ---
  // Only shirts the admin made available are shown
  const shirts = tshirts.filter((shirt) => shirt.isAvailable);

  const inCart = (shirt) => cartItems.find((item) => item._id === shirt._id)?.qty || 0;
  const isNew = (shirt) => now - new Date(shirt.releaseDate).getTime() < NEW_FOR_DAYS * ONE_DAY;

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
      {!isLoading && shirts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">No t-shirts available.</p>}

      {/* ---------------- Shirts grid ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shirts.map((shirt) => (
          <div key={shirt._id} className="flat-box overflow-hidden flex flex-col justify-between">
            <div className="relative bg-slate-100 h-52 overflow-hidden border-b border-slate-200">
              <img src={shirt.image} alt={shirt.title} className="w-full h-full object-cover" />
              {isNew(shirt) && (
                <span className="absolute top-2 left-2 px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded">NEW</span>
              )}
            </div>

            <div className="p-3 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase font-mono">{shirt.color}</div>
              <div className="font-bold text-xs text-slate-900">{shirt.title}</div>
              <div className="text-xs text-slate-500">{shirt.desc}</div>
              <div className={`text-[11px] font-semibold ${shirt.stock > 0 ? 'text-slate-500' : 'text-red-600'}`}>
                {shirt.stock > 0 ? `${shirt.stock} left` : 'Sold out'}
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">${Number(shirt.price).toFixed(2)}</span>
              <button
                onClick={() => handleAddToCart(shirt)}
                disabled={inCart(shirt) >= maxQty(shirt.stock)}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
              >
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

- [ ] **Step 6.5: Write `client/src/pages/TshirtsAdmin.jsx`**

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
import { showDate, toInputDate, today } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { title: '', price: '', stock: '', color: '', image: '', desc: '', isAvailable: true, releaseDate: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';
const labelClass = 'block text-xs text-slate-600';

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

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // "+ Add T-Shirt": open an empty form (release date = today)
  const handleAdd = () => {
    dispatch(resetTshirtStatus());
    setEditId(null);
    setForm({ ...emptyForm, releaseDate: today() });
    setShowForm(true);
  };

  // "Edit": open the form with the t-shirt's data
  const handleEdit = (tshirt) => {
    dispatch(resetTshirtStatus());
    setEditId(tshirt._id);
    setForm({ ...emptyForm, ...tshirt, releaseDate: toInputDate(tshirt.releaseDate) });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, price: Number(form.price), stock: Number(form.stock) };
    const action = editId ? updateTshirt : addTshirt;
    const result = await dispatch(editId ? updateTshirt({ ...data, _id: editId }) : addTshirt(data));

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
                <th className="px-4 py-2">In Store</th>
                <th className="px-4 py-2">Released</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading t-shirts...</td>
                </tr>
              )}
              {!isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No t-shirts found.</td>
                </tr>
              )}

              {tshirts.map((tshirt) => (
                <tr key={tshirt._id}>
                  <td className="px-4 py-2 font-medium">
                    {tshirt.title}
                    <span className="block text-[10px] text-slate-400">{tshirt.color}</span>
                  </td>
                  <td className="px-4 py-2">${Number(tshirt.price).toFixed(2)}</td>
                  <td className={`px-4 py-2 ${tshirt.stock === 0 ? 'text-red-600 font-semibold' : ''}`}>{tshirt.stock}</td>
                  <td className="px-4 py-2">{tshirt.isAvailable ? 'Yes' : 'Hidden'}</td>
                  <td className="px-4 py-2 text-slate-500">{showDate(tshirt.releaseDate)}</td>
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

            <div className="grid grid-cols-2 gap-2">
              <label className={labelClass}>
                Price ($)
                <input name="price" type="number" step="0.01" min="0" value={form.price} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Stock
                <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
            </div>

            <input name="color" value={form.color} onChange={handleChange} placeholder="Color" required className={inputClass} />
            <input name="image" type="url" value={form.image} onChange={handleChange} placeholder="Photo URL" required className={inputClass} />
            <input name="desc" value={form.desc} onChange={handleChange} placeholder="Description" className={inputClass} />

            {/* Date-picker */}
            <label className={labelClass}>
              Release date
              <input name="releaseDate" type="date" value={form.releaseDate} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="isAvailable" type="checkbox" checked={form.isAvailable} onChange={handleChange} />
              Available in store
            </label>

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

- [ ] **Step 6.6: Build, lint, browser check**

Run: `npm --prefix client run build && npm --prefix client run lint` → both succeed.
Browser (admin, Inventory): 6 rows; Red shows stock 0 (red) and "Hidden"; Released dates shown. Add "Plan T" with price −5 → browser blocks it (min 0); change to 10, stock 2, release date today → saved. Edit: untick Available → "Hidden". Delete it.
Browser (member `alexsmith`, T-Shirts): 5 cards (Red hidden); Olive has a NEW badge; Navy says "3 left". Add Navy 3 times → the button disables; in the cart `+` is disabled at 3. Lower Navy to 2 → **Complete Order** → toast "Bill created: $54.60"; Navy now says "1 left".
Run `npm --prefix server run seed:reset` afterwards to restore the starter stock.

- [ ] **Step 6.7: Commit**

```bash
git add client/src/utils/format.js client/src/features/CartSlice.js client/src/components/CartDrawer.jsx client/src/pages/StoreMember.jsx client/src/pages/TshirtsAdmin.jsx
git commit -F - <<'EOF'
feat(client): stock-aware store, availability and release date

- Store hides unavailable shirts, shows stock and a NEW badge
- Cart never exceeds stock (or 10); checkout sends ids and quantities only
- Inventory form gets a release-date picker and an availability checkbox
- utils/format.js for dates, invoice numbers and item lists

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Records — Radio, Date-picker, edit and delete

**Files:** Rewrite `client/src/features/RecordSlice.js`, `client/src/pages/CalculatorsMember.jsx`, `client/src/pages/RecordsAdmin.jsx`

- [ ] **Step 7.1: Write `client/src/features/RecordSlice.js`**

```js
// ============================================================
// RecordSlice: saved body measurement records (CRUD)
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

// CREATE (the server calculates BMI, calories and steps)
export const addRecord = createAsyncThunk('record/addRecord', async (record, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/records', record);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the server calculates the results again)
export const updateRecord = createAsyncThunk('record/updateRecord', async ({ _id, ...record }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/records/${_id}`, record);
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

      // UPDATE: replace the old record with the new one
      .addCase(updateRecord.pending, startLoading)
      .addCase(updateRecord.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.records.findIndex((r) => r._id === action.payload._id);
        if (index !== -1) state.records[index] = action.payload;
      })
      .addCase(updateRecord.rejected, setError)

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

- [ ] **Step 7.2: Write `client/src/pages/CalculatorsMember.jsx`**

```jsx
// ============================================================
// Route: /calculators
// Member page: BMI, calories, and steps calculators + saved records (Create, Read, Delete)
// The numbers on screen are a live preview; the server calculates the saved ones.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, deleteRecord } from '../features/RecordSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';
import { showDate, today } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants (the same numbers as server/calculations.js)
// ------------------------------------------------------------
const inputClass = 'w-full px-3 py-1.5 text-sm flat-input';
const GOAL_CALORIES = { lose: -400, maintain: 0, gain: 350 };
const ACTIVITY_STEPS = { low: 7000, moderate: 10000, high: 13000 };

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
    date: today(),
    height: 175,
    weight: 70,
    age: 26,
    gender: 'male',
    goal: 'maintain',
    activity: 'moderate',
    fatLossFocus: false
  });

  // --- Effects ---
  // READ: load this member's saved records when the page opens
  useEffect(() => {
    dispatch(getRecords(user._id));
  }, [dispatch, user._id]);

  // --- Live preview (updated automatically when the form changes) ---
  const height = Number(form.height);
  const weight = Number(form.weight);
  const age = Number(form.age);

  const bmi = height > 0 && weight > 0 ? Number((weight / ((height / 100) * (height / 100))).toFixed(1)) : 0;
  const bmiStatus = bmi === 0 ? '-' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

  const bmr = 10 * weight + 6.25 * height - 5 * age + (form.gender === 'male' ? 5 : -161);
  const calories = Math.round(bmr * 1.4) + GOAL_CALORIES[form.goal];

  const steps = ACTIVITY_STEPS[form.activity] + (form.fatLossFocus ? 2000 : 0);

  // --- Functions ---

  // Update one field when the user types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // CREATE: send the inputs; the server checks them and calculates the results
  const handleSave = async () => {
    const result = await dispatch(addRecord({ ...form, userId: user._id, height, weight, age }));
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

          {/* Radio buttons */}
          <span className="block text-xs text-slate-600">Gender</span>
          <div className="flex gap-4">
            {['male', 'female'].map((gender) => (
              <label key={gender} className="flex items-center gap-1.5 text-xs text-slate-700 capitalize">
                <input type="radio" name="gender" value={gender} checked={form.gender === gender} onChange={handleChange} />
                {gender}
              </label>
            ))}
          </div>

          <label className="block text-xs text-slate-600">Goal</label>
          <select name="goal" value={form.goal} onChange={handleChange} className={inputClass}>
            <option value="lose">Weight Loss (-400 kcal)</option>
            <option value="maintain">Maintenance</option>
            <option value="gain">Muscle Gain (+350 kcal)</option>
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
            <option value="low">Low Activity</option>
            <option value="moderate">Moderate Activity</option>
            <option value="high">High Activity</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" name="fatLossFocus" checked={form.fatLossFocus} onChange={handleChange} />
            My focus is fat loss (+2000 steps)
          </label>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between"><span>Target:</span><b>{steps} steps</b></div>
          </div>
        </div>
      </div>

      {/* ---------------- Error from the server ---------------- */}
      {isError && <ErrorBox message={message} />}

      {/* ---------------- Date + save button ---------------- */}
      <div className="flat-box p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Save these results to your account ({user.email}).</p>
        <div className="flex items-center gap-2">
          {/* Date-picker (no future dates) */}
          <label className="text-xs text-slate-600 flex items-center gap-2">
            Measurement date
            <input type="date" name="date" value={form.date} max={today()} onChange={handleChange} className="px-2 py-1 text-xs flat-input" />
          </label>
          <button onClick={handleSave} disabled={isLoading} className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer">
            Save Record
          </button>
        </div>
      </div>

      {/* ---------------- Saved records table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">My Measurement History</div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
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
                  <td className="px-4 py-2 text-slate-500">{showDate(record.date)}</td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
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

- [ ] **Step 7.3: Write `client/src/pages/RecordsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/records
// Admin page: CRUD for the measurement records of all members
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, updateRecord, deleteRecord, resetRecordStatus } from '../features/RecordSlice';
import { getUsers } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';
import { showDate, toInputDate, today } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = {
  userId: '',
  date: '',
  height: '',
  weight: '',
  age: '',
  gender: 'male',
  goal: 'maintain',
  activity: 'moderate',
  fatLossFocus: false
};
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';
const labelClass = 'block text-xs text-slate-600';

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
  const [editId, setEditId] = useState(null); // null = creating a new record
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load all records, and the users for the member dropdown
  useEffect(() => {
    dispatch(getRecords());
    dispatch(getUsers());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // "+ Add Record": open an empty form (date = today)
  const handleAdd = () => {
    dispatch(resetRecordStatus());
    setEditId(null);
    setForm({ ...emptyForm, date: today() });
    setShowForm(true);
  };

  // "Edit": open the form with the record's inputs
  const handleEdit = (record) => {
    dispatch(resetRecordStatus());
    setEditId(record._id);
    setForm({
      userId: record.userId?._id || '',
      date: toInputDate(record.date),
      height: record.height,
      weight: record.weight,
      age: record.age,
      gender: record.gender,
      goal: record.goal,
      activity: record.activity,
      fatLossFocus: record.fatLossFocus
    });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks the inputs and calculates the results)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, height: Number(form.height), weight: Number(form.weight), age: Number(form.age) };
    const action = editId ? updateRecord : addRecord;
    const result = await dispatch(editId ? updateRecord({ ...data, _id: editId }) : addRecord(data));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Record saved'));
    }
  };

  // "Delete": DELETE
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;

    const result = await dispatch(deleteRecord(id));
    if (deleteRecord.fulfilled.match(result)) {
      dispatch(addToast('Record deleted'));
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
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  {/* userId was filled in by the server with the member's name and email */}
                  <td className="px-4 py-2 font-medium">
                    {record.userId?.name || record.userId?.username || 'Deleted user'}
                    <span className="block text-[10px] text-slate-400 font-mono">{record.userId?.email}</span>
                  </td>
                  <td className="px-4 py-2 text-slate-500">{showDate(record.date)}</td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(record)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(record._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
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
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">{editId ? 'Edit Record' : 'Add Record'}</h3>
            {isError && <ErrorBox message={message} />}

            {/* Pick the member from a list (a record's member cannot change after it is created) */}
            <select name="userId" value={form.userId} onChange={handleChange} required disabled={Boolean(editId)} className={inputClass}>
              <option value="">Select a member...</option>
              {members.map((u) => (
                <option key={u._id} value={u._id}>{u.name || u.username} ({u.email})</option>
              ))}
            </select>

            {/* Date-picker (no future dates) */}
            <label className={labelClass}>
              Measurement date
              <input name="date" type="date" value={form.date} max={today()} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className={labelClass}>
                Height (cm)
                <input name="height" type="number" step="any" value={form.height} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Weight (kg)
                <input name="weight" type="number" step="any" value={form.weight} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Age
                <input name="age" type="number" step="1" value={form.age} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
            </div>

            {/* Radio buttons */}
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span>Gender</span>
              {['male', 'female'].map((gender) => (
                <label key={gender} className="flex items-center gap-1.5 capitalize">
                  <input type="radio" name="gender" value={gender} checked={form.gender === gender} onChange={handleChange} />
                  {gender}
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select name="goal" value={form.goal} onChange={handleChange} className={inputClass}>
                <option value="lose">Weight Loss</option>
                <option value="maintain">Maintenance</option>
                <option value="gain">Muscle Gain</option>
              </select>
              <select name="activity" value={form.activity} onChange={handleChange} className={inputClass}>
                <option value="low">Low Activity</option>
                <option value="moderate">Moderate Activity</option>
                <option value="high">High Activity</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="fatLossFocus" type="checkbox" checked={form.fatLossFocus} onChange={handleChange} />
              Fat-loss focus (+2000 steps)
            </label>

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

- [ ] **Step 7.4: Build, lint, browser check**

Run: `npm --prefix client run build && npm --prefix client run lint` → both succeed.
Browser (member `alexsmith`, Calculators): gender shows as two radio buttons; a Measurement date picker defaults to today and won't pick a future day. History shows 2 records with dates. Height 180, weight 80, age 30, male, Muscle Gain, High, fat-loss ticked → preview 24.7 / 2842 kcal / 15000 steps → **Save Record** → the new row shows the same numbers (from the server). Delete it.
Browser (admin, Records): 6 rows with dates. **Edit** Laila's record: weight 55 → BMI changes to 21.5 after Save. **+ Add Record** for Sara with today's date → saved. Delete it.

- [ ] **Step 7.5: Commit**

```bash
git add client/src/features/RecordSlice.js client/src/pages/CalculatorsMember.jsx client/src/pages/RecordsAdmin.jsx
git commit -F - <<'EOF'
feat(client): record inputs with radio buttons and date pickers; edit records

- Calculators: gender radio, measurement date picker, server-calculated results
- Records admin: edit and delete, same inputs as the calculator
- RecordSlice: updateRecord

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 8: Bills — mark paid, delete, item lists

**Files:** Rewrite `client/src/features/BillSlice.js`, `client/src/pages/BillsAdmin.jsx`; modify `client/src/pages/ProfileMember.jsx`

- [ ] **Step 8.1: Write `client/src/features/BillSlice.js`**

```js
// ============================================================
// BillSlice: invoices from the database (Read, Update, Delete)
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
// 3. Async thunks (talk to the server)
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

// UPDATE: only the paid status can change
export const updateBill = createAsyncThunk('bill/updateBill', async ({ _id, isPaid }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/bills/${_id}`, { isPaid });
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteBill = createAsyncThunk('bill/deleteBill', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/bills/${id}`);
    return id;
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
      .addCase(getBills.pending, startLoading)
      .addCase(getBills.fulfilled, (state, action) => {
        finishLoading(state);
        state.bills = action.payload;
      })
      .addCase(getBills.rejected, setError)

      // UPDATE: replace the old bill with the new one
      .addCase(updateBill.pending, startLoading)
      .addCase(updateBill.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.bills.findIndex((b) => b._id === action.payload._id);
        if (index !== -1) state.bills[index] = action.payload;
      })
      .addCase(updateBill.rejected, setError)

      // DELETE: remove the bill from the list
      .addCase(deleteBill.pending, startLoading)
      .addCase(deleteBill.fulfilled, (state, action) => {
        finishLoading(state);
        state.bills = state.bills.filter((b) => b._id !== action.payload);
      })
      .addCase(deleteBill.rejected, setError)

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

- [ ] **Step 8.2: Write `client/src/pages/BillsAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/bills
// Admin page: invoices created by member checkouts (Read, mark paid/pending, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills, updateBill, deleteBill } from '../features/BillSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';
import { showDate, invoiceNumber, formatItems } from '../utils/format';

// ------------------------------------------------------------
// 2. BillsAdmin component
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

  // --- Functions ---

  // UPDATE: switch between Paid and Pending
  const handleTogglePaid = async (bill) => {
    const result = await dispatch(updateBill({ _id: bill._id, isPaid: !bill.isPaid }));
    if (updateBill.fulfilled.match(result)) {
      dispatch(addToast(`${invoiceNumber(bill)} marked ${result.payload.isPaid ? 'paid' : 'pending'}`));
    }
  };

  // DELETE (removes the invoice only; stock is not put back)
  const handleDelete = async (bill) => {
    if (!window.confirm(`Delete invoice ${invoiceNumber(bill)}?`)) return;

    const result = await dispatch(deleteBill(bill._id));
    if (deleteBill.fulfilled.match(result)) {
      dispatch(addToast('Invoice deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && <ErrorBox message={message} />}

      <div className="flat-box overflow-hidden">
        {/* ---------------- Title ---------------- */}
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({bills.length})</span>
          <p className="text-[11px] text-slate-500">Invoices from member checkouts. Totals are calculated by the server and never change.</p>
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
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <tr key={bill._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                  <td className="px-4 py-2">
                    {bill.customerName}
                    <span className="block text-[10px] text-slate-400">{bill.email}</span>
                  </td>
                  <td className="px-4 py-2 max-w-xs text-slate-600">{formatItems(bill.items)}</td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {bill.isPaid ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => handleTogglePaid(bill)} className="text-slate-600 hover:text-black cursor-pointer">
                      {bill.isPaid ? 'Mark pending' : 'Mark paid'}
                    </button>
                    <button onClick={() => handleDelete(bill)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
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

- [ ] **Step 8.3: Update `client/src/pages/ProfileMember.jsx`**

1. After the line `import ErrorBox from '../components/ErrorBox';` add:
```jsx
import { showDate, invoiceNumber, formatItems } from '../utils/format';
```

2. Delete these lines:
```jsx

// Short invoice number from the last 6 characters of the MongoDB _id
const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;
```

3. Replace
```jsx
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
```
with
```jsx
                  <td className="px-4 py-2 text-slate-600">{formatItems(bill.items)}</td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {bill.isPaid ? 'Paid' : 'Pending'}
                    </span>
```

- [ ] **Step 8.4: Build, lint, browser check**

Run: `npm --prefix client run build && npm --prefix client run lint` → both succeed.
Browser (admin, Invoices): 6 invoices; items read like "White Classic Cotton Gym Tee ×2, Olive Green Dri-Fit Tee ×1"; Sara's and one of Omar's are Pending. **Mark paid** on Sara's → badge turns Paid with a toast; **Mark pending** turns it back. Delete one of Omar's → 5 rows.
Browser (member `alexsmith`, Profile): My Bills shows 2 bills with item lists, dates and Paid badges.

- [ ] **Step 8.5: Commit**

```bash
git add client/src/features/BillSlice.js client/src/pages/BillsAdmin.jsx client/src/pages/ProfileMember.jsx
git commit -F - <<'EOF'
feat(client): mark invoices paid or pending, delete invoices, item lists

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 9: Users — edit and delete

**Files:** Modify `client/src/features/UserSlice.js`; rewrite `client/src/pages/UsersAdmin.jsx`

- [ ] **Step 9.1: Add the thunks to `client/src/features/UserSlice.js`**

After the `addUser` thunk (the block that ends with the `/api/users` POST and `});`), add:
```js

// UPDATE a user (admin): name, email, phone and role
export const updateUser = createAsyncThunk('user/updateUser', async ({ _id, ...userData }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/users/${_id}`, userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE a user (admin). The server also deletes their records.
export const deleteUser = createAsyncThunk('user/deleteUser', async (id, { rejectWithValue }) => {
  try {
    const res = await axios.delete(`/api/users/${id}`);
    return { id, message: res.data.message };
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});
```

Then replace
```js
      .addCase(addUser.rejected, setError);
```
with
```js
      .addCase(addUser.rejected, setError)

      // UPDATE user (admin): replace them in the list
      // (if admins edit themselves, the header shows the new details too)
      .addCase(updateUser.pending, startLoading)
      .addCase(updateUser.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.users.findIndex((u) => u._id === action.payload._id);
        if (index !== -1) state.users[index] = { ...state.users[index], ...action.payload };
        if (state.user?._id === action.payload._id) {
          state.user = action.payload;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
        }
      })
      .addCase(updateUser.rejected, setError)

      // DELETE user (admin): remove them from the list
      .addCase(deleteUser.pending, startLoading)
      .addCase(deleteUser.fulfilled, (state, action) => {
        finishLoading(state);
        state.users = state.users.filter((u) => u._id !== action.payload.id);
      })
      .addCase(deleteUser.rejected, setError);
```

- [ ] **Step 9.2: Write `client/src/pages/UsersAdmin.jsx`**

```jsx
// ============================================================
// Route: /admin/users
// Admin page: CRUD for users (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers, addUser, updateUser, deleteUser, resetStatus } from '../features/UserSlice';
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
  const { user: me, users, isLoading, isError, message } = useSelector((state) => state.user);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new user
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
    setEditId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Edit": open the form with the user's details (the password is not edited here)
  const handleEdit = (user) => {
    dispatch(resetStatus());
    setEditId(user._id);
    setForm({ ...emptyForm, username: user.username, name: user.name, email: user.email, phone: user.phone, role: user.role });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const { name, email, phone, role } = form;
    const action = editId ? updateUser : addUser;
    const result = await dispatch(editId ? updateUser({ _id: editId, name, email, phone, role }) : addUser(form));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('User saved'));
    }
  };

  // "Delete": DELETE (the server also deletes the user's records and protects the last Admin)
  const handleDelete = async (user) => {
    if (!window.confirm(`Delete ${user.username}? Their measurement records are deleted too.`)) return;

    const result = await dispatch(deleteUser(user._id));
    if (deleteUser.fulfilled.match(result)) {
      dispatch(addToast(result.payload.message));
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
                <th className="px-4 py-2">Username</th>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading users...</td>
                </tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No users found.</td>
                </tr>
              )}

              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-4 py-2 font-medium">{user.username}</td>
                  <td className="px-4 py-2">{user.name}</td>
                  <td className="px-4 py-2">{user.email}</td>
                  <td className="px-4 py-2">{user.phone}</td>
                  <td className="px-4 py-2">{user.role}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(user)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    {/* You cannot delete your own account */}
                    {user._id !== me._id && (
                      <button onClick={() => handleDelete(user)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                    )}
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
            <h3 className="font-bold text-sm">{editId ? `Edit ${form.username}` : 'Add User'}</h3>
            {isError && <ErrorBox message={message} />}

            {/* The username cannot change after the account is created */}
            {!editId && (
              <input name="username" value={form.username} onChange={handleChange} placeholder="Username" required className={inputClass} />
            )}
            <input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required className={inputClass} />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" required className={inputClass} />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={inputClass} />

            <select name="role" value={form.role} onChange={handleChange} className={inputClass}>
              <option value="Member">Member</option>
              <option value="Trainer">Trainer</option>
              <option value="Admin">Admin</option>
            </select>

            {/* The password is only set when creating; members change it from their profile */}
            {!editId && (
              <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password (min 6 characters)" required className={inputClass} />
            )}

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

- [ ] **Step 9.3: Build, lint, browser check**

Run: `npm --prefix client run build && npm --prefix client run lint` → both succeed.
Browser (admin, Users): 5 users; your own `admin` row has no Delete. **Edit** Laila: email `alex@fitpulse.io` → red box "email already exists"; change the name to "Laila S." → saved. **Edit** admin: role Member → red box "You cannot remove the role of the last Admin". **Delete** omarali → toast "User deleted (and 2 records)"; **Records** no longer lists Omar; **Invoices** still lists Omar's bills.
Then run `npm --prefix server run seed:reset`.

- [ ] **Step 9.4: Commit**

```bash
git add client/src/features/UserSlice.js client/src/pages/UsersAdmin.jsx
git commit -F - <<'EOF'
feat(client): edit and delete users from the admin page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 10: README and final verification

**Files:** Modify `README.md`

- [ ] **Step 10.1: Update `README.md`**

1. Replace
```
  index.js              All API routes (/api/...)
  models/               Mongoose models: Users, Workouts, Tshirts, Records, Bills
  seedData.js           Starter data, inserted once when a collection is empty
```
with
```
  index.js              All API routes (/api/...) and error handling
  models/               Mongoose models with their field rules: Users, Workouts, Tshirts, Records, Bills
  calculations.js       Business logic: BMI, calories, steps, bill totals
  seedData.js           Starter data, inserted once when a collection is empty
  resetDb.js            Empties the collections and reseeds them (npm run seed:reset)
```

2. Replace
```
On first start the server fills an empty database with starter data.
```
with
```
On first start the server fills an empty database with starter data.
To start again from clean starter data at any time:

```bash
cd server
npm run seed:reset
```
```

3. Replace the Starter Accounts table rows
```
| `admin` | `admin123` | Admin |
| `alexsmith` | `password123` | Member |
| `sarajones` | `password123` | Trainer |
```
with
```
| `admin` | `admin123` | Admin |
| `alexsmith` | `password123` | Member |
| `sarajones` | `password123` | Trainer |
| `omarali` | `password123` | Member |
| `lailasaid` | `password123` | Member |
```

- [ ] **Step 10.2: Final checks**

1. `npm --prefix server run seed:reset` → `Users: 5`, `Workouts: 6`, `Tshirts: 6`, `Records: 6`, `Bills: 6`.
2. Restart `fitpulse-server` and re-run Step 4.3's blocks → same outputs; then `npm --prefix server run seed:reset` again.
3. `npm --prefix client run build && npm --prefix client run lint` → both succeed.
4. Fresh browser tab, click-through: as `alexsmith` — Calculators (radio, date, save, delete), Workouts, T-Shirts (NEW badge, stock limits, checkout), Profile (bills); as `admin` — Dashboard counts, Users, Workouts, Inventory, Records, Invoices (each create/edit/delete or mark-paid once). No console errors.
5. `npm --prefix server run seed:reset` to leave clean data.

- [ ] **Step 10.3: Commit**

```bash
git add README.md
git commit -F - <<'EOF'
docs: README covers business logic, field rules and seed:reset

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git log --oneline refactor/align-structure..HEAD
```
Expected: 12 commits on `feature/part-b-crud` (spec, plan, Tasks 1–10). Do not push.
