import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// _________
// USERS SCHEMA
// _________
const UserSchema = new mongoose.Schema({
  // Required field: auto-generated U-101+
  userId: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    match: [/^U-\d+$/, 'User ID must look like U-101']
  },
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters']
  },
  name: { type: String, default: '', trim: true },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Enter a valid email']
  },
  phone: { type: String, default: '', trim: true },
  picture: {
    type: String,
    default: '',
    validate: {
      validator: (value) => value === '' || (value.startsWith('data:image/') && value.length <= 100000),
      message: 'Picture must be an image smaller than 100 KB'
    }
  },
  country: { type: String, default: '', trim: true },
  showLocation: { type: Boolean, default: false },
  location: { type: LocationSchema },
  selectedWorkouts: { type: Array, default: [] },
  // Default value: edit default here
  role: {
    type: String,
    default: 'Member',
    enum: { values: ['Member', 'Trainer', 'Admin'], message: 'Role must be Member, Trainer or Admin' }
  },
  password: { type: String, required: true }
}, {
  timestamps: true
});

UserSchema.pre('validate', async function () {
  if (!this.userId) {
    const users = await UserModel.find({ userId: /^U-\d+$/ }, 'userId');
    const numbers = users.map((user) => Number(user.userId.slice(2)));
    this.userId = `U-${Math.max(100, ...numbers) + 1}`;
  }
});

// Collection name: must match MongoDB
const UserModel = mongoose.model('Users', UserSchema, 'users');
export default UserModel;
