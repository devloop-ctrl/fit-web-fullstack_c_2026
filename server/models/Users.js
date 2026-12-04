import mongoose from 'mongoose';

// The biggest picture we accept: 100,000 characters of text (about 100 KB).
// The browser shrinks every picture first, so a normal one is about 20 KB.
export const MAX_PICTURE_LENGTH = 100000;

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
  // Profile picture: a small image saved as text ("data:image/jpeg;base64,..."), or '' for none
  picture: {
    type: String,
    default: '',
    validate: {
      validator: (value) => value === '' || (value.startsWith('data:image/') && value.length <= MAX_PICTURE_LENGTH),
      message: 'Picture must be an image smaller than 100 KB'
    }
  },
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
