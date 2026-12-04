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
import ShopModel from './models/Shop.js';
import { seedDatabase } from './seedData.js';
import { calcRecordResults, calcBillTotals, calcDistanceKm, calcDeliveryFee, MAX_DELIVERY_KM } from './calculations.js';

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
// Requests are JSON. The limit is raised from 100 KB so a profile picture fits.
app.use(express.json({ limit: '200kb' }));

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
  role: user.role,
  picture: user.picture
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

// The fields people may change on their own profile (no role, so nobody can promote themselves)
const PROFILE_FIELDS = ['username', 'name', 'email', 'phone', 'picture'];

// True when a new value was sent and it differs from the saved one
// (trimmed and ignoring capital letters, because login ignores them too)
const isChanged = (newValue, oldValue) =>
  newValue !== undefined && String(newValue).trim().toLowerCase() !== String(oldValue).toLowerCase();

// How many admins exist (there must always be at least one)
const countAdmins = () => UserModel.countDocuments({ role: 'Admin' });

// The two ways to get an order
const DELIVERY_METHODS = ['pickup', 'delivery'];

// True when location is { lat, lng } with real numbers on the map
const isValidLocation = (location) =>
  typeof location?.lat === 'number' && typeof location?.lng === 'number' &&
  Math.abs(location.lat) <= 90 && Math.abs(location.lng) <= 180;

// Delivery from the shop to a member's location.
// Returns { distanceKm, deliveryFee, shop } or { error } with a message for the member.
const deliveryQuote = async (location) => {
  const shop = await ShopModel.findOne();
  if (!shop) return { error: 'Delivery is not available yet: the shop location has not been set' };
  if (!isValidLocation(location)) return { error: 'Your location is missing or invalid' };

  const distanceKm = calcDistanceKm(shop.location, location);
  if (distanceKm > MAX_DELIVERY_KM) {
    return { error: `We only deliver within ${MAX_DELIVERY_KM} km of the shop (you are ${distanceKm} km away)` };
  }
  return { distanceKm, deliveryFee: calcDeliveryFee(distanceKm), shop: shop.location };
};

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

// ---------------- Profile (each person edits their own details) ----------------

// UPDATE my profile: username, name, email, phone and picture.
// Business rule: a new username or email needs the current password.
// (The password itself is changed with /api/auth/change-password.)
app.put('/api/profile/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const changes = pickFields(req.body, PROFILE_FIELDS);
    const loginChanged = isChanged(changes.username, user.username) || isChanged(changes.email, user.email);

    if (loginChanged) {
      const currentPassword = String(req.body.currentPassword || '');
      if (!currentPassword) {
        return res.status(400).json({ message: 'Enter your current password to change your username or email' });
      }

      const passwordIsCorrect = await bcrypt.compare(currentPassword, user.password);
      if (!passwordIsCorrect) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }

      // The new username and email must not belong to someone else (ignoring capital letters)
      const username = String(changes.username ?? user.username).trim();
      const email = String(changes.email ?? user.email).trim();
      const taken = await UserModel.findOne({
        _id: { $ne: user._id },
        $or: [{ username: exactText(username) }, { email: exactText(email) }]
      });
      if (taken) {
        return res.status(400).json({ message: 'Username or email is already taken' });
      }
    }

    // save() checks the model's rules (username length, email format, picture size)
    user.set(changes);
    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- Shop location (where deliveries start) ----------------

// READ the shop location
app.get('/api/shop', async (req, res) => {
  try {
    const shop = await ShopModel.findOne();
    if (!shop) return res.status(404).json({ message: 'The shop location has not been set yet' });
    res.json(shop);
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE or UPDATE (admin): the shop moves to the admin's device location { lat, lng, accuracy }.
// There is only one shop: the first save creates it, later saves change it.
app.put('/api/shop', async (req, res) => {
  try {
    const { lat, lng, accuracy } = req.body;
    const shop = (await ShopModel.findOne()) || new ShopModel();
    shop.set({ location: { lat, lng }, accuracy: accuracy ?? 0 });
    await shop.save(); // runs the Location rules
    res.json(shop);
  } catch (err) {
    sendError(res, err);
  }
});

// Delivery quote: distance and fee from the shop to { lat, lng }.
// The cart asks again each time the member's live location changes.
app.post('/api/delivery-quote', async (req, res) => {
  try {
    const quote = await deliveryQuote(req.body);
    if (quote.error) return res.status(400).json({ message: quote.error });
    res.json(quote);
  } catch (err) {
    sendError(res, err);
  }
});

// ---------------- Bills (checkout creates them; admin reads all, member reads own) ----------------

// READ all, or only one member's bills with ?userId=...
app.get('/api/bills', async (req, res) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    res.json(await BillModel.find(filter).sort({ date: -1 }));
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE (checkout). The browser only sends
//   { userId, items: [{ tshirtId, qty }], deliveryMethod, location }
// Names, prices, distance, fees, totals and stock all come from the server.
app.post('/api/bills', async (req, res) => {
  try {
    const { userId, items, deliveryMethod = 'pickup', location } = req.body;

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

    // Step 3: pickup is free; delivery needs the member's location close enough to the shop
    if (!DELIVERY_METHODS.includes(deliveryMethod)) {
      return res.status(400).json({ message: 'Delivery method must be pickup or delivery' });
    }
    let delivery = { deliveryMethod, distanceKm: 0, deliveryFee: 0 };
    if (deliveryMethod === 'delivery') {
      const quote = await deliveryQuote(location);
      if (quote.error) return res.status(400).json({ message: quote.error });
      delivery = {
        deliveryMethod,
        location: { lat: location.lat, lng: location.lng },
        distanceKm: quote.distanceKm,
        deliveryFee: quote.deliveryFee
      };
    }

    // Step 4: totals from the real prices and the delivery fee
    const totals = calcBillTotals(billItems, delivery.deliveryFee);

    // Step 5: take the shirts out of stock (only while enough is left), then save the bill
    for (const item of billItems) {
      await TshirtModel.updateOne({ _id: item.tshirtId, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
    }

    const bill = await BillModel.create({
      userId: user._id,
      customerName: user.name || user.username,
      email: user.email,
      items: billItems,
      ...totals,
      ...delivery,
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
