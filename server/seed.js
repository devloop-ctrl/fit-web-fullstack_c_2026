import dns from 'node:dns';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';

import UserModel from './models/Users.js';
import WorkoutModel from './models/Workouts.js';
import TshirtModel from './models/Tshirts.js';
import RecordModel from './models/Records.js';
import BillModel from './models/Bills.js';

if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(','));
}

const seedDatabase = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  // 1. Drop unused collections (admin_insight, lowercase workouts) and reset the 5 active collections cleanly
  const existingCollections = (await db.listCollections().toArray()).map((c) => c.name);
  const collectionsToDrop = ['admin_insight', 'workouts', 'users', 'Workouts', 'tshirts', 'records', 'bills'];

  for (const colName of collectionsToDrop) {
    if (existingCollections.includes(colName)) {
      await db.dropCollection(colName);
      console.log(`Dropped collection: ${colName}`);
    }
  }

  // Rebuild clean indexes from current Mongoose schemas (only _id and unique email on users)
  await UserModel.syncIndexes();
  await WorkoutModel.syncIndexes();
  await TshirtModel.syncIndexes();
  await RecordModel.syncIndexes();
  await BillModel.syncIndexes();

  // 2. Seed 5 Users (1 admin + 4 members)
  const adminPassword = await bcrypt.hash('Admin123', 10);
  const memberPassword = await bcrypt.hash('Member123', 10);

  const users = await UserModel.insertMany([
    {
      username: 'admin',
      email: 'admin@fitpulse.com',
      phone: '91000001',
      role: 'admin',
      password: adminPassword
    },
    {
      username: 'alwarith',
      email: 'alwarith@fitpulse.com',
      phone: '92345678',
      role: 'member',
      password: memberPassword
    },
    {
      username: 'aliissa',
      email: 'ali@fitpulse.com',
      phone: '93456789',
      role: 'member',
      password: memberPassword
    },
    {
      username: 'sara',
      email: 'sara@fitpulse.com',
      phone: '71234567',
      role: 'member',
      password: memberPassword
    },
    {
      username: 'omar',
      email: 'omar@fitpulse.com',
      phone: '79876543',
      role: 'member',
      password: memberPassword
    }
  ]);

  const [, alwarith, ali, sara, omar] = users;

  // 3. Seed 5 T-Shirts
  const tshirts = await TshirtModel.insertMany([
    {
      title: 'FitPulse Dry-Fit Training Tee',
      price: 18.5,
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Pro Compression Gym Shirt',
      price: 24.0,
      image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Breathable Running Mesh Tee',
      price: 16.0,
      image: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Heavy Cotton Oversized Pump Cover',
      price: 22.5,
      image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Lightweight Cardio Performance Tee',
      price: 19.0,
      image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=600&q=80'
    }
  ]);

  // 4. Seed 5 Workouts (referencing seeded member emails)
  await WorkoutModel.insertMany([
    {
      title: 'Treadmill Running',
      selectedBy: [alwarith.email, sara.email]
    },
    {
      title: 'Boxing Bag Drills',
      selectedBy: [alwarith.email, omar.email]
    },
    {
      title: 'Barbell Squats',
      selectedBy: [ali.email]
    },
    {
      title: 'Push-Up Circuit',
      selectedBy: [ali.email, sara.email]
    },
    {
      title: 'Core Plank Hold',
      selectedBy: [omar.email]
    }
  ]);

  // 5. Seed 5 Records (referencing seeded member _ids and emails)
  await RecordModel.insertMany([
    {
      userId: alwarith._id,
      email: alwarith.email,
      height: 176,
      weight: 78,
      goal: 'lose',
      healthProblem: false,
      bmi: 25.2,
      calories: 1700,
      steps: 1000,
      date: new Date('2026-12-15')
    },
    {
      userId: alwarith._id,
      email: alwarith.email,
      height: 176,
      weight: 75,
      goal: 'lose',
      healthProblem: false,
      bmi: 24.2,
      calories: 1700,
      steps: 1000,
      date: new Date('2026-12-18')
    },
    {
      userId: ali._id,
      email: ali.email,
      height: 172,
      weight: 57,
      goal: 'gain',
      healthProblem: false,
      bmi: 19.3,
      calories: 2500,
      steps: 500,
      date: new Date('2026-12-16')
    },
    {
      userId: sara._id,
      email: sara.email,
      height: 165,
      weight: 54,
      goal: 'gain',
      healthProblem: true,
      bmi: 19.8,
      calories: 2500,
      steps: 300,
      date: new Date('2026-12-17')
    },
    {
      userId: omar._id,
      email: omar.email,
      height: 180,
      weight: 84,
      goal: 'lose',
      healthProblem: true,
      bmi: 25.9,
      calories: 1700,
      steps: 800,
      date: new Date('2026-12-19')
    }
  ]);

  // 6. Seed 5 Bills (referencing seeded member _ids/emails and seeded tshirt _ids)
  await BillModel.insertMany([
    {
      userId: alwarith._id,
      email: alwarith.email,
      items: [
        { tshirtId: tshirts[0]._id, title: tshirts[0].title, price: tshirts[0].price, qty: 2 }
      ],
      total: 37.0,
      date: new Date('2026-12-15'),
      status: 'paid'
    },
    {
      userId: ali._id,
      email: ali.email,
      items: [
        { tshirtId: tshirts[1]._id, title: tshirts[1].title, price: tshirts[1].price, qty: 1 },
        { tshirtId: tshirts[2]._id, title: tshirts[2].title, price: tshirts[2].price, qty: 1 }
      ],
      total: 40.0,
      date: new Date('2026-12-16'),
      status: 'paid'
    },
    {
      userId: sara._id,
      email: sara.email,
      items: [
        { tshirtId: tshirts[4]._id, title: tshirts[4].title, price: tshirts[4].price, qty: 1 }
      ],
      total: 19.0,
      date: new Date('2026-12-17'),
      status: 'not checked'
    },
    {
      userId: omar._id,
      email: omar.email,
      items: [
        { tshirtId: tshirts[3]._id, title: tshirts[3].title, price: tshirts[3].price, qty: 2 }
      ],
      total: 45.0,
      date: new Date('2026-12-18'),
      status: 'not checked'
    },
    {
      userId: alwarith._id,
      email: alwarith.email,
      items: [
        { tshirtId: tshirts[4]._id, title: tshirts[4].title, price: tshirts[4].price, qty: 1 },
        { tshirtId: tshirts[2]._id, title: tshirts[2].title, price: tshirts[2].price, qty: 1 }
      ],
      total: 35.0,
      date: new Date('2026-12-19'),
      status: 'not checked'
    }
  ]);

  const finalCols = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('Remaining collections:', finalCols);
  for (const name of finalCols) {
    console.log(`Count [${name}]:`, await db.collection(name).countDocuments());
  }

  await mongoose.disconnect();
  console.log('Database cleanup and seeding completed successfully!');
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
