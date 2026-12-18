import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// _________
// USERS SCHEMA (Simple fields; detailed format validation is handled by Yup on frontend)
// _________
const UserSchema = new mongoose.Schema({
  id: { type: String, required: false },
  userId: { type: String, default: '' },
  // Required field: set required: true
  username: { type: String, required: true, unique: true },
  name: { type: String, default: '' },
  fullName: { type: String, default: '' },
  // Required field: set required: true
  email: { type: String, required: true, unique: true },
  // Required field: set required: true
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  picture: { type: String, default: '' },
  // Default value: edit default here
  role: { type: String, default: 'Member' },
  country: { type: String, default: '' },
  showLocation: { type: Boolean, default: false },
  location: { type: LocationSchema },
  selectedWorkouts: { type: Array, default: [] }
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const UserModel = mongoose.model('Users', UserSchema, 'users');
export default UserModel;
