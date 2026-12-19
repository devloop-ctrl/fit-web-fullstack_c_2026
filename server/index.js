import dns from 'node:dns';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';

import UserModel from './models/Users.js';
import BillModel from './models/Bills.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';

const PORT = process.env.PORT || 3002;

// Optional custom DNS servers for networks that block SRV lookups
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
}

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('Database connected'))
  .catch((error) => console.error('Database connection error:', error.message));

// ---------- AUTH ----------

// Login with email and password only
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim();
    const password = req.body.password || '';
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await UserModel.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    user.password = undefined;
    res.json({ user, message: 'success' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Register a new member
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!username || !email) return res.status(400).json({ message: 'Username and email are required.' });
    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({ message: 'Phone must be an 8-digit Omani number starting with 7 or 9.' });
    }
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const exists = await UserModel.findOne({ $or: [{ username }, { email }] });
    if (exists) return res.status(400).json({ message: 'This account or email is already registered.' });

    // Hash the password before saving
    const id = 'U-' + Date.now();
    const user = await new UserModel({
      id,
      userId: id,
      username,
      name: username,
      fullName: username,
      email,
      phone,
      role: 'Member',
      password: await bcrypt.hash(password, 10)
    }).save();

    user.password = undefined;
    res.json({ user, message: 'Registration successful. Please log in.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Check the old password before the password form is unlocked
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.json({ valid: false, message: 'User not found' });
    if (!(await bcrypt.compare(req.body.oldPassword || '', user.password))) {
      return res.json({ valid: false, message: 'Old password is incorrect' });
    }
    res.json({ valid: true, message: 'Old password verified' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Change the password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!(await bcrypt.compare(req.body.currentPassword || '', user.password))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    if (String(req.body.newPassword || '').length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    user.password = await bcrypt.hash(req.body.newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ---------- USERS ----------

// Update the logged-in user's profile and saved location
app.put('/api/profile/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const username = (req.body.username || '').trim();
    if (username && username !== user.username) {
      const taken = await UserModel.findOne({ _id: { $ne: user._id }, username });
      if (taken) return res.status(400).json({ message: 'Username is already taken' });
      user.username = username;
    }
    if (req.body.name !== undefined) {
      user.name = req.body.name;
      user.fullName = req.body.name;
    }
    if (req.body.phone !== undefined) user.phone = req.body.phone;
    if (req.body.country !== undefined) user.country = req.body.country;
    if (req.body.showLocation !== undefined) user.showLocation = Boolean(req.body.showLocation);
    if (req.body.location !== undefined) {
      const location = req.body.location;
      // Save only real numeric coordinates
      user.location = location && typeof location.lat === 'number' && typeof location.lng === 'number'
        ? { lat: location.lat, lng: location.lng }
        : undefined;
    }

    await user.save();
    user.password = undefined;
    res.json({ user, message: 'Profile updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// List all users without passwords (admin page)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find().select('-password -__v').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ---------- RECORDS (collection 1) ----------

// Read all records, or only one member's records with ?userId=
app.get('/api/records', async (req, res) => {
  try {
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }
    const match = req.query.userId ? { userId: new mongoose.Types.ObjectId(req.query.userId) } : {};
    const records = await RecordModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a record: validate, then calculate BMI, calories and steps on the server
app.post('/api/records', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId).select('-password -__v');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).json({ message: 'Height and weight must be positive numbers.' });
    }
    const goal = req.body.goal || 'lose';
    const extraCalories = Boolean(req.body.fatLossFocus);

    // Business logic: BMI, base calories, and steps using simple if / else if / else
    const bmi = Number((weight / ((height / 100) * (height / 100))).toFixed(1));
    let baseCalories = 2100;
    let steps = 600;
    if (bmi > 20) {
      baseCalories = 1900;
      steps = 1000;
    } else if (bmi < 20) {
      baseCalories = 2500;
      steps = 500;
    }

    // Apply radio button and checkbox calorie adjustment
    let calories = baseCalories;
    if (goal === 'lose') {
      calories = baseCalories - 200;
    } else if (goal === 'gain' && extraCalories) {
      calories = baseCalories + 300;
    }

    const record = await new RecordModel({
      userId: req.body.userId,
      date: req.body.date || Date.now(),
      height,
      weight,
      age: Number(req.body.age) || 25,
      gender: req.body.gender || 'male',
      goal,
      activity: req.body.activity || 'moderate',
      fatLossFocus: extraCalories,
      bmi,
      calories,
      steps
    }).save();

    res.json({ record: { ...record.toObject(), user }, message: 'Record saved' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a record: validate and recalculate before saving
app.put('/api/records/:id', async (req, res) => {
  try {
    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).json({ message: 'Height and weight must be positive numbers.' });
    }
    const goal = req.body.goal || 'lose';
    const extraCalories = Boolean(req.body.fatLossFocus);

    // Business logic: BMI, base calories, and steps using simple if / else if / else
    const bmi = Number((weight / ((height / 100) * (height / 100))).toFixed(1));
    let baseCalories = 2100;
    let steps = 600;
    if (bmi > 20) {
      baseCalories = 1900;
      steps = 1000;
    } else if (bmi < 20) {
      baseCalories = 2500;
      steps = 500;
    }

    // Apply radio button and checkbox calorie adjustment
    let calories = baseCalories;
    if (goal === 'lose') {
      calories = baseCalories - 200;
    } else if (goal === 'gain' && extraCalories) {
      calories = baseCalories + 300;
    }

    const record = await RecordModel.findOneAndUpdate(
      { _id: req.params.id },
      {
        date: req.body.date,
        height,
        weight,
        age: Number(req.body.age) || 25,
        gender: req.body.gender || 'male',
        goal,
        activity: req.body.activity || 'moderate',
        fatLossFocus: extraCalories,
        bmi,
        calories,
        steps
      },
      { returnDocument: 'after', runValidators: true }
    );
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ record, message: 'Record updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a record
app.delete('/api/records/:id', async (req, res) => {
  try {
    const record = await RecordModel.findOneAndDelete({ _id: req.params.id });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ---------- TSHIRTS (collection 2) ----------

// Read all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    const tshirts = await TshirtModel.find().sort({ createdAt: -1 });
    res.json(tshirts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;
    if (!title || !image) return res.status(400).json({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).json({ message: 'Price must be 0 or more.' });
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock must be a whole number of 0 or more.' });
    }

    const tshirt = await new TshirtModel({ title, price, stock, color, image, desc, isAvailable, releaseDate }).save();
    res.json({ tshirt, message: 'T-shirt added' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a t-shirt
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;
    if (!title || !image) return res.status(400).json({ message: 'Title and photo URL are required.' });
    if (!(Number(price) >= 0)) return res.status(400).json({ message: 'Price must be 0 or more.' });
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock must be a whole number of 0 or more.' });
    }

    const tshirt = await TshirtModel.findOneAndUpdate(
      { _id: req.params.id },
      { title, price, stock, color, image, desc, isAvailable, releaseDate },
      { returnDocument: 'after', runValidators: true }
    );
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });
    res.json({ tshirt, message: 'T-shirt updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a t-shirt
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const tshirt = await TshirtModel.findOneAndDelete({ _id: req.params.id });
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });
    res.json({ message: 'T-shirt deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ---------- BILLS (collection 3) ----------

// Read all bills, or only one member's bills with ?userId=
app.get('/api/bills', async (req, res) => {
  try {
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }
    const match = req.query.userId ? { userId: new mongoose.Types.ObjectId(req.query.userId) } : {};
    const bills = await BillModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);
    res.json(bills);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a bill: validate items, check stock, calculate the total, reduce stock
app.post('/api/bills', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) return res.status(400).json({ message: 'Order must include at least one item.' });

    const billItems = [];
    for (const { tshirtId, qty } of items) {
      const quantity = Number(qty);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ message: 'Item quantity must be a positive whole number.' });
      }
      const shirt = await TshirtModel.findById(tshirtId);
      if (!shirt || !shirt.isAvailable) {
        return res.status(400).json({ message: 'One of the t-shirts is no longer available' });
      }
      if (shirt.stock < quantity) {
        return res.status(400).json({ message: `Only ${shirt.stock} left of ${shirt.title}` });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty: quantity });
    }

    // Business logic: total price and stock update
    const total = Number(billItems.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId }, { $inc: { stock: -item.qty } });
    }

    const bill = await new BillModel({
      userId: user._id,
      customerName: user.name || user.username,
      email: user.email,
      items: billItems,
      subtotal: total,
      total,
      isPaid: true
    }).save();

    res.json({ bill, message: 'Order completed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a bill: change paid status and recalculate the total from its items
app.put('/api/bills/:id', async (req, res) => {
  try {
    if (typeof req.body.isPaid !== 'boolean') {
      return res.status(400).json({ message: 'isPaid must be true or false.' });
    }
    const bill = await BillModel.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    bill.isPaid = req.body.isPaid;
    bill.subtotal = Number(bill.items.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));
    bill.total = bill.subtotal;
    await bill.save();

    res.json({ bill, message: 'Bill updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a bill
app.delete('/api/bills/:id', async (req, res) => {
  try {
    const bill = await BillModel.findOneAndDelete({ _id: req.params.id });
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    res.json({ message: 'Bill deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.listen(PORT, () => console.log(`FitPulse server running on port ${PORT}`));
