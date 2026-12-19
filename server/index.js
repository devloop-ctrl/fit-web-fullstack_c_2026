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

// Helper: calculate BMI, advice, calories, and steps on the server
const calculateHealth = (height, weight, goal, fatLossFocus) => {
  const bmi = Number((weight / ((height / 100) * (height / 100))).toFixed(1));
  let advice = 'You are average.';
  let baseCalories = 2100;
  let steps = 600;

  if (bmi > 20) {
    advice = 'You need to lose weight.';
    baseCalories = 1900;
    steps = 1000;
  } else if (bmi < 20) {
    advice = 'You are healthy and lean.';
    baseCalories = 2500;
    steps = 500;
  }

  let calories = baseCalories;
  let calorieNote = '';
  if (goal === 'lose') {
    calories = baseCalories - 200;
    calorieNote = 'Additional calorie adjustment calculated (-200 kcal).';
  } else if (goal === 'gain' && fatLossFocus) {
    calories = baseCalories + 300;
  }

  return { bmi, advice, calories, calorieNote, steps };
};

// ---------- AUTH & USERS ----------

// Login with email and password
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).send({ message: 'Email and password are required.' });
    }

    const user = await UserModel.findOne({ email: email.trim() });
    if (user) {
      const match = await bcrypt.compare(password, user.password);
      if (match) {
        user.password = undefined;
        res.send({ user: user, message: 'success' });
      } else {
        res.status(401).send({ message: 'Invalid Credentials' });
      }
    } else {
      res.status(401).send({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Register a new member
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;
    if (!username || !email) {
      return res.status(400).send({ message: 'Username and email are required.' });
    }
    if (!/^[79]\d{7}$/.test((phone || '').trim())) {
      return res.status(400).send({ message: 'Phone must be an 8-digit Omani number starting with 7 or 9.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const exists = await UserModel.findOne({   email: email.trim()  });
    if (exists) {
      res.status(400).send({ message: 'User already exists..' });
    } else {
      const hpass = await bcrypt.hash(password, 10);
      const userId = 'U-' + Date.now();
      const newuser = new UserModel({
        id: userId,
        userId: userId,
        username: username.trim(),
        name: username.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: 'Member',
        password: hpass
      });
      await newuser.save();
      newuser.password = undefined;
      res.send({ user: newuser, message: 'User Registered' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Check old password before password change
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const { userId, oldPassword } = req.body;
    const user = await UserModel.findOne({ _id: userId });
    if (!user) return res.send({ valid: false, message: 'User not found' });

    const match = await bcrypt.compare(oldPassword || '', user.password);
    if (match) {
      res.send({ valid: true, message: 'Old password verified' });
    } else {
      res.send({ valid: false, message: 'Old password is incorrect' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Change password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    const user = await UserModel.findOne({ _id: userId });
    if (!user) return res.status(404).send({ message: 'User not found' });

    const match = await bcrypt.compare(currentPassword || '', user.password);
    if (!match) return res.status(401).send({ message: 'Current password is incorrect' });
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.send({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update profile
app.put('/api/profile/:id', async (req, res) => {
  try {
    const { username, name, phone } = req.body;
    const user = await UserModel.findOne({ _id: req.params.id });
    if (!user) return res.status(404).send({ message: 'User not found' });

    if (username && username.trim() !== user.username) {
      const taken = await UserModel.findOne({ _id: { $ne: user._id }, username: username.trim() });
      if (taken) return res.status(400).send({ message: 'Username is already taken' });
      user.username = username.trim();
    }
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    await user.save();
    user.password = undefined;
    res.send({ user: user, message: 'Profile updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// List all users (without passwords)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find({}, { password: 0, __v: 0 }).sort({ createdAt: -1 });
    res.send(users);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- RECORDS (Collection 1) ----------

// Preview BMI, calories, and steps on the server
app.post('/api/records/calculate', (req, res) => {
  const height = Number(req.body.height);
  const weight = Number(req.body.weight);
  if (!(height > 0) || !(weight > 0)) {
    return res.status(400).send({ message: 'Please enter a valid positive height and weight.' });
  }
  const result = calculateHealth(height, weight, req.body.goal || 'lose', Boolean(req.body.fatLossFocus));
  res.send(result);
});

// Get all records
app.get('/api/records', async (req, res) => {
  try {
    const records = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
    res.send(records);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Save a new record
app.post('/api/records', async (req, res) => {
  try {
    const { userId, date, goal, fatLossFocus } = req.body;
    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const user = await UserModel.findOne({ _id: userId });
    if (!user) return res.status(404).send({ message: 'User not found' });

    const { bmi, calories, steps } = calculateHealth(height, weight, goal || 'lose', Boolean(fatLossFocus));
    const newRecord = new RecordModel({
      userId,
      date: date || Date.now(),
      height,
      weight,
      goal: goal || 'lose',
      fatLossFocus: Boolean(fatLossFocus),
      bmi,
      calories,
      steps
    });
    await newRecord.save();
    res.send({ record: newRecord, message: 'Record saved' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a record
app.put('/api/records/:id', async (req, res) => {
  try {
    const { date, goal, fatLossFocus } = req.body;
    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const record = await RecordModel.findOne({ _id: req.params.id });
    if (!record) return res.status(404).send({ message: 'Record not found' });

    const { bmi, calories, steps } = calculateHealth(height, weight, goal || 'lose', Boolean(fatLossFocus));
    record.date = date;
    record.height = height;
    record.weight = weight;
    record.goal = goal || 'lose';
    record.fatLossFocus = Boolean(fatLossFocus);
    record.bmi = bmi;
    record.calories = calories;
    record.steps = steps;
    await record.save();
    res.send({ record: record, message: 'Record updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a record
app.delete('/api/records/:id', async (req, res) => {
  try {
    const delRecord = await RecordModel.findOneAndDelete({ _id: req.params.id });
    if (!delRecord) return res.status(404).send({ message: 'Record not found' });
    res.send({ record: delRecord, message: 'Record deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- TSHIRTS (Collection 2) ----------

// Get all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    const tshirts = await TshirtModel.find().sort({ createdAt: -1 });
    res.send(tshirts);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Save a new t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, stock, image } = req.body;
    if (!title || !image) return res.status(400).send({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).send({ message: 'Price must be 0 or more.' });
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).send({ message: 'Stock must be a whole number of 0 or more.' });
    }

    const newTshirt = new TshirtModel({ title, price, stock, image });
    await newTshirt.save();
    res.send({ tshirt: newTshirt, message: 'T-shirt added' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a t-shirt
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, stock, image } = req.body;
    if (!title || !image) return res.status(400).send({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).send({ message: 'Price must be 0 or more.' });
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).send({ message: 'Stock must be a whole number of 0 or more.' });
    }

    const tshirt = await TshirtModel.findOne({ _id: req.params.id });
    if (!tshirt) return res.status(404).send({ message: 'T-shirt not found' });

    tshirt.title = title;
    tshirt.price = price;
    tshirt.stock = stock;
    tshirt.image = image;
    await tshirt.save();
    res.send({ tshirt: tshirt, message: 'T-shirt updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a t-shirt
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const delTshirt = await TshirtModel.findOneAndDelete({ _id: req.params.id });
    if (!delTshirt) return res.status(404).send({ message: 'T-shirt not found' });
    res.send({ tshirt: delTshirt, message: 'T-shirt deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- BILLS (Collection 3) ----------

// Get all bills
app.get('/api/bills', async (req, res) => {
  try {
    const bills = await BillModel.find().sort({ date: -1 });
    res.send(bills);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Save a new bill: check stock, calculate total, reduce stock
app.post('/api/bills', async (req, res) => {
  try {
    const { userId, items } = req.body;
    const user = await UserModel.findOne({ _id: userId });
    if (!user) return res.status(404).send({ message: 'User not found' });
    if (!items || items.length === 0) {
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
      if (shirt.stock < qty) {
        return res.status(400).send({ message: `Only ${shirt.stock} left of ${shirt.title}` });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty });
      total = total + shirt.price * qty;
    }

    for (const item of billItems) {
      const shirt = await TshirtModel.findOne({ _id: item.tshirtId });
      shirt.stock = shirt.stock - item.qty;
      await shirt.save();
    }

    const newBill = new BillModel({
      userId: user._id,
      email: user.email,
      items: billItems,
      total: Number(total.toFixed(2)),
      isPaid: true
    });
    await newBill.save();
    res.send({ bill: newBill, message: 'Order completed' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a bill
app.put('/api/bills/:id', async (req, res) => {
  try {
    const bill = await BillModel.findOne({ _id: req.params.id });
    if (!bill) return res.status(404).send({ message: 'Bill not found' });

    if (typeof req.body.isPaid !== 'boolean') {
      return res.status(400).send({ message: 'isPaid must be true or false.' });
    }
    bill.isPaid = req.body.isPaid;
    await bill.save();
    res.send({ bill: bill, message: 'Bill updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Delete a bill
app.delete('/api/bills/:id', async (req, res) => {
  try {
    const delBill = await BillModel.findOneAndDelete({ _id: req.params.id });
    if (!delBill) return res.status(404).send({ message: 'Bill not found' });
    res.send({ bill: delBill, message: 'Bill deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});
