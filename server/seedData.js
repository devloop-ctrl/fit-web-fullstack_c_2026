// ============================================================
// seedData: starter data inserted ONCE when a collection is empty.
// Users are inserted first, so records and bills can point to their real _id.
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

// ------------------------------------------------------------
// 2. Starter data
// ------------------------------------------------------------
const INITIAL_USERS = [
  { username: 'alexsmith', name: 'Alex Smith', email: 'alex@fitpulse.io', phone: '+1 415 555 2671', role: 'Member', password: 'password123' },
  { username: 'sarajones', name: 'Sara Jones', email: 'sara@fitpulse.io', phone: '+1 415 555 8923', role: 'Trainer', password: 'password123' },
  { username: 'admin', name: 'System Admin', email: 'admin@fitpulse.io', phone: '+1 415 555 0000', role: 'Admin', password: 'admin123' }
];

const INITIAL_WORKOUTS = [
  { title: 'Chest & Arms Split', category: 'Upper Body', difficulty: 'Medium', duration: '45 mins', exercises: 'Bench Press 3x10, Incline Dumbbell Press 3x12, Push-ups 3x15, Bicep Curls 3x12.' },
  { title: 'Back & Shoulders', category: 'Upper Body', difficulty: 'Hard', duration: '50 mins', exercises: 'Pull-ups 4x8, Barbell Rows 4x10, Overhead Dumbbell Press 3x12, Lateral Raises 3x15.' },
  { title: 'Leg Day & Quads', category: 'Lower Body', difficulty: 'Hard', duration: '45 mins', exercises: 'Barbell Squats 4x8, Romanian Deadlifts 3x10, Lunges 3x12 per leg, Calf Raises 4x15.' },
  { title: 'Glutes & Hamstrings', category: 'Lower Body', difficulty: 'Medium', duration: '40 mins', exercises: 'Hip Thrusts 4x12, Leg Curls 3x15, Bulgarian Split Squats 3x10/leg.' },
  { title: 'HIIT Cardio Sprint', category: 'Cardio', difficulty: 'Hard', duration: '25 mins', exercises: 'Sprint intervals (30s sprint, 30s walk x 10), Mountain Climbers 4x45s.' },
  { title: 'Steady State Cardio', category: 'Cardio', difficulty: 'Easy', duration: '35 mins', exercises: 'Incline Treadmill Walk at 12% incline, 5 km/h for 30 minutes.' }
];

const INITIAL_TSHIRTS = [
  { title: 'Black Performance Training Shirt', price: 24.00, stock: 30, color: 'Black', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80', desc: 'Breathable lightweight poly-blend workout t-shirt.' },
  { title: 'White Classic Cotton Gym Tee', price: 22.00, stock: 25, color: 'White', image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=500&auto=format&fit=crop&q=80', desc: 'Comfortable 100% pre-shrunk cotton athletic t-shirt.' },
  { title: 'Heather Grey Athletic T-Shirt', price: 25.00, stock: 18, color: 'Grey', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500&auto=format&fit=crop&q=80', desc: 'Stretch athletic cut shirt with sweat-wicking fabric.' },
  { title: 'Navy Blue Quick-Dry Training Tee', price: 26.00, stock: 20, color: 'Navy', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=500&auto=format&fit=crop&q=80', desc: 'Quick-drying active tee for high intensity training.' }
];

// Records and bills name their owner by username here.
// linkToUser() below swaps the username for that user's real _id.
const INITIAL_RECORDS = [
  { username: 'alexsmith', height: 175, weight: 70, bmi: 22.9, calories: 2320, steps: 10000, date: '2026-03-30' },
  { username: 'sarajones', height: 165, weight: 58, bmi: 21.3, calories: 1950, steps: 8500, date: '2026-03-31' }
];

const INITIAL_BILLS = [
  { username: 'alexsmith', customerName: 'Alex Smith', email: 'alex@fitpulse.io', items: 'Black Performance Training Shirt (x1)', total: 25.20, date: '2026-04-10', status: 'Paid' },
  { username: 'sarajones', customerName: 'Sara Jones', email: 'sara@fitpulse.io', items: 'Heather Grey Athletic T-Shirt (x2)', total: 52.50, date: '2026-04-12', status: 'Pending' }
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

// Replace each item's "username" with "userId" (the owner's real _id)
const linkToUser = (items, users) =>
  items.map(({ username, ...item }) => ({
    ...item,
    userId: users.find((user) => user.username === username)?._id
  }));

// Hash every starter password before saving it
const hashPasswords = () =>
  Promise.all(INITIAL_USERS.map(async (user) => ({ ...user, password: await bcrypt.hash(user.password, 10) })));

// ------------------------------------------------------------
// 4. Seed function (runs after the database connects)
// ------------------------------------------------------------
export async function seedDatabase() {
  try {
    await seedIfEmpty(UserModel, hashPasswords, 'users');
    await seedIfEmpty(WorkoutModel, () => INITIAL_WORKOUTS, 'workouts');
    await seedIfEmpty(TshirtModel, () => INITIAL_TSHIRTS, 't-shirts');

    // Records and bills need the users that are now in the database
    const users = await UserModel.find();
    await seedIfEmpty(RecordModel, () => linkToUser(INITIAL_RECORDS, users), 'records');
    await seedIfEmpty(BillModel, () => linkToUser(INITIAL_BILLS, users), 'bills');
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
}
