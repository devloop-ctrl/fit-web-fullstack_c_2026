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

// Root health check route
app.get('/', (req, res) => {
  res.send('Backend API is running!');
});

const PORT = process.env.PORT || 3002;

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

// Login using email and bcrypt password check
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).send({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail });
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

// Register a new member account using MongoDB _id and unique email
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;

    if (!username || !email || !phone || !password) {
      return res.status(400).send({ message: 'All fields are required.' });
    }
    if (!/^[A-Za-z\s]+$/.test(String(username).trim())) {
      return res.status(400).send({ message: 'Username must contain letters only.' });
    }
    if (isNaN(phone)) {
      return res.status(400).send({ message: 'Phone must contain numbers only.' });
    }
    if (password.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await UserModel.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).send({ message: 'This email is already registered.' });
    }

    const hpass = await bcrypt.hash(password, 10);

    const newuser = await UserModel.create({
      username: String(username).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      role: 'member',
      password: hpass
    });

    newuser.password = undefined;
    res.send({ user: newuser, message: 'Registration successful. Please log in.' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Verify old password using email before unlocking password renewal
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const { email, oldPassword } = req.body;
    if (!email || !oldPassword) {
      return res.send({ valid: false, message: 'Email and old password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      return res.send({ valid: false, message: 'User not found' });
    }

    const match = await bcrypt.compare(oldPassword, user.password);
    if (match) {
      res.send({ valid: true, message: 'Old password verified' });
    } else {
      res.send({ valid: false, message: 'Old password is incorrect' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update password in MongoDB using email and bcrypt
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;
    if (!email || !currentPassword || !newPassword) {
      return res.status(400).send({ message: 'All password fields are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(401).send({ message: 'Current password is incorrect' });
    }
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

// Update editable profile fields by MongoDB _id (email stays read-only)
app.put('/api/profile/:id', async (req, res) => {
  try {
    const { username, phone } = req.body;

    if (!username || username.length < 3) {
      return res.status(400).send({ message: 'Username must be at least 3 characters.' });
    }
    if (!phone || isNaN(phone)) {
      return res.status(400).send({ message: 'Phone must contain numbers only.' });
    }

    const updated = await UserModel.findByIdAndUpdate(
      req.params.id,
      { username: String(username).trim(), phone: String(phone).trim() },
      { returnDocument: 'after' }
    ).select('username email phone role');

    if (!updated) {
      return res.status(404).send({ message: 'User not found' });
    }
    res.send({ user: updated, message: 'Profile updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// List all users (without passwords)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find()
      .select('username email phone role')
      .sort({ _id: -1 });
    res.send(users);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 3. RECORDS ----------

// Get records: filtered by user email for members, or all records for admin
app.get('/api/records', async (req, res) => {
  try {
    const email = req.query.email;
    if (email) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email role');
      if (!user) {
        return res.send([]);
      }

      if (user.role === 'admin') {
        const allRecords = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
        return res.send(allRecords);
      }

      const myRecords = await RecordModel.find({
        $or: [{ email: user.email }, { userId: user._id }]
      }).sort({ date: -1 });
      return res.send(myRecords);
    }

    const records = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
    res.send(records);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a measurement record linked to the user's _id and email
app.post('/api/records', async (req, res) => {
  try {
    const { email, date, height, weight, goal, healthProblem } = req.body;
    if (!email) {
      return res.status(400).send({ message: 'Email is required.' });
    }

    const h = Number(height);
    const w = Number(weight);

    if (isNaN(h) || h < 50 || h > 250) {
      return res.status(400).send({ message: 'Height must be between 50 and 250 cm.' });
    }
    if (isNaN(w) || w < 20 || w > 300) {
      return res.status(400).send({ message: 'Weight must be between 20 and 300 kg.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email');
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const { bmi, advice, calories, steps } = calculateHealth(h, w, goal, healthProblem);

    const record = await RecordModel.create({
      userId: user._id,
      email: user.email,
      height: h,
      weight: w,
      goal: goal,
      healthProblem: Boolean(healthProblem),
      bmi,
      calories,
      steps,
      date: date
    });

    res.send({ record, advice, message: 'Record saved' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a user's own record by MongoDB _id
app.put('/api/records/:id', async (req, res) => {
  try {
    const { email, date, height, weight, goal, healthProblem } = req.body;

    const h = Number(height);
    const w = Number(weight);

    if (isNaN(h) || h < 50 || h > 250) {
      return res.status(400).send({ message: 'Height must be between 50 and 250 cm.' });
    }
    if (isNaN(w) || w < 20 || w > 300) {
      return res.status(400).send({ message: 'Weight must be between 20 and 300 kg.' });
    }

    const existing = await RecordModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Record not found' });
    }

    if (email) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email role');
      if (!user) {
        return res.status(404).send({ message: 'User not found' });
      }
      const isAdmin = user.role === 'admin';
      const isOwner = existing.email === user.email;
      if (!isOwner && !isAdmin) {
        return res.status(403).send({ message: 'You can only update your own records.' });
      }
    }

    const { bmi, advice, calories, steps } = calculateHealth(h, w, goal, healthProblem);

    const record = await RecordModel.findByIdAndUpdate(
      req.params.id,
      { date, height: h, weight: w, goal, healthProblem: Boolean(healthProblem), bmi, calories, steps },
      { returnDocument: 'after', runValidators: true }
    );
    res.send({ record, advice, message: 'Record updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a record by MongoDB _id
app.delete('/api/records/:id', async (req, res) => {
  try {
    const email = req.query.email;
    const existing = await RecordModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Record not found' });
    }

    if (email) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email role');
      if (!user) {
        return res.status(404).send({ message: 'User not found' });
      }
      const isAdmin = user.role === 'admin';
      const isOwner = existing.email === user.email;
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

// ---------- 4. TSHIRTS ----------

// Get all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    const tshirts = await TshirtModel.find().sort({ _id: -1 });
    res.send(tshirts);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, image } = req.body;
    if (!title || !image) {
      return res.status(400).send({ message: 'Title and photo URL are required.' });
    }
    if (/\d/.test(title)) {
      return res.status(400).send({ message: 'Title cannot contain numbers.' });
    }
    if (isNaN(price) || Number(price) <= 0) {
      return res.status(400).send({ message: 'Price must be greater than 0.' });
    }

    const tshirt = await TshirtModel.create({ title, price: Number(price), image });
    res.send({ tshirt, message: 'T-shirt added' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a t-shirt by MongoDB _id
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, image } = req.body;
    if (!title || !image) {
      return res.status(400).send({ message: 'Title and photo URL are required.' });
    }
    if (/\d/.test(title)) {
      return res.status(400).send({ message: 'Title cannot contain numbers.' });
    }
    if (isNaN(price) || Number(price) <= 0) {
      return res.status(400).send({ message: 'Price must be greater than 0.' });
    }

    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      { title, price: Number(price), image },
      { returnDocument: 'after' }
    );
    if (!tshirt) {
      return res.status(404).send({ message: 'T-shirt not found' });
    }
    res.send({ tshirt, message: 'T-shirt updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a t-shirt by MongoDB _id
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const delTshirt = await TshirtModel.findByIdAndDelete(req.params.id);
    if (!delTshirt) {
      return res.status(404).send({ message: 'T-shirt not found' });
    }
    res.send({ tshirt: delTshirt, message: 'T-shirt deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 5. BILLS ----------

// Get bills: members see only their own bills by email; admin sees all bills
app.get('/api/bills', async (req, res) => {
  try {
    const email = req.query.email;
    if (email) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email role');
      if (!user) {
        return res.send([]);
      }

      if (user.role === 'admin') {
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

// Create a bill using MongoDB _id directly
app.post('/api/bills', async (req, res) => {
  try {
    const { email, items } = req.body;
    if (!email || !items || items.length === 0) {
      return res.status(400).send({ message: 'Order must include email and at least one item.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email: normalizedEmail }).select('_id email');
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const billItems = [];
    let total = 0;

    for (const item of items) {
      const qty = Number(item.qty);
      if (isNaN(qty) || qty <= 0) {
        return res.status(400).send({ message: 'Item quantity must be greater than 0.' });
      }
      const shirt = await TshirtModel.findOne({ _id: item.tshirtId });
      if (!shirt) {
        return res.status(400).send({ message: 'T-shirt not found.' });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty });
      total = total + shirt.price * qty;
    }

    const bill = await BillModel.create({
      userId: user._id,
      email: user.email,
      items: billItems,
      total: Number(total.toFixed(2)),
      status: 'not checked'
    });

    res.send({ bill, message: 'Order completed' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Admin only: update a bill state from "not checked" to "paid"
app.put('/api/bills/:id', async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(403).send({ message: 'Only admin can update bill status.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const adminUser = await UserModel.findOne({ email: normalizedEmail }).select('role');
    if (!adminUser || adminUser.role !== 'admin') {
      return res.status(403).send({ message: 'Only admin can update bill status.' });
    }

    const existing = await BillModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Bill not found' });
    }

    if (existing.status === 'paid') {
      return res.status(400).send({ message: 'Paid bills cannot be updated.' });
    }
    if (existing.status !== 'not checked') {
      return res.status(400).send({ message: 'Only not checked bills can be updated to paid.' });
    }

    const bill = await BillModel.findByIdAndUpdate(
      req.params.id,
      { status: 'paid' },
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
    const email = req.query.email;
    if (!email) {
      return res.status(403).send({ message: 'Only admin can delete bills.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const adminUser = await UserModel.findOne({ email: normalizedEmail }).select('role');
    if (!adminUser || adminUser.role !== 'admin') {
      return res.status(403).send({ message: 'Only admin can delete bills.' });
    }

    const existing = await BillModel.findOne({ _id: req.params.id });
    if (!existing) {
      return res.status(404).send({ message: 'Bill not found' });
    }

    if (existing.status === 'paid') {
      return res.status(400).send({ message: 'Paid bills cannot be deleted.' });
    }
    if (existing.status !== 'not checked') {
      return res.status(400).send({ message: 'Only not checked bills can be deleted.' });
    }

    const delBill = await BillModel.findByIdAndDelete(req.params.id);
    res.send({ bill: delBill, message: 'Bill deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- 6. WORKOUTS ----------

// Get all workouts sorted by MongoDB _id
app.get('/api/workouts', async (req, res) => {
  try {
    const workouts = await WorkoutModel.find().sort({ _id: 1 });
    res.send(workouts);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a new workout using MongoDB _id
app.post('/api/workouts', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).send({ message: 'Workout title is required.' });
    }
    if (!/^[A-Za-z\s]+$/.test(String(title).trim())) {
      return res.status(400).send({ message: 'Workout name must contain letters only.' });
    }

    const workout = await WorkoutModel.create({ title: String(title).trim() });
    res.send({ workout, message: 'Workout added' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a workout title by MongoDB _id
app.put('/api/workouts/:id', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).send({ message: 'Workout title is required.' });
    }

    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      { title: String(title).trim() },
      { returnDocument: 'after' }
    );
    if (!workout) {
      return res.status(404).send({ message: 'Workout not found' });
    }
    res.send({ workout, message: 'Workout updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a workout by MongoDB _id
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    const workout = await WorkoutModel.findByIdAndDelete(req.params.id);
    if (!workout) {
      return res.status(404).send({ message: 'Workout not found' });
    }
    res.send({ workout, message: 'Workout deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Get workouts selected by a specific user email
app.get('/api/user-workouts', async (req, res) => {
  try {
    const email = req.query.email;
    if (!email) {
      return res.status(400).send({ message: 'User email is required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const selected = await WorkoutModel.find({ selectedBy: normalizedEmail }).sort({ _id: 1 });
    res.send(selected);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Toggle a workout selection for a specific user email and save immediately
app.post('/api/user-workouts/toggle', async (req, res) => {
  try {
    const { email, workoutId } = req.body;
    if (!email || !workoutId) {
      return res.status(400).send({ message: 'Email and workoutId are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const workout = await WorkoutModel.findById(workoutId);
    if (!workout) {
      return res.status(404).send({ message: 'Workout not found' });
    }

    if (workout.selectedBy.includes(normalizedEmail)) {
      await WorkoutModel.findByIdAndUpdate(workoutId, { $pull: { selectedBy: normalizedEmail } });
    } else {
      await WorkoutModel.findByIdAndUpdate(workoutId, { $addToSet: { selectedBy: normalizedEmail } });
    }

    const selected = await WorkoutModel.find({ selectedBy: normalizedEmail }).sort({ _id: 1 });
    res.send({ selected, message: 'Updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});
