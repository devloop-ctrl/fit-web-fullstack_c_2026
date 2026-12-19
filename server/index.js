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

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3002;

// Optional custom DNS servers for networks that block SRV lookups
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(',').map((server) => server.trim()));
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('Database connected..'))
  .catch((error) => console.error('Database connection error:', error.message));

app.listen(PORT, () => {
  console.log('Server connected at port no ' + PORT);
});

// Business logic: calculate BMI, advice, calories, and steps on the server only
const calculateHealth = (height, weight, goal, extraCalories) => {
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
  } else if (goal === 'gain' && extraCalories) {
    calories = baseCalories + 300;
  }

  return { bmi, advice, calories, calorieNote, steps };
};

// ---------- AUTH ----------

// Login with email and password only
app.post('/api/auth/login', async (req, res) => {
  try {
    const cleanEmail = (req.body.email || '').trim();
    const password = req.body.password || '';

    if (!cleanEmail || !password) {
      return res.status(400).send({ message: 'Email and password are required.' });
    }

    const user = await UserModel.findOne({ email: cleanEmail });
    if (user) {
      const isPasswordMatch = await bcrypt.compare(password, user.password);
      if (isPasswordMatch) {
        user.password = undefined;
        res.send({ user: user, message: 'success' });
      } else {
        res.status(401).send({ message: 'Incorrect email or password.' });
      }
    } else {
      res.status(401).send({ message: 'Incorrect email or password.' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Register a new member
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!username || !email) {
      return res.status(400).send({ message: 'Username and email are required.' });
    }
    if (phone.length !== 8 || isNaN(phone) || (phone[0] !== '7' && phone[0] !== '9')) {
      return res.status(400).send({ message: 'Phone must be an 8-digit Omani number starting with 7 or 9.' });
    }
    if (password.length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const existingUser = await UserModel.findOne({ $or: [{ username: username }, { email: email }] });
    if (existingUser) {
      res.status(400).send({ message: 'This account or email is already registered.' });
    } else {
      // Hash the password before saving
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new UserModel({
        userId: 'U-' + Date.now(),
        username: username,
        name: username,
        email: email,
        phone: phone,
        role: 'Member',
        password: hashedPassword
      });
      await newUser.save();

      newUser.password = undefined;
      res.send({ user: newUser, message: 'Registration successful. Please log in.' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Check the old password before the password form is unlocked
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const { userId, oldPassword } = req.body;
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.send({ valid: false, message: 'User not found' });
    }

    const isPasswordMatch = await bcrypt.compare(oldPassword || '', user.password);
    if (isPasswordMatch) {
      res.send({ valid: true, message: 'Old password verified' });
    } else {
      res.send({ valid: false, message: 'Old password is incorrect' });
    }
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Change the password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const isPasswordMatch = await bcrypt.compare(currentPassword || '', user.password);
    if (!isPasswordMatch) {
      return res.status(401).send({ message: 'Current password is incorrect' });
    }
    if (String(newPassword || '').length < 6) {
      return res.status(400).send({ message: 'Password must be at least 6 characters.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.send({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- USERS ----------

// Update the logged-in user's profile
app.put('/api/profile/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const newUsername = (req.body.username || '').trim();
    if (newUsername && newUsername !== user.username) {
      const takenUser = await UserModel.findOne({ _id: { $ne: user._id }, username: newUsername });
      if (takenUser) {
        return res.status(400).send({ message: 'Username is already taken' });
      }
      user.username = newUsername;
    }
    if (req.body.name !== undefined) user.name = req.body.name;
    if (req.body.phone !== undefined) user.phone = req.body.phone;

    await user.save();
    user.password = undefined;
    res.send({ user: user, message: 'Profile updated' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// List all users without passwords (admin page)
app.get('/api/users', async (req, res) => {
  try {
    const users = await UserModel.find({}, { password: 0, __v: 0 }).sort({ createdAt: -1 });
    res.send(users);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- RECORDS (collection 1) ----------

// Preview calculation on the server without saving
app.post('/api/records/calculate', (req, res) => {
  const height = Number(req.body.height);
  const weight = Number(req.body.weight);
  if (!(height > 0) || !(weight > 0)) {
    return res.status(400).send({ message: 'Please enter a valid positive height and weight.' });
  }

  const goal = req.body.goal || 'lose';
  const fatLossFocus = Boolean(req.body.fatLossFocus);
  const healthResult = calculateHealth(height, weight, goal, fatLossFocus);
  res.send(healthResult);
});

// Read all records (client filters by user when needed)
app.get('/api/records', async (req, res) => {
  try {
    const records = await RecordModel.find().populate('userId', 'email').sort({ date: -1 });
    if (records.length === 0) {
      return res.send([]);
    }
    res.send(records);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a record: validate, then calculate BMI, calories and steps on the server
app.post('/api/records', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId).select('-password -__v');
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const goal = req.body.goal || 'lose';
    const fatLossFocus = Boolean(req.body.fatLossFocus);
    const { bmi, calories, steps } = calculateHealth(height, weight, goal, fatLossFocus);

    const newRecord = new RecordModel({
      userId: req.body.userId,
      date: req.body.date || Date.now(),
      height: height,
      weight: weight,
      goal: goal,
      fatLossFocus: fatLossFocus,
      bmi: bmi,
      calories: calories,
      steps: steps
    });
    await newRecord.save();

    res.send({ record: { ...newRecord.toObject(), user: user }, message: 'Record saved' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a record: validate and recalculate before saving
app.put('/api/records/:id', async (req, res) => {
  try {
    const height = Number(req.body.height);
    const weight = Number(req.body.weight);
    if (!(height > 0) || !(weight > 0)) {
      return res.status(400).send({ message: 'Height and weight must be positive numbers.' });
    }

    const record = await RecordModel.findOne({ _id: req.params.id });
    if (!record) {
      return res.status(404).send({ message: 'Record not found' });
    }

    const goal = req.body.goal || 'lose';
    const fatLossFocus = Boolean(req.body.fatLossFocus);
    const { bmi, calories, steps } = calculateHealth(height, weight, goal, fatLossFocus);

    record.date = req.body.date;
    record.height = height;
    record.weight = weight;
    record.goal = goal;
    record.fatLossFocus = fatLossFocus;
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
    const deletedRecord = await RecordModel.findOneAndDelete({ _id: req.params.id });
    if (!deletedRecord) {
      return res.status(404).send({ message: 'Record not found' });
    }
    res.send({ message: 'Record deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- TSHIRTS (collection 2) ----------

// Read all t-shirts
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
    const { title, price, stock, image } = req.body;
    if (!title || !image) {
      return res.status(400).send({ message: 'Title and photo URL are required.' });
    }
    if (!(Number(price) >= 0)) {
      return res.status(400).send({ message: 'Price must be 0 or more.' });
    }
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
    if (!title || !image) {
      return res.status(400).send({ message: 'Title and photo URL are required.' });
    }
    if (!(Number(price) >= 0)) {
      return res.status(400).send({ message: 'Price must be 0 or more.' });
    }
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).send({ message: 'Stock must be a whole number of 0 or more.' });
    }

    const tshirt = await TshirtModel.findOne({ _id: req.params.id });
    if (!tshirt) {
      return res.status(404).send({ message: 'T-shirt not found' });
    }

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
    const deletedTshirt = await TshirtModel.findOneAndDelete({ _id: req.params.id });
    if (!deletedTshirt) {
      return res.status(404).send({ message: 'T-shirt not found' });
    }
    res.send({ message: 'T-shirt deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ---------- BILLS (collection 3) ----------

// Read all bills (client filters by user when needed)
app.get('/api/bills', async (req, res) => {
  try {
    const bills = await BillModel.find().sort({ date: -1 });
    if (bills.length === 0) {
      return res.send([]);
    }
    res.send(bills);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Create a bill: check items and stock, calculate total, reduce stock
app.post('/api/bills', async (req, res) => {
  try {
    const user = await UserModel.findById(req.body.userId);
    if (!user) {
      return res.status(404).send({ message: 'User not found' });
    }

    const requestedItems = req.body.items || [];
    if (requestedItems.length === 0) {
      return res.status(400).send({ message: 'Order must include at least one item.' });
    }

    const billItems = [];
    let totalAmount = 0;

    for (const item of requestedItems) {
      const quantity = Number(item.qty);
      const tshirt = await TshirtModel.findById(item.tshirtId);

      if (!tshirt) {
        return res.status(400).send({ message: 'One of the t-shirts is no longer available' });
      }
      if (quantity <= 0 || tshirt.stock < quantity) {
        return res.status(400).send({ message: `Only ${tshirt.stock} left of ${tshirt.title}` });
      }

      billItems.push({
        tshirtId: tshirt._id,
        title: tshirt.title,
        price: tshirt.price,
        qty: quantity
      });
      totalAmount += tshirt.price * quantity;
    }

    // Business logic: reduce stock for each ordered t-shirt
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId }, { $inc: { stock: -item.qty } });
    }

    const newBill = new BillModel({
      userId: user._id,
      email: user.email,
      items: billItems,
      total: Number(totalAmount.toFixed(2)),
      isPaid: true
    });
    await newBill.save();

    res.send({ bill: newBill, message: 'Order completed' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Update a bill: change paid status
app.put('/api/bills/:id', async (req, res) => {
  try {
    if (typeof req.body.isPaid !== 'boolean') {
      return res.status(400).send({ message: 'isPaid must be true or false.' });
    }

    const bill = await BillModel.findOne({ _id: req.params.id });
    if (!bill) {
      return res.status(404).send({ message: 'Bill not found' });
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
    const deletedBill = await BillModel.findOneAndDelete({ _id: req.params.id });
    if (!deletedBill) {
      return res.status(404).send({ message: 'Bill not found' });
    }
    res.send({ message: 'Bill deleted' });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});
