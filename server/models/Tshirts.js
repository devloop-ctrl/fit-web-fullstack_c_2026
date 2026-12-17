import mongoose from 'mongoose';

// Tshirts: training shirts sold in the store
// _________
// TSHIRTS SCHEMA
// _________
const TshirtSchema = new mongoose.Schema({
  // Required field: set required: true
  title: { type: String, required: [true, 'Title is required'], trim: true },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  stock: {
    type: Number,
    required: [true, 'Stock is required'],
    min: [0, 'Stock cannot be negative'],
    validate: { validator: Number.isInteger, message: 'Stock must be a whole number' }
  },
  color: { type: String, default: 'Black', trim: true },
  image: { type: String, required: [true, 'Photo URL is required'], trim: true },
  desc: { type: String, default: '', trim: true },
  // Default value: edit default here
  isAvailable: { type: Boolean, default: true },   // false = hidden from the store
  releaseDate: { type: Date, default: Date.now }    // the store shows "New" for 30 days after it
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const TshirtModel = mongoose.model('Tshirts', TshirtSchema, 'tshirts');
export default TshirtModel;
