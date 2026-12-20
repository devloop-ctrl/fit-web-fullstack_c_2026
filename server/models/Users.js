import mongoose from 'mongoose';

// User account schema (MongoDB _id + unique email as primary identifier)
const UserSchema = mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    role: { type: String, required: true, enum: ['admin', 'member'], default: 'member' },
    password: { type: String, required: true }
  },
  { timestamps: false, versionKey: false }
);

const UserModel = mongoose.model('Users', UserSchema, 'users');
export default UserModel;
