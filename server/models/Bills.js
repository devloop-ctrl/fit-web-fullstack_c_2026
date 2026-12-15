import mongoose from 'mongoose';

// Bills: an invoice created when a member checks out.
// userId links the bill to its owner. customerName and email are a copy of the
// buyer's details at the time of purchase (an invoice should not change later).
const BillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  customerName: { type: String, required: true },
  email: { type: String, default: '' },
  items: { type: String, required: true },
  total: { type: Number, required: true, default: 0 },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] },
  status: { type: String, default: 'Paid', enum: ['Paid', 'Pending'] }
}, {
  timestamps: true
});

const BillModel = mongoose.model('Bills', BillSchema, 'Bills');
export default BillModel;
