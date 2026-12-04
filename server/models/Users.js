import mongoose from 'mongoose';

// Users: everyone who can sign in (members, trainers and admins)
const UserSchema = new mongoose.Schema({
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
  role: {
    type: String,
    default: 'Member',
    enum: { values: ['Member', 'Trainer', 'Admin'], message: 'Role must be Member, Trainer or Admin' }
  },
  password: { type: String, required: true }
}, {
  timestamps: true
});

const UserModel = mongoose.model('Users', UserSchema, 'Users');
export default UserModel;
