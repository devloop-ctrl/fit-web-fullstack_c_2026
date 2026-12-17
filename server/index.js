// _________
// IMPORTS & APP SETUP (Express, CORS, MongoDB connection, and models)
// _________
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
import ShopModel from './models/Shop.js';
import AdminInsightModel from './models/AdminInsight.js';

dns.setServers(['8.8.8.8', '8.8.4.4']);

// Server port: reads PORT env
const PORT = process.env.PORT || 3002;
// DB connection: reads MONGODB_URI
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const RENDER_BACKEND = process.env.render_backend || '';
const RENDER_FRONTEND = process.env.render_frontend || '';

// Auto-seeds 5 sample weekly insights if admin_insight collection is empty
const seedAdminInsights = async () => {
  const count = await AdminInsightModel.countDocuments();
  if (count > 0) return;

  await AdminInsightModel.insertMany([
    {
      totalBills: 4,
      totalUsers: 8,
      countries: [{ country: 'Oman', count: 5 }, { country: 'UAE', count: 2 }, { country: 'Unknown', count: 1 }],
      periodLabel: 'Week 1 Summary',
      generatedBy: 'admin@test.com',
      generatedAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000)
    },
    {
      totalBills: 7,
      totalUsers: 11,
      countries: [{ country: 'Oman', count: 7 }, { country: 'UAE', count: 2 }, { country: 'Saudi Arabia', count: 1 }, { country: 'Unknown', count: 1 }],
      periodLabel: 'Week 2 Summary',
      generatedBy: 'admin@test.com',
      generatedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000)
    },
    {
      totalBills: 10,
      totalUsers: 14,
      countries: [{ country: 'Oman', count: 8 }, { country: 'UAE', count: 3 }, { country: 'Saudi Arabia', count: 2 }, { country: 'Unknown', count: 1 }],
      periodLabel: 'Week 3 Summary',
      generatedBy: 'admin@test.com',
      generatedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
    },
    {
      totalBills: 13,
      totalUsers: 17,
      countries: [{ country: 'Oman', count: 10 }, { country: 'UAE', count: 4 }, { country: 'Saudi Arabia', count: 2 }, { country: 'Unknown', count: 1 }],
      periodLabel: 'Week 4 Summary',
      generatedBy: 'admin@test.com',
      generatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    },
    {
      totalBills: 16,
      totalUsers: 20,
      countries: [{ country: 'Oman', count: 12 }, { country: 'UAE', count: 4 }, { country: 'Saudi Arabia', count: 2 }, { country: 'Unknown', count: 2 }],
      periodLabel: 'Week 5 Summary',
      generatedBy: 'admin@test.com',
      generatedAt: new Date()
    }
  ]);
  console.log('Seeded 5 initial admin_insight records');
};

if (!MONGODB_URI) {
  console.error('MONGODB_URI is missing in server/.env');
} else {
  mongoose
    .connect(MONGODB_URI)
    .then(async () => {
      console.log('Database connected');
      await seedAdminInsights();
    })
    .catch((err) => console.error('Database connection error:', err.message));
}

// Allow frontend URL: edit CORS
const allowedOrigins = ['http://localhost:5173', 'http://localhost:5174'];
if (RENDER_FRONTEND) allowedOrigins.push(RENDER_FRONTEND);

const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  })
);
// Body size limit: edit limit
app.use(express.json({ limit: '200kb' }));

// _________
// HELPERS (Case-insensitive match, safe user object, and error handler)
// _________
// Builds a case-insensitive exact-match regex for username/email lookup
const exactText = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

// Strips password and returns safe user fields for the frontend
const publicUser = (user) => ({
  _id: user._id,
  userId: user.userId,
  username: user.username,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  picture: user.picture,
  country: user.country || '',
  showLocation: Boolean(user.showLocation),
  location: user.location || null,
  selectedWorkouts: Array.isArray(user.selectedWorkouts) ? user.selectedWorkouts : []
});

