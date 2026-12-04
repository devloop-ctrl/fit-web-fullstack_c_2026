// ============================================================
// resetDb.js: empty the FitPulse collections and insert the starter data again
// Run it with:  npm run seed:reset   (it uses the same server/.env as the server)
// ============================================================
import dns from 'node:dns';
import mongoose from 'mongoose';
import 'dotenv/config';

import UserModel from './models/Users.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';
import BillModel from './models/Bills.js';
import { seedDatabase } from './seedData.js';

// Same DNS fix as index.js (some networks cannot look up mongodb+srv:// addresses)
dns.setServers(['8.8.8.8', '8.8.4.4']);

const MODELS = [UserModel, WorkoutModel, TshirtModel, RecordModel, BillModel];

try {
  await mongoose.connect(process.env.MONGODB_URI);

  // Step 1: empty every collection
  for (const Model of MODELS) await Model.deleteMany({});
  console.log('Collections emptied');

  // Step 2: insert the starter data and show how many documents each collection has
  await seedDatabase();
  for (const Model of MODELS) console.log(`${Model.modelName}: ${await Model.countDocuments()}`);
} catch (err) {
  console.error('Reset failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
