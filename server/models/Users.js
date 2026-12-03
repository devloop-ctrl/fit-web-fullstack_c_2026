import mongoose from 'mongoose';

// Users: everyone who can sign in (members, trainers and admins)
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  name: { type: String, default: '' },
  email: { type: String, required: true, unique: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'Member', enum: ['Member', 'Trainer', 'Admin'] },
  password: { type: String, required: true }
}, {
  timestamps: true
});

const UserModel = mongoose.model('Users', UserSchema, 'Users');
export default UserModel;
