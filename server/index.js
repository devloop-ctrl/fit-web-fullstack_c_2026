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
