import mongoose from 'mongoose';

// The biggest picture we accept: 100,000 characters of text (about 100 KB).
// The browser shrinks every picture first, so a normal one is about 20 KB.
export const MAX_PICTURE_LENGTH = 100000;

// Users: everyone who can sign in (members, trainers and admins)
const UserSchema = new mongoose.Schema({
  // User ID: each user's own key (primary key), U-101, U-102, ...
  // The server gives it (see the hook below); no page or route can change it.
  // sparse: users saved before user IDs existed get theirs when the server starts,
  // and until then they must not break the unique rule.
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

// The next user ID: one more than the highest number used so far (the first is U-101)
const nextUserId = async () => {
  const users = await UserModel.find({ userId: /^U-\d+$/ }, 'userId');
  const numbers = users.map((user) => Number(user.userId.slice(2)));
  return `U-${Math.max(100, ...numbers) + 1}`;
};

// Runs before a user is checked and saved: a user without an ID gets the next one
UserSchema.pre('validate', async function () {
  if (!this.userId) this.userId = await nextUserId();
});

const UserModel = mongoose.model('Users', UserSchema, 'Users');
export default UserModel;
