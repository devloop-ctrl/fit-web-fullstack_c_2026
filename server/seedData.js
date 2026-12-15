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
// Each starter user has a fixed user ID (new users get the next one: U-106, U-107, ...)
const INITIAL_USERS = [
  { userId: 'U-101', username: 'alexsmith', name: 'Alex Smith', email: 'alex@fitpulse.io', phone: '+1 415 555 2671', role: 'Member', password: 'password123' },
  { userId: 'U-102', username: 'sarajones', name: 'Sara Jones', email: 'sara@fitpulse.io', phone: '+1 415 555 8923', role: 'Trainer', password: 'password123' },
  { userId: 'U-103', username: 'omarali', name: 'Omar Ali', email: 'omar@fitpulse.io', phone: '+968 9100 1234', role: 'Member', password: 'password123' },
  { userId: 'U-104', username: 'lailasaid', name: 'Laila Said', email: 'laila@fitpulse.io', phone: '+968 9200 5678', role: 'Member', password: 'password123' },
  { userId: 'U-105', username: 'admin', name: 'System Admin', email: 'admin@fitpulse.io', phone: '+1 415 555 0000', role: 'Admin', password: 'admin123' }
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
  { title: 'Black Performance Training Shirt', price: 24, stock: 30, color: 'Black', image: 'https://images.unsplash.com/photo-1618517351616-38fb9c5210c6?w=500&auto=format&fit=crop&q=80', desc: 'Breathable lightweight poly-blend workout t-shirt.', isAvailable: true, releaseDate: daysAgo(120) },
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

// Users saved before user IDs existed get one now, oldest first.
// save() runs the hook in models/Users.js, which gives each one the next free ID.
const giveMissingUserIds = async () => {
  const users = await UserModel.find({ userId: { $exists: false } }).sort({ createdAt: 1, _id: 1 });
  for (const user of users) {
    await user.save();
  }
  if (users.length > 0) console.log(`Gave a user ID to ${users.length} existing users`);
};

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
    await giveMissingUserIds();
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
