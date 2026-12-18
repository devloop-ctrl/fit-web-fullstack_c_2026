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
import AdminInsightModel from './models/AdminInsight.js';

// Server port: reads PORT env
const PORT = process.env.PORT || 3002;
// DB connection: reads MONGODB_URI
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const RENDER_BACKEND = process.env.render_backend || process.env.RENDER_BACKEND || '';
const RENDER_FRONTEND = process.env.render_frontend || process.env.RENDER_FRONTEND || '';

if (process.env.DNS_SERVERS) {
  dns.setServers(
    process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean)
  );
}

if (!MONGODB_URI) {
  console.error('MONGODB_URI is missing in server/.env');
} else {
  mongoose
    .connect(MONGODB_URI)
    .then(() => console.log('Database connected'))
    .catch((err) => console.error('Database connection error:', err.message));
}

// Allow frontend URL: edit CORS
const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');
const envOrigins = [process.env.CLIENT_URL, process.env.FRONTEND_URL, RENDER_FRONTEND]
  .filter(Boolean)
  .flatMap((val) => val.split(','))
  .map(normalizeOrigin)
  .filter(Boolean);
const allowedOrigins = Array.from(new Set(['http://localhost:5173', 'http://localhost:5174', ...envOrigins]));

const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = normalizeOrigin(origin);
      if (allowedOrigins.includes(cleanOrigin) || /^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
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
  name: user.name || user.fullName || '',
  email: user.email,
  phone: user.phone,
  role: user.role,
  picture: user.picture,
  country: user.country || '',
  showLocation: Boolean(user.showLocation),
  location: user.location || null,
  selectedWorkouts: Array.isArray(user.selectedWorkouts) ? user.selectedWorkouts : []
});