// Maps Mongoose validation, cast, and duplicate-key errors to HTTP status codes
const sendError = (res, err) => {
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path === '_id' ? 'id' : err.path}` });
  }
  if (err.code === 11000) {
    return res.status(400).json({ message: `${Object.keys(err.keyValue)[0]} already exists` });
  }
  res.status(500).json({ message: err.message });
};

// _________
// AUTH ROUTES (Login, Register, Change Password)
// _________

// [ROUTE: POST /api/auth/login] Verify user credentials
app.post('/api/auth/login', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({ message: 'Username or email and password are required' });
    }

    const user = await UserModel.findOne({
      $or: [{ username: exactText(username) }, { email: exactText(username) }]
    });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Block admin login: check role
    // Check password: bcrypt.compare
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    res.json({ user: publicUser(user), message: 'success' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/auth/register] Create a new Member account
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const password = req.body.password || '';

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const exists = await UserModel.findOne({
      $or: [{ username: exactText(username) }, { email: exactText(email) }]
    });
    if (exists) {
      return res.status(400).json({ message: 'Username or email is already registered' });
    }

    // Hash password: 10 salt rounds
    const hashedPassword = await bcrypt.hash(password, 10);
    // Default role: edit role here
    const user = await UserModel.create({
      username,
      name: username,
      email,
      phone,
      role: 'Member',
      password: hashedPassword
    });

    res.status(201).json({ user: publicUser(user), message: 'success' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/auth/verify-password] Verify old password before unlocking password renewal
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    const { userId, oldPassword } = req.body;

    if (!userId || !oldPassword) {
      return res.status(400).json({ valid: false, message: 'Old password is required' });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ valid: false, message: 'User not found' });

    // Check old password: bcrypt.compare
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.json({ valid: false, message: 'Old password is incorrect' });
    }

    res.json({ valid: true, message: 'Old password verified' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/auth/change-password] Update password with current password check
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;

    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// PROFILE ROUTE (Logged-in user updates own profile, optional password & location)
// _________

// [ROUTE: PUT /api/profile/:id] Save profile changes
app.put('/api/profile/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { username, name, phone, picture, country, showLocation, location, selectedWorkouts, password } = req.body;

    if (username && username.trim().toLowerCase() !== user.username.toLowerCase()) {
      const taken = await UserModel.findOne({
        _id: { $ne: user._id },
        username: exactText(username.trim())
      });
      if (taken) return res.status(400).json({ message: 'Username is already taken' });
      user.username = username.trim();
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (picture !== undefined) user.picture = picture;
    if (country !== undefined) user.country = country;
    if (showLocation !== undefined) user.showLocation = Boolean(showLocation);
    if (location !== undefined) {
      user.location = location && typeof location.lat === 'number' && typeof location.lng === 'number'
        ? { lat: location.lat, lng: location.lng }
        : undefined;
    }
    if (Array.isArray(selectedWorkouts)) {
      user.selectedWorkouts = selectedWorkouts;
    }

    if (password && password.trim().length > 0) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    res.json({ user: publicUser(user), message: 'Profile updated' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// USERS ROUTE (Admin Read-Only: view all users without passwords)
// _________

// [ROUTE: GET /api/users] List all registered users
app.get('/api/users', async (req, res) => {
  try {
    // Show all users: remove filter
    // Hide password: keep -password
    const users = await UserModel.find().select('-password -__v').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// WORKOUTS ROUTES (Full CRUD for workout routines)
// _________

// [ROUTE: GET /api/workouts] Fetch all workouts
app.get('/api/workouts', async (req, res) => {
  try {
    const workouts = await WorkoutModel.find().sort({ createdAt: -1 });
    res.json(workouts);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/workouts] Create a new workout
app.post('/api/workouts', async (req, res) => {
  try {
    const { title, category, difficulty, durationMins, exercises, needsEquipment } = req.body;

    if (!title || !category || !difficulty || !durationMins || !exercises) {
      return res.status(400).json({ message: 'Title, category, difficulty, duration, and exercises are required' });
    }

    const workout = await WorkoutModel.create({ title, category, difficulty, durationMins, exercises, needsEquipment });

    res.status(201).json({ workout, message: 'Workout added' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/workouts/:id] Update an existing workout
app.put('/api/workouts/:id', async (req, res) => {
  try {
    const { title, category, difficulty, durationMins, exercises, needsEquipment } = req.body;

    if (!title || !category || !difficulty || !durationMins || !exercises) {
      return res.status(400).json({ message: 'Title, category, difficulty, duration, and exercises are required' });
    }

    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      { title, category, difficulty, durationMins, exercises, needsEquipment },
      { returnDocument: 'after', runValidators: true }
    );
    if (!workout) return res.status(404).json({ message: 'Workout not found' });

    res.json({ workout, message: 'Workout updated' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: DELETE /api/workouts/:id] Delete a workout
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    const workout = await WorkoutModel.findByIdAndDelete(req.params.id);
    if (!workout) return res.status(404).json({ message: 'Workout not found' });

    res.json({ message: 'Workout deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// RECORDS ROUTES (Measurement logs with server-side BMI, calories & steps calculation)
// _________

// [ROUTE: GET /api/records] Fetch all records or filter by ?userId=
app.get('/api/records', async (req, res) => {
  try {
    // Invalid ID guard: returns 400
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }

    const match = req.query.userId
      ? { userId: new mongoose.Types.ObjectId(req.query.userId) }
      : {};

    const records = await RecordModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);

    res.json(records);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/records] Validate inputs, calculate BMI/calories/steps, and save
app.post('/api/records', async (req, res) => {
  try {
    const { userId, date, height, weight, age, gender, goal = 'maintain', activity = 'moderate', fatLossFocus = false } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }
    const user = await UserModel.findById(userId).select('-password -__v');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const h = Number(height);
    const w = Number(weight);
    const a = Number(age);
    if (!h || !w || !a || (gender !== 'male' && gender !== 'female')) {
      return res.status(400).json({ message: 'Valid height, weight, age, and gender are required' });
    }

    // Recalculate BMI: edit formula here
    const bmi = Number((w / ((h / 100) * (h / 100))).toFixed(1));
    // Recalculate calories: edit formula here
    const bmr = 10 * w + 6.25 * h - 5 * a + (gender === 'male' ? 5 : -161);
    const goalAdjustment = goal === 'lose' ? -400 : goal === 'gain' ? 350 : 0;
    const calories = Math.round(bmr * 1.4) + goalAdjustment;
    // Recalculate steps: edit targets here
    const baseSteps = activity === 'low' ? 7000 : activity === 'high' ? 13000 : 10000;
    const steps = baseSteps + (fatLossFocus ? 2000 : 0);

    const record = await RecordModel.create({
      userId,
      date: date || Date.now(),
      height: h,
      weight: w,
      age: a,
      gender,
      goal,
      activity,
      fatLossFocus: Boolean(fatLossFocus),
      bmi,
      calories,
      steps
    });

    res.status(201).json({ record: { ...record.toObject(), user }, message: 'Record saved' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/records/:id] Recalculate and update an existing record
app.put('/api/records/:id', async (req, res) => {
  try {
    const { date, height, weight, age, gender, goal = 'maintain', activity = 'moderate', fatLossFocus = false } = req.body;

    const h = Number(height);
    const w = Number(weight);
    const a = Number(age);
    if (!h || !w || !a || (gender !== 'male' && gender !== 'female')) {
      return res.status(400).json({ message: 'Valid height, weight, age, and gender are required' });
    }

    // Recalculate BMI: edit formula here
    const bmi = Number((w / ((h / 100) * (h / 100))).toFixed(1));
    // Recalculate calories: edit formula here
    const bmr = 10 * w + 6.25 * h - 5 * a + (gender === 'male' ? 5 : -161);
    const goalAdjustment = goal === 'lose' ? -400 : goal === 'gain' ? 350 : 0;
    const calories = Math.round(bmr * 1.4) + goalAdjustment;
    // Recalculate steps: edit targets here
    const baseSteps = activity === 'low' ? 7000 : activity === 'high' ? 13000 : 10000;
    const steps = baseSteps + (fatLossFocus ? 2000 : 0);

    const record = await RecordModel.findByIdAndUpdate(
      req.params.id,
      { date, height: h, weight: w, age: a, gender, goal, activity, fatLossFocus: Boolean(fatLossFocus), bmi, calories, steps },
      { returnDocument: 'after', runValidators: true }
    );
    if (!record) return res.status(404).json({ message: 'Record not found' });

    res.json({ record, message: 'Record updated' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: DELETE /api/records/:id] Delete a measurement record
app.delete('/api/records/:id', async (req, res) => {
  try {
    const record = await RecordModel.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    res.json({ message: 'Record deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// SHOP ROUTES (Read & set shop delivery origin coordinates)
// _________

// [ROUTE: GET /api/shop] Get current shop location
app.get('/api/shop', async (req, res) => {
  try {
    const shop = await ShopModel.findOne();
    if (!shop) return res.status(404).json({ message: 'Shop location has not been set yet' });
    res.json(shop);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/shop] Save shop coordinates
app.put('/api/shop', async (req, res) => {
  try {
    const { lat, lng, accuracy } = req.body;

    if (typeof lat !== 'number' || typeof lng !== 'number' || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).json({ message: 'Valid numeric latitude and longitude are required' });
    }

    const shop = (await ShopModel.findOne()) || new ShopModel();
    shop.set({ location: { lat, lng }, accuracy: accuracy ?? 0 });
    await shop.save();

    res.json({ shop, message: 'Shop location saved' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// TSHIRTS ROUTES (Full CRUD for store inventory)
// _________

// [ROUTE: GET /api/tshirts] Fetch all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    const tshirts = await TshirtModel.find().sort({ createdAt: -1 });
    res.json(tshirts);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/tshirts] Add a new t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;

    if (!title || price === undefined || stock === undefined || !image) {
      return res.status(400).json({ message: 'Title, price, stock, and image URL are required' });
    }

    const tshirt = await TshirtModel.create({ title, price, stock, color, image, desc, isAvailable, releaseDate });

    res.status(201).json({ tshirt, message: 'T-shirt added' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/tshirts/:id] Update an existing t-shirt
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    const { title, price, stock, color, image, desc, isAvailable, releaseDate } = req.body;

    if (!title || price === undefined || stock === undefined || !image) {
      return res.status(400).json({ message: 'Title, price, stock, and image URL are required' });
    }

    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      { title, price, stock, color, image, desc, isAvailable, releaseDate },
      { returnDocument: 'after', runValidators: true }
    );
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });

    res.json({ tshirt, message: 'T-shirt updated' });
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: DELETE /api/tshirts/:id] Delete a t-shirt
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    const tshirt = await TshirtModel.findByIdAndDelete(req.params.id);
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });

    res.json({ message: 'T-shirt deleted' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// BILLS ROUTES (Read-Only for Admin; Create on member checkout with server totals)
// _________

// [ROUTE: GET /api/bills] Fetch all bills or filter by ?userId=
app.get('/api/bills', async (req, res) => {
  try {
    // Invalid ID guard: returns 400
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }

    const match = req.query.userId
      ? { userId: new mongoose.Types.ObjectId(req.query.userId) }
      : {};

    const bills = await BillModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);

    res.json(bills);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/bills] Checkout: verify stock, calculate total (no tax, no delivery), create bill
app.post('/api/bills', async (req, res) => {
  try {
    const { userId, items } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const billItems = [];
    for (const { tshirtId, qty } of items) {
      const shirt = await TshirtModel.findById(tshirtId);
      if (!shirt || !shirt.isAvailable) {
        return res.status(400).json({ message: 'One of the t-shirts is no longer available' });
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
        return res.status(400).json({ message: `Quantity of ${shirt.title} must be between 1 and 10` });
      }
      if (shirt.stock < qty) {
        return res.status(400).json({ message: `Only ${shirt.stock} left of ${shirt.title}` });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty });
    }

    // Recalculate bill total: edit here
    const total = Number(billItems.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));

    // Reduce stock: decrements by qty
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
    }

    const bill = await BillModel.create({
      userId: user._id,
      customerName: user.name || user.username,
      email: user.email,
      items: billItems,
      subtotal: total,
      tax: 0,
      deliveryFee: 0,
      total,
      deliveryMethod: 'pickup',
      distanceKm: 0,
      isPaid: true
    });

    res.status(201).json({ bill, message: 'Order completed' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// ADMIN INSIGHTS
// _________

// [ROUTE: GET /api/admin/insights] Fetch all saved weekly summaries
// Sort order: newest first
app.get('/api/admin/insights', async (req, res) => {
  try {
    const insights = await AdminInsightModel.find().sort({ generatedAt: -1 });
    res.json(insights);
  } catch (err) {
    sendError(res, err);
  }
});

// [ROUTE: POST /api/admin/insights] Generate live snapshot from bills and users
// Live stats: bills, users, countries
app.post('/api/admin/insights', async (req, res) => {
  try {
    const { generatedBy = 'Admin', periodLabel } = req.body || {};

    // Count totals: bills and users
    const totalBills = await BillModel.countDocuments();
    const totalUsers = await UserModel.countDocuments();

    // Group countries: empty becomes Unknown
    const countryGroups = await UserModel.aggregate([
      {
        $project: {
          countryName: {
            $cond: [
              { $gt: [{ $strLenCP: { $trim: { input: { $ifNull: ['$country', ''] } } } }, 0] },
              { $trim: { input: '$country' } },
              'Unknown'
            ]
          }
        }
      },
      { $group: { _id: '$countryName', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }
    ]);

    const countries = countryGroups.map((g) => ({ country: g._id, count: g.count }));
    const label = (periodLabel || '').trim() || `Weekly Summary (${new Date().toLocaleDateString()})`;

    const insight = await AdminInsightModel.create({
      totalBills,
      totalUsers,
      countries,
      periodLabel: label,
      generatedBy,
      generatedAt: new Date()
    });

    res.status(201).json({ insight, message: 'Weekly insight created' });
  } catch (err) {
    sendError(res, err);
  }
});

// _________
// START SERVER
// _________
app.listen(PORT, () => {
  console.log(`FitPulse server running on port ${PORT}`);
  if (RENDER_BACKEND) console.log(`Render backend URL: ${RENDER_BACKEND}`);
});
