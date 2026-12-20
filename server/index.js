import dns from 'node:dns';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';

import UserModel from './models/Users.js';
import RecordModel from './models/Records.js';
import TshirtModel from './models/Tshirts.js';
import BillModel from './models/Bills.js';
import WorkoutModel from './models/Workouts.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3002;

// Optional DNS servers for MongoDB Atlas SRV lookup
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(','));
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('Database connected..'))
  .catch((err) => console.log(err));

app.listen(PORT, () => {
  console.log('Server connected at port no ' + PORT);
});

// Normalize email consistently across all routes
const cleanEmail = (value = '') => String(value).trim().toLowerCase();

// Generate a collision-safe date-based bill ID (e.g. BILL-20261219-0012-482)
let billSeq = 0;
const generateBillId = () => {
  billSeq += 1;
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const seqPart = String(billSeq).padStart(3, '0');
  const timePart = String(Date.now()).slice(-4);
  return `BILL-${datePart}-${seqPart}${timePart}`;
};

// Server-side health calculation for records (BMI, advice, calories, and steps)
const calculateHealth = (height, weight, goal, healthProblem) => {
  const heightMeters = height / 100;
  const bmi = Number((weight / (heightMeters * heightMeters)).toFixed(1));
  let advice = 'You are average.';
  let calories = 2100;
  let steps = 600;

  if (bmi > 20) {
    advice = 'You need to lose weight.';
    calories = 1900;
    steps = 1000;
  } else if (bmi < 20) {
    advice = 'You are healthy and lean.';
    calories = 2500;
    steps = 500;
  }

  if (goal === 'lose') {
    calories = calories - 200;
  }

  if (healthProblem) {
    steps = steps - 200;
  }

  return { bmi, advice, calories, steps };
};

// ---------- 1. LOGIN & REGISTER ----------