// Sends simple error JSON responses
const sendError = (res, err) => {
  if (err.code === 11000) {
    const dupFields = Object.keys(err.keyPattern || {});
    if (dupFields.includes('email') || dupFields.includes('username')) {
      return res.status(400).json({ message: 'This account or email is already registered.' });
    }
    return res.status(400).json({ message: `Duplicate value error (${dupFields.join(', ') || 'key'}).` });
  }
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || err.message;
    return res.status(400).json({ message: firstMsg });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path || 'ID'} format.` });
  }
  res.status(500).json({ message: err.message });
};

// _________
// AUTH ROUTES (Login, Register, Verify Password, Change Password)
// _________

// [ROUTE: POST /api/auth/login] Verify user credentials by email only

app.post('/api/auth/login', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findOne({ email: (req.body.email || '').trim() });

    // 2. check the password
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    // 3. hide password and send the data
    user.password = undefined;
    res.json({ user, message: 'success' });
  } catch (err) {
    // 4. handle errors
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/auth/register] Create a new Member account with unique id

app.post('/api/auth/register', async (req, res) => {
  try {
    // 1. get and trim input
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim();
    const phone = (req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!password.trim() || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    // 2. check if username or email already exists
    if (await UserModel.findOne({ $or: [{ username }, { email }] })) {
      return res.status(400).json({ message: 'This account or email is already registered.' });
    }

    // 3. create user with hashed password and unique id
    const id = 'U-' + Date.now();
    const user = await UserModel.create({
      id,
      userId: id,
      username,
      name: username,
      fullName: username,
      email,
      phone,
      role: 'Member',
      password: await bcrypt.hash(password, 10)
    });

    // 4. hide password and send the data
    user.password = undefined;
    res.json({ user, message: 'Registration successful. Please log in.' });
  } catch (err) {
    // 5. handle errors
    sendError(res, err);
  }
});

// [ROUTE: POST /api/auth/verify-password] Verify old password before unlocking password renewal
app.post('/api/auth/verify-password', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.json({ valid: false, message: 'User not found' });

    // 2. check the old password
    if (!(await bcrypt.compare(req.body.oldPassword || '', user.password))) {
      return res.json({ valid: false, message: 'Old password is incorrect' });
    }

    // 3. send the result
    res.json({ valid: true, message: 'Old password verified' });
  } catch (err) {
    // 4. handle errors
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/auth/change-password] Update password with current password check


app.post('/api/auth/change-password', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 2. check the current password
    if (!(await bcrypt.compare(req.body.currentPassword || '', user.password))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // 3. hash and save the new password
    user.password = await bcrypt.hash(req.body.newPassword, 10);
    await user.save();

    // 4. send the result
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    // 5. handle errors
    res.status(500).json({ message: err.message });
  }
});

// _________
// PROFILE ROUTE (Logged-in user updates own profile, location, and selected workouts)
// _________

// [ROUTE: PUT /api/profile/:id] Save profile changes


app.put('/api/profile/:id', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 2. check if new username is taken
    const username = req.body.username?.trim();
    if (username && username.toLowerCase() !== user.username.toLowerCase()) {
      if (await UserModel.findOne({ _id: { $ne: user._id }, username })) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = username;
    }

    // 3. update profile fields
    if (req.body.name !== undefined) {
      user.name = req.body.name;
      user.fullName = req.body.name;
    }
    if (req.body.phone !== undefined) user.phone = req.body.phone;
    if (req.body.picture !== undefined) user.picture = req.body.picture;
    if (req.body.country !== undefined) user.country = req.body.country;
    if (req.body.showLocation !== undefined) user.showLocation = Boolean(req.body.showLocation);
    if (req.body.location !== undefined) {
      const { lat, lng } = req.body.location || {};
      user.location = typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : undefined;
    }
    if (Array.isArray(req.body.selectedWorkouts)) user.selectedWorkouts = req.body.selectedWorkouts;

    // 4. hash new password if provided
    if (req.body.password?.trim()) {
      user.password = await bcrypt.hash(req.body.password, 10);
    }

    // 5. save, hide password, and send the data
    await user.save();
    user.password = undefined;
    res.json({ user, message: 'Profile updated' });
  } catch (err) {
    // 6. handle errors
    sendError(res, err);
  }
});


// _________
// USERS ROUTE (Admin Read-Only: view all users without passwords)
// _________

// [ROUTE: GET /api/users] List all registered users

app.get('/api/users', async (req, res) => {
  try {
    // 1. get all users without password and sort by newest
    const users = await UserModel.find().select('-password -__v').sort({ createdAt: -1 });

    // 2. send the data
    res.json(users);
  } catch (err) {
    // 3. handle errors
    res.status(500).json({ message: err.message });
  }
});

// _________
// WORKOUTS ROUTES (Full CRUD for workout routines)
// _________

// [ROUTE: GET /api/workouts] Fetch all workouts

app.get('/api/workouts', async (req, res) => {
  try {
    // 1. get all workouts sorted by newest
    const workouts = await WorkoutModel.find().sort({ createdAt: -1 });

    // 2. send the data
    res.json(workouts);
  } catch (err) {
    // 3. handle errors
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/workouts', async (req, res) => {
  try {
    // 1. create the workout
    const workout = await WorkoutModel.create({
      title: req.body.title,
      category: req.body.category,
      difficulty: req.body.difficulty,
      durationMins: req.body.durationMins,
      exercises: req.body.exercises,
      needsEquipment: req.body.needsEquipment
    });

    // 2. send the data
    res.json({ workout, message: 'Workout added' });
  } catch (err) {
    // 3. handle errors
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/workouts/:id] Update an existing workout



app.put('/api/workouts/:id', async (req, res) => {
  try {
    // 1. find and update the workout
    const workout = await WorkoutModel.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title,
        category: req.body.category,
        difficulty: req.body.difficulty,
        durationMins: req.body.durationMins,
        exercises: req.body.exercises,
        needsEquipment: req.body.needsEquipment
      },
      { new: true, runValidators: true }
    );
    if (!workout) return res.status(404).json({ message: 'Workout not found' });

    // 2. send the data
    res.json({ workout, message: 'Workout updated' });
  } catch (err) {
    // 3. handle errors
    sendError(res, err);
  }
});



// [ROUTE: DELETE /api/workouts/:id] Delete a workout

app.delete('/api/workouts/:id', async (req, res) => {
  try {
    // 1. find and delete the workout
    const workout = await WorkoutModel.findByIdAndDelete(req.params.id);
    if (!workout) return res.status(404).json({ message: 'Workout not found' });

    // 2. send the result
    res.json({ message: 'Workout deleted' });
  } catch (err) {
    // 3. handle errors
    sendError(res, err);
  }
});

// _________
// RECORDS ROUTES (Measurement logs with server-side BMI, calories & steps calculation)
// _________

// [ROUTE: GET /api/records] Fetch all records or filter by ?userId=
app.get('/api/records', async (req, res) => {
  try {
    // 1. check if userId is valid
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }

    // 2. build filter and get records with user data
    const match = req.query.userId ? { userId: new mongoose.Types.ObjectId(req.query.userId) } : {};
    const records = await RecordModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);

    // 3. send the data
    res.json(records);
  } catch (err) {
    // 4. handle errors
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/records] Calculate BMI/calories/steps and save record


app.post('/api/records', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findById(req.body.userId).select('-password -__v');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 2. validate and calculate bmi, calories, and steps
    const h = Number(req.body.height);
    const w = Number(req.body.weight);
    const a = Number(req.body.age);
    if (!Number.isFinite(h) || h <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(a) || a <= 0) {
      return res.status(400).json({ message: 'Height, weight, and age must be positive numbers.' });
    }
    const goal = req.body.goal || 'maintain';
    const activity = req.body.activity || 'moderate';
    const fatLossFocus = Boolean(req.body.fatLossFocus);

    const bmi = Number((w / ((h / 100) * (h / 100))).toFixed(1));
    const bmr = 10 * w + 6.25 * h - 5 * a + (req.body.gender === 'male' ? 5 : -161);
    const calories = Math.round(bmr * 1.4) + (goal === 'lose' ? -400 : goal === 'gain' ? 350 : 0);
    const steps = (activity === 'low' ? 7000 : activity === 'high' ? 13000 : 10000) + (fatLossFocus ? 2000 : 0);

    // 3. save the record
    const record = await RecordModel.create({
      userId: req.body.userId,
      date: req.body.date || Date.now(),
      height: h,
      weight: w,
      age: a,
      gender: req.body.gender,
      goal,
      activity,
      fatLossFocus,
      bmi,
      calories,
      steps
    });

    // 4. send the data
    res.json({ record: { ...record.toObject(), user }, message: 'Record saved' });
  } catch (err) {
    // 5. handle errors
    sendError(res, err);
  }
});


// [ROUTE: PUT /api/records/:id] Recalculate and update an existing record

app.put('/api/records/:id', async (req, res) => {
  try {
    // 1. validate and calculate bmi, calories, and steps
    const h = Number(req.body.height);
    const w = Number(req.body.weight);
    const a = Number(req.body.age);
    if (!Number.isFinite(h) || h <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(a) || a <= 0) {
      return res.status(400).json({ message: 'Height, weight, and age must be positive numbers.' });
    }
    const goal = req.body.goal || 'maintain';
    const activity = req.body.activity || 'moderate';
    const fatLossFocus = Boolean(req.body.fatLossFocus);

    const bmi = Number((w / ((h / 100) * (h / 100))).toFixed(1));
    const bmr = 10 * w + 6.25 * h - 5 * a + (req.body.gender === 'male' ? 5 : -161);
    const calories = Math.round(bmr * 1.4) + (goal === 'lose' ? -400 : goal === 'gain' ? 350 : 0);
    const steps = (activity === 'low' ? 7000 : activity === 'high' ? 13000 : 10000) + (fatLossFocus ? 2000 : 0);

    // 2. find and update the record
    const record = await RecordModel.findByIdAndUpdate(
      req.params.id,
      {
        date: req.body.date,
        height: h,
        weight: w,
        age: a,
        gender: req.body.gender,
        goal,
        activity,
        fatLossFocus,
        bmi,
        calories,
        steps
      },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ message: 'Record not found' });

    // 3. send the data
    res.json({ record, message: 'Record updated' });
  } catch (err) {
    // 4. handle errors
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
// TSHIRTS ROUTES
// _________

// [ROUTE: GET /api/tshirts] Fetch all t-shirts
app.get('/api/tshirts', async (req, res) => {
  try {
    // 1. get all t-shirts
    const tshirts = await TshirtModel.find().sort({ createdAt: -1 });

    // 2. send the data
    res.json(tshirts);
  } catch (err) {
    // 3. handle error
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/tshirts] Add a new t-shirt
app.post('/api/tshirts', async (req, res) => {
  try {
    // 1. save the t-shirt
    const tshirt = await TshirtModel.create({
      title: req.body.title,
      price: req.body.price,
      stock: req.body.stock,
      color: req.body.color,
      image: req.body.image,
      desc: req.body.desc,
      isAvailable: req.body.isAvailable,
      releaseDate: req.body.releaseDate
    });

    // 2. send the data
    res.json({ tshirt, message: 'T-shirt added' });
  } catch (err) {
    // 3. handle error
    sendError(res, err);
  }
});

// [ROUTE: PUT /api/tshirts/:id] Update an existing t-shirt
app.put('/api/tshirts/:id', async (req, res) => {
  try {
    // 1. update the t-shirt
    const tshirt = await TshirtModel.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title,
        price: req.body.price,
        stock: req.body.stock,
        color: req.body.color,
        image: req.body.image,
        desc: req.body.desc,
        isAvailable: req.body.isAvailable,
        releaseDate: req.body.releaseDate
      },
      { new: true, runValidators: true }
    );
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });

    // 2. send the data
    res.json({ tshirt, message: 'T-shirt updated' });
  } catch (err) {
    // 3. handle error
    sendError(res, err);
  }
});

// [ROUTE: DELETE /api/tshirts/:id] Delete a t-shirt
app.delete('/api/tshirts/:id', async (req, res) => {
  try {
    // 1. delete the t-shirt
    const tshirt = await TshirtModel.findByIdAndDelete(req.params.id);
    if (!tshirt) return res.status(404).json({ message: 'T-shirt not found' });

    // 2. send the data
    res.json({ message: 'T-shirt deleted' });
  } catch (err) {
    // 3. handle error
    sendError(res, err);
  }
});

// _________
// BILLS ROUTES
// _________

// [ROUTE: GET /api/bills] Fetch all bills or filter by ?userId=
app.get('/api/bills', async (req, res) => {
  try {
    // 1. check the userId
    if (req.query.userId && !mongoose.Types.ObjectId.isValid(req.query.userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }

    // 2. get bills with user data
    const match = req.query.userId ? { userId: new mongoose.Types.ObjectId(req.query.userId) } : {};
    const bills = await BillModel.aggregate([
      { $match: match },
      { $sort: { date: -1 } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { 'user.password': 0, 'user.__v': 0, __v: 0 } }
    ]);

    // 3. send the data
    res.json(bills);
  } catch (err) {
    // 4. handle error
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/bills] Create a new bill
app.post('/api/bills', async (req, res) => {
  try {
    // 1. find the user
    const user = await UserModel.findById(req.body.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // 2. validate quantities, check stock, and build items
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ message: 'Order must include at least one item.' });
    }
    const billItems = [];
    for (const { tshirtId, qty } of items) {
      const parsedQty = Number(qty);
      if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
        return res.status(400).json({ message: 'Item quantity must be a positive whole number.' });
      }
      const shirt = await TshirtModel.findById(tshirtId);
      if (!shirt || !shirt.isAvailable) {
        return res.status(400).json({ message: 'One of the t-shirts is no longer available' });
      }
      if (shirt.stock < parsedQty) {
        return res.status(400).json({ message: `Only ${shirt.stock} left of ${shirt.title}` });
      }
      billItems.push({ tshirtId: shirt._id, title: shirt.title, price: shirt.price, qty: parsedQty });
    }

    // 3. calculate total and reduce stock
    const total = Number(billItems.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
    }

    // 4. save and send the data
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
    res.json({ bill, message: 'Order completed' });
  } catch (err) {
    // 5. handle error
    sendError(res, err);
  }
});

// _________
// ADMIN INSIGHTS
// _________

// [ROUTE: GET /api/admin/insights] Fetch all saved insights
app.get('/api/admin/insights', async (req, res) => {
  try {
    // 1. get all insights
    const insights = await AdminInsightModel.find().sort({ generatedAt: -1 });

    // 2. send the data
    res.json(insights);
  } catch (err) {
    // 3. handle error
    res.status(500).json({ message: err.message });
  }
});

// [ROUTE: POST /api/admin/insights] Generate live snapshot
app.post('/api/admin/insights', async (req, res) => {
  try {
    // 1. count bills and users
    const totalBills = await BillModel.countDocuments();
    const totalUsers = await UserModel.countDocuments();

    // 2. group users by country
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

    // 3. save and send the data
    const insight = await AdminInsightModel.create({
      totalBills,
      totalUsers,
      countries: countryGroups.map((g) => ({ country: g._id, count: g.count })),
      periodLabel: (req.body?.periodLabel || '').trim() || `Insight Summary (${new Date().toLocaleDateString()})`,
      generatedBy: req.body?.generatedBy || 'Admin',
      generatedAt: new Date()
    });
    res.json({ insight, message: 'Insight created' });
  } catch (err) {
    // 4. handle error
    sendError(res, err);
  }
});

// _________
// START SERVER
// _________
app.listen(PORT, () => {
  // 1. start server
  console.log(`FitPulse server running on port ${PORT}`);
  if (RENDER_BACKEND) console.log(`Render backend URL: ${RENDER_BACKEND}`);
});