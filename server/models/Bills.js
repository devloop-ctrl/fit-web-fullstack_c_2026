import mongoose from 'mongoose';

// Line item inside a bill referencing a t-shirt _id
const BillItemSchema = mongoose.Schema(
  {
    tshirtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tshirts', required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1, max: 10 }
  },
  { _id: false }
);

// Invoice linked to a user via userId and email
const BillSchema = mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    items: { type: [BillItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now },
    status: { type: String, default: 'not checked', enum: ['not checked', 'paid'] }
  },
  { timestamps: false, versionKey: false }
);

const BillModel = mongoose.model('Bills', BillSchema, 'bills');
export default BillModel;
