import mongoose from 'mongoose';

// One line of a bill: shirt, price at purchase time, and quantity
const BillItemSchema = mongoose.Schema({
  tshirtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tshirts', required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1, max: 10 }
}, { _id: false });

// Invoice created at checkout and linked to the user's email
const BillSchema = mongoose.Schema({
  billId: { type: String, unique: true, sparse: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users' },
  email: { type: String, required: true },
  items: { type: [BillItemSchema], required: true },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, default: 'not checked', enum: ['not checked', 'paid'] },
  isPaid: { type: Boolean, default: false },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

const BillModel = mongoose.model('Bills', BillSchema, 'bills');
export default BillModel;
