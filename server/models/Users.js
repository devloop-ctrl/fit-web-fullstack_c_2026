import mongoose from 'mongoose';

// Login account (used for authentication and profile)
const UserSchema = mongoose.Schema({
  id: { type: String },
  userId: { type: String, default: '' },
  username: { type: String, required: true, unique: true },
  name: { type: String, default: '' },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'Member' }
}, { timestamps: true });

const UserModel = mongoose.model('Users', UserSchema, 'users');
export default UserModel;