// Login using normalized email and bcrypt password check
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const password = req.body.password || '';
    if (!email || !password) {
      return res.status(400).send({ message: 'Email and password are required.' });
    }

    const user = await UserModel.findOne({ email: email });
    if (!user) {
      return res.status(401).send({ message: 'Incorrect email or password.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).send({ message: 'Incorrect email or password.' });
    }

    user.password = undefined;
    res.send({ user, message: 'success' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Register a new user with unique normalized email and bcrypt hashed password
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = cleanEmail(req.body.email);
    const phone = (req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!username || !email) {
      return res.status(400).send({ message: 'Username and email are required.' });
    }
    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).send({ message: 'Phone must be an 8-digit Omani number starting with 7 or 9.' });
    }
    if (password.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await UserModel.findOne({ email: email });
    if (existing) {
      return res.status(400).send({ message: 'This email is already registered.' });
    }

    const hpass = await bcrypt.hash(password, 10);
    const userId = 'U-' + Date.now();
    const newuser = await UserModel.create({
      id: userId,
      userId,
      username,
      name: username,
      email,
      phone,
      role: 'Member',
      password: hpass
    });

    newuser.password = undefined;
    res.send({ user: newuser, message: 'Registration successful. Please log in.' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Verify old password using email (or userId) before unlocking password renewal
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const query = email ? { email } : { _id: req.body.userId };
    const user = await UserModel.findOne(query);
    if (!user) return res.send({ valid: false, message: 'User not found' });

    const match = await bcrypt.compare(req.body.oldPassword || '', user.password);
    if (match) {
      res.send({ valid: true, message: 'Old password verified' });
    } else {
      res.send({ valid: false, message: 'Old password is incorrect' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update password in MongoDB using email (or userId) and bcrypt
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const query = email ? { email } : { _id: req.body.userId };
    const user = await UserModel.findOne(query);
    if (!user) return res.status(404).send({ message: 'User not found' });

    const match = await bcrypt.compare(req.body.currentPassword || '', user.password);
    if (!match) return res.status(401).send({ message: 'Current password is incorrect' });

    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const hpass = await bcrypt.hash(newPassword, 10);
    await UserModel.updateOne({ _id: user._id }, { password: hpass });
    res.send({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 2. PROFILE & USERS ----------

// Update editable profile fields (email stays read-only)
app.put('/api/profile/:id', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const phone = (req.body.phone || '').trim();

    if (username.length < 3) {
      return res.status(400).send({ message: 'Username must be at least 3 characters.' });
    }
    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).send({ message: 'Phone must be an 8-digit Omani number starting with 7 or 9.' });
    }

    const updated = await UserModel.findByIdAndUpdate(
      req.params.id,
      { username, phone },
      { returnDocument: 'after' }
    ).select('userId username name email phone role');

    if (!updated) return res.status(404).send({ message: 'User not found' });
    res.send({ user: updated, message: 'Profile updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// List all users (without passwords) using Mongoose query chaining
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find()
      .select('userId username name email phone role')
      .sort({ createdAt: -1 });
    res.send(users);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 3. RECORDS (Collection 1) ----------

// Get records: filtered by user email for members, or all records for admin
app.get('/api/records', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    if (email) {
      const user = await UserModel.findOne({ email }).select('_id email role');
      if (!user) return res.send([]);

      // Admin sees all records; normal users see only their own records
      if (user.role?.toLowerCase() === 'admin') {
        const allRecords = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
        return res.send(allRecords);
      }

      // Normal user: return only records matching this user's email (or legacy userId), newest first
      const myRecords = await RecordModel.find({
        $or: [{ email: user.email }, { userId: user._id }]
      }).sort({ date: -1 });
      return res.send(myRecords);
    }
    
    // No email filter provided: return all records with each user's email, newest first
    const records = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
    res.send(records);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a measurement record linked to the user's email
app.post('/api/records', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const [rawHeight, rawWeight, rawGoal, rawHealthProblem] = Array.isArray(req.body.inputs)
      ? req.body.inputs
      : [req.body.height, req.body.weight, req.body.goal, req.body.fatLossFocus];

    const height = Number(rawHeight);
    const weight = Number(rawWeight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const user = email
      ? await UserModel.findOne({ email }).select('_id email')
      : await UserModel.findOne({ _id: req.body.userId }).select('_id email');
    if (!user) return res.status(404).send({ message: 'User not found' });

    const goal = rawGoal || 'lose';
    const healthProblem = Boolean(rawHealthProblem);
    const { bmi, advice, calories, steps } = calculateHealth(height, weight, goal, healthProblem);

    const record = await RecordModel.create({
      userId: user._id,
      email: user.email,
      date: req.body.date || Date.now(),
      height,
      weight,
      goal,
      fatLossFocus: healthProblem,
      bmi,
      calories,
      steps
    });

    res.send({ record, advice, message: 'Record saved' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a user's own record by MongoDB _id
app.put('/api/records/:id', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const [rawHeight, rawWeight, rawGoal, rawHealthProblem] = Array.isArray(req.body.inputs)
      ? req.body.inputs
      : [req.body.height, req.body.weight, req.body.goal, req.body.fatLossFocus];

    const height = Number(rawHeight);
    const weight = Number(rawWeight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const existing = await RecordModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Record not found' });
    }

    if (email) {
      const user = await UserModel.findOne({ email }).select('_id email role');
      const isOwner = user && (existing.email === user.email || String(existing.userId) === String(user._id));
      const isAdmin = user?.role?.toLowerCase() === 'admin';
      if (!isOwner && !isAdmin) {
        return res.status(403).send({ message: 'You can only update your own records.' });
      }
    }

    const goal = rawGoal || 'lose';
    const healthProblem = Boolean(rawHealthProblem);
    const { bmi, advice, calories, steps } = calculateHealth(height, weight, goal, healthProblem);

    const record = await RecordModel.findByIdAndUpdate(
      req.params.id,
      { date: req.body.date || existing.date, height, weight, goal, fatLossFocus: healthProblem, bmi, calories, steps },
      { returnDocument: 'after' }
    );
    res.send({ record, advice, message: 'Record updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a record by MongoDB _id (enforces ownership when email is provided)
app.delete('/api/records/:id', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    const existing = await RecordModel.findOne({ _id: req.params.id });
    if (!existing) return res.status(404).send({ message: 'Record not found' });

    if (email) {
      const user = await UserModel.findOne({ email }).select('_id email role');
      const isOwner = user && (existing.email === user.email || String(existing.userId) === String(user._id));
      const isAdmin = user?.role?.toLowerCase() === 'admin';
      if (!isOwner && !isAdmin) {
        return res.status(403).send({ message: 'You can only delete your own records.' });
      }
    }

    const delRecord = await RecordModel.findByIdAndDelete(req.params.id);
    res.send({ record: delRecord, message: 'Record deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 4. TSHIRTS (Collection 2) ----------

// Get all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    const tshirts = await TshirtModel.find().sort({ createdAt: -1 });
    res.send(tshirts);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, image } = req.body;
    if (!title || !image) return res.status(400).send({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).send({ message: 'Price must be 0 or more.' });

    const tshirt = await TshirtModel.create({ title, price, image });
    res.send({ tshirt, message: 'T-shirt added' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a t-shirt
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, image } = req.body;
    if (!title || !image) return res.status(400).send({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).send({ message: 'Price must be 0 or more.' });

    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      { title, price, image },
      { returnDocument: 'after' }
    );
    if (!tshirt) return res.status(404).send({ message: 'T-shirt not found' });
    res.send({ tshirt, message: 'T-shirt updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a t-shirt
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const delTshirt = await TshirtModel.findByIdAndDelete(req.params.id);
    if (!delTshirt) return res.status(404).send({ message: 'T-shirt not found' });
    res.send({ tshirt: delTshirt, message: 'T-shirt deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 5. BILLS (Collection 3) ----------

// Get bills: normal users see only their own bills by email; admin sees all bills
app.get('/api/bills', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    if (email) {
      const user = await UserModel.findOne({ email }).select('_id email role');
      if (!user) return res.send([]);

      if (user.role?.toLowerCase() === 'admin') {
        const allBills = await BillModel.find().sort({ date: -1 });
        return res.send(allBills);
      }

      const myBills = await BillModel.find({ email: user.email }).sort({ date: -1 });
      return res.send(myBills);
    }

    const bills = await BillModel.find().sort({ date: -1 });
    res.send(bills);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a bill linked to the logged-in user's email with a unique date-based billId
app.post('/api/bills', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const items = req.body.items || [];

    const user = email
      ? await UserModel.findOne({ email }).select('_id email')
      : await UserModel.findOne({ _id: req.body.userId }).select('_id email');
    if (!user) return res.status(404).send({ message: 'User not found' });
    if (items.length === 0) {
      return res.status(400).send({ message: 'Order must include at least one item.' });
    }

    const billItems = [];
    let total = 0;

    for (const item of items) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty <= 0) {
        return res.status(400).send({ message: 'Item quantity must be a positive whole number.' });
      }
      const shirt = await TshirtModel.findOne({ _id: item.tshirtId });
      if (!shirt) return res.status(400).send({ message: 'T-shirt not found.' });
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty });
      total = total + shirt.price * qty;
    }

    const bill = await BillModel.create({
      billId: generateBillId(),
      userId: user._id,
      email: user.email,
      items: billItems,
      total: Number(total.toFixed(2)),
      status: 'not checked',
      isPaid: false
    });

    res.send({ bill, message: 'Order completed' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Admin only: update a bill state from "not checked" to "paid" only
app.put('/api/bills/:id', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email || req.body.email);
    const adminUser = await UserModel.findOne({ email }).select('role');
    if (!adminUser || adminUser.role?.toLowerCase() !== 'admin') {
      return res.status(403).send({ message: 'Only admin can update bill status.' });
    }

    const existing = await BillModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Bill not found' });
    }

    const currentStatus = existing.status || (existing.isPaid ? 'paid' : 'not checked');
    if (currentStatus === 'paid') {
      return res.status(400).send({ message: 'Paid bills cannot be updated.' });
    }
    if (currentStatus !== 'not checked') {
      return res.status(400).send({ message: 'Only not checked bills can be updated to paid.' });
    }

    const bill = await BillModel.findByIdAndUpdate(
      req.params.id,
      { status: 'paid', isPaid: true },
      { returnDocument: 'after' }
    );
    res.send({ bill, message: 'Bill updated to paid' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Admin only: delete a bill only if its state is "not checked"
app.delete('/api/bills/:id', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    const adminUser = await UserModel.findOne({ email }).select('role');
    if (!adminUser || adminUser.role?.toLowerCase() !== 'admin') {
      return res.status(403).send({ message: 'Only admin can delete bills.' });
    }

    const existing = await BillModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Bill not found' });
    }

    const currentStatus = existing.status || (existing.isPaid ? 'paid' : 'not checked');
    if (currentStatus === 'paid') {
      return res.status(400).send({ message: 'Paid bills cannot be deleted.' });
    }
    if (currentStatus !== 'not checked') {
      return res.status(400).send({ message: 'Only not checked bills can be deleted.' });
    }

    const delBill = await BillModel.findByIdAndDelete(req.params.id);
    res.send({ bill: delBill, message: 'Bill deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 6. WORKOUTS ----------

// Get all workouts
app.get('/api/workouts', async (req, res) => {
  try {
    const workouts = await WorkoutModel.find().sort({ id: 1 });
    res.send(workouts);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a new workout with id incremented by 1
app.post('/api/workouts', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).send({ message: 'Workout name is required.' });

    const lastWorkout = await WorkoutModel.findOne().sort({ id: -1 });
    const nextId = lastWorkout && typeof lastWorkout.id === 'number' ? lastWorkout.id + 1 : 1;

    const workout = await WorkoutModel.create({ id: nextId, name });
    res.send({ workout, message: 'Workout added' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a workout name
app.put('/api/workouts/:id', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).send({ message: 'Workout name is required.' });

    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      { name },
      { returnDocument: 'after' }
    );
    if (!workout) return res.status(404).send({ message: 'Workout not found' });
    res.send({ workout, message: 'Workout updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a workout
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    const workout = await WorkoutModel.findByIdAndDelete(req.params.id);
    if (!workout) return res.status(404).send({ message: 'Workout not found' });
    res.send({ workout, message: 'Workout deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Get workouts selected by a specific user (by email)
app.get('/api/user-workouts', async (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    if (!email) return res.status(400).send({ message: 'User email is required.' });

    const selected = await WorkoutModel.find({ selectedBy: email }).sort({ id: 1 });
    res.send(selected);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Toggle a workout selection for a specific user and save immediately
app.post('/api/user-workouts/toggle', async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const { workoutId } = req.body;
    if (!email || !workoutId) {
      return res.status(400).send({ message: 'Email and workoutId are required.' });
    }

    const workout = await WorkoutModel.findById(workoutId);
    if (!workout) return res.status(404).send({ message: 'Workout not found' });

    const alreadySelected = workout.selectedBy.includes(email);
    if (alreadySelected) {
      await WorkoutModel.findByIdAndUpdate(workoutId, { $pull: { selectedBy: email } });
    } else {
      await WorkoutModel.findByIdAndUpdate(workoutId, { $addToSet: { selectedBy: email } });
    }

    const selected = await WorkoutModel.find({ selectedBy: email }).sort({ id: 1 });
    res.send({ selected, message: alreadySelected ? 'Workout unselected' : 'Workout selected' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});
