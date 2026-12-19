import mongoose from "mongoose";

// One line of a bill: shirt, price at purchase time, and quantity
const BillItemSchema = mongoose.Schema({
  tshirtId: { type: mongoose.Schema.Types.ObjectId, ref: "Tshirts", required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1, max: 10 }
}, { _id: false });

// A bill is created at checkout; the server calculates subtotal and total
const BillSchema = mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "Users", required: true },
  customerName: { type: String, required: true },
  email: { type: String, default: "" },
  items: { type: [BillItemSchema], required: true },
  subtotal: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  isPaid: { type: Boolean, default: true },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

const BillModel = mongoose.model("Bills", BillSchema, "bills");
export default BillModel;
