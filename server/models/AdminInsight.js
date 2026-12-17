import mongoose from 'mongoose';

// _________
// COUNTRY COUNT SUB-SCHEMA (Embedded country summary)
// _________
const CountryCountSchema = new mongoose.Schema({
  // Required field: set required: true
  country: { type: String, required: true, trim: true },
  // Required field: set required: true
  count: { type: Number, required: true, min: 0 }
}, { _id: false });

// _________
// ADMIN INSIGHT SCHEMA
// _________
const AdminInsightSchema = new mongoose.Schema({
  // Required field: set required: true
  totalBills: { type: Number, required: true, min: 0 },
  // Required field: set required: true
  totalUsers: { type: Number, required: true, min: 0 },
  // Country breakdown: array of counts
  countries: { type: [CountryCountSchema], default: [] },
  // Default value: edit default here
  periodLabel: { type: String, default: 'Weekly Summary', trim: true },
  // Default value: edit default here
  generatedBy: { type: String, default: 'Admin', trim: true },
  // Default value: edit default here
  generatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const AdminInsightModel = mongoose.model('AdminInsight', AdminInsightSchema, 'admin_insight');
export default AdminInsightModel;
