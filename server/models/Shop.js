import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// Shop: where deliveries start. There is only one shop document.
// An admin sets it from their own device's location, so no coordinates are written in the code.
// npm run seed:reset does not touch it.
const ShopSchema = new mongoose.Schema({
  location: { type: LocationSchema, required: [true, 'The shop location is required'] },
  // How exact the device said the location was, in metres
  accuracy: { type: Number, default: 0, min: [0, 'Accuracy cannot be negative'] }
}, {
  timestamps: true // updatedAt = when the location was last set
});

const ShopModel = mongoose.model('Shop', ShopSchema, 'shop');
export default ShopModel;
