import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// One line of a bill: which shirt, its price at the time of purchase, and how many
const BillItemSchema = new mongoose.Schema({
  tshirtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tshirts', required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    max: [10, 'Quantity must be at most 10'],
    validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' }
  }
}, { _id: false });

// Bills: an invoice created when a member checks out.
// customerName and email are copied from the user at the time of purchase.
// subtotal, tax, distanceKm, deliveryFee and total are calculated by the server (calculations.js).
// _________
// BILLS SCHEMA
// _________
const BillSchema = new mongoose.Schema({
  // Required field: set required: true
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  customerName: { type: String, required: true },
  email: { type: String, default: '' },
  items: {
    type: [BillItemSchema],
    validate: { validator: (items) => items.length > 0, message: 'A bill needs at least one item' }
  },
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  // Pickup at the shop (free) or delivery to the member's live location
  deliveryMethod: {
    type: String,
    enum: { values: ['pickup', 'delivery'], message: 'Delivery method must be pickup or delivery' },
    default: 'pickup'
  },
  // Where to deliver: needed only for a delivery
  location: {
    type: LocationSchema,
    required: [function () { return this.deliveryMethod === 'delivery'; }, 'A delivery needs a location']
  },
  distanceKm: { type: Number, default: 0, min: 0 },  // from the shop
  deliveryFee: { type: Number, default: 0, min: 0 },
  // Default value: edit default here
  isPaid: { type: Boolean, default: true },
  date: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const BillModel = mongoose.model('Bills', BillSchema, 'bills');
export default BillModel;
