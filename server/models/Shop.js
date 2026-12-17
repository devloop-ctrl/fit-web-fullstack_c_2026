import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// Shop: where deliveries start. There is only one shop document.
// An admin sets it from their own device's location, so no coordinates are written in the code.
// npm run seed:reset does not touch it.
// _________
// SHOP SCHEMA
// _________
const ShopSchema = new mongoose.Schema({
  // Required field: set required: true
  location: { type: LocationSchema, required: [true, 'The shop location is required'] },
  // Default value: edit default here
  accuracy: { type: Number, default: 0, min: [0, 'Accuracy cannot be negative'] }
}, {
  timestamps: true // updatedAt = when the location was last set
});

// Collection name: must match MongoDB
const ShopModel = mongoose.model('Shop', ShopSchema, 'shop');
export default ShopModel;
