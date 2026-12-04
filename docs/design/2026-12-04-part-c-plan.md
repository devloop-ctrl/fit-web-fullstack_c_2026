# Part C — Edit Profile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let every signed-in person edit their own username, name, email, phone and profile picture, with a new username or email protected by the current password.

**Architecture:** The Users model gains a `picture` field (a small JPEG stored as a data URL, with a size rule). A new `PUT /api/profile/:id` route saves only the profile fields and enforces the password and "already taken" rules. On the client, the browser shrinks the chosen image to 200×200 before sending it; a shared `Profile` page edits the details in place, and an `Avatar` component shows the picture in the headers and the Users table.

**Tech Stack:** Node 26, Express 5.3, Mongoose 9.11, bcrypt · React 19, Redux Toolkit 2.13, Formik + Yup 1.7, Tailwind 4, react-icons.

**Spec:** `docs/design/2026-12-04-part-c-edit-profile-design.md`

---

## Ground rules

- Git Bash, from the repo root `fit-web-fullstack_c_2026/`, on branch `feature/part-c-edit-profile`.
- Use `npm exec` / `npm run`, never `npx` (a broken old `npx` exists on this PC).
- Never open or print `server/.env`.
- The server and client run in the browser pane (`fitpulse-server`, `fitpulse-client` in `Final Project/.claude/launch.json`). After changing server code, restart `fitpulse-server`. If its log says "Database connection error", restart it again.
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Starter accounts: `admin`/`admin123`; `alexsmith`, `sarajones` (Trainer), `omarali`, `lailasaid` — all `password123`. Emails are `<first name>@fitpulse.io`.

Shell helpers used by the curl checks (paste once per terminal):
```bash
API=http://localhost:3003/api
j() { node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log($1)"; }
send() { curl -s -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
status() { curl -s -o /dev/null -w '%{http_code}' -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
id_of() { send GET "$1" | j "d.find((x) => x.$2 === '$3')._id"; }
```

## File map

| File | Task | Responsibility |
|---|---|---|
| `server/models/Users.js` | 1 | `picture` field and its rule |
| `server/index.js` | 2 | Body limit, `publicUser.picture`, `PROFILE_FIELDS`, `isChanged`, `PUT /api/profile/:id` |
| `client/src/components/Avatar.jsx` (new) | 3 | Picture in a circle, or the first letter |
| `client/src/utils/image.js` (new) | 3 | `resizeImage(file)` → 200×200 JPEG data URL |
| `client/src/validations/ProfileValidation.js` (new) | 3 | `getProfileValidation(user)`, `needsPassword(values, user)` |
| `client/src/features/UserSlice.js` | 4 | `updateProfile` thunk, shared `saveUpdatedUser` reducer |
| `client/src/pages/Profile.jsx` (renamed from `ProfileMember.jsx`), `client/src/App.jsx` | 5 | Edit-in-place profile, per-card errors, admin route |
| `client/src/components/Header.jsx`, `client/src/pages/UsersAdmin.jsx` | 6 | Avatars |
| `README.md` | 7 | Feature + structure |

---

### Task 1: `picture` field on the Users model

**Files:** Modify `server/models/Users.js`

- [ ] **Step 1.1: Write the check first (it must fail)**

Run:
```bash
(cd server && node --input-type=module -e "
import UserModel from './models/Users.js';
const base = { username: 'abc', email: 'a@b.co', password: 'x' };
const check = (picture) => new UserModel({ ...base, picture }).validateSync()?.errors.picture?.message || 'ok';
console.log([check(''), check('data:image/jpeg;base64,AAAA'), check('hello'), check('data:image/png;base64,' + 'A'.repeat(100000))].join(' | '));
")
```
Expected now: `ok | ok | ok | ok` (the field does not exist yet, so nothing is checked).

- [ ] **Step 1.2: Add the field**

In `server/models/Users.js`, add below `import mongoose from 'mongoose';`:
```js

// The biggest picture we accept: 100,000 characters of text (about 100 KB).
// The browser shrinks every picture first, so a normal one is about 20 KB.
export const MAX_PICTURE_LENGTH = 100000;
```

and add this field between `phone` and `role`:
```js
  // Profile picture: a small image saved as text ("data:image/jpeg;base64,..."), or '' for none
  picture: {
    type: String,
    default: '',
    validate: {
      validator: (value) => value === '' || (value.startsWith('data:image/') && value.length <= MAX_PICTURE_LENGTH),
      message: 'Picture must be an image smaller than 100 KB'
    }
  },
```

- [ ] **Step 1.3: Run the check again**

Run the Step 1.1 command. Expected:
`ok | ok | Picture must be an image smaller than 100 KB | Picture must be an image smaller than 100 KB`

- [ ] **Step 1.4: Commit**

```bash
git add server/models/Users.js
git commit -m "feat(server): users can have a profile picture (with a size rule)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: `PUT /api/profile/:id`

**Files:** Modify `server/index.js`

- [ ] **Step 2.1: Write the check first (it must fail)**

Restart `fitpulse-server`, paste the shell helpers, then run:
```bash
ALEX=$(id_of users username alexsmith)
status PUT profile/$ALEX '{"name":"Alex S"}'; echo
```
Expected: `404` (Express has no such route yet).

- [ ] **Step 2.2: Raise the request size limit**

Replace:
```js
app.use(express.json());
```
with:
```js
// Requests are JSON. The limit is raised from 100 KB so a profile picture fits.
app.use(express.json({ limit: '200kb' }));
```

- [ ] **Step 2.3: Send the picture with the user**

In `publicUser`, replace:
```js
  phone: user.phone,
  role: user.role
});
```
with:
```js
  phone: user.phone,
  role: user.role,
  picture: user.picture
});
```

- [ ] **Step 2.4: Add the profile helpers**

Below the `USER_EDIT_FIELDS` line, add:
```js

// The fields people may change on their own profile (no role, so nobody can promote themselves)
const PROFILE_FIELDS = ['username', 'name', 'email', 'phone', 'picture'];

// True when a new value was sent and it differs from the saved one
// (trimmed and ignoring capital letters, because login ignores them too)
const isChanged = (newValue, oldValue) =>
  newValue !== undefined && String(newValue).trim().toLowerCase() !== String(oldValue).toLowerCase();
```

- [ ] **Step 2.5: Add the route**

Directly after the `app.delete('/api/users/:id', ...)` route (before `// ---------------- Bills`), add:
```js

// ---------------- Profile (each person edits their own details) ----------------

// UPDATE my profile: username, name, email, phone and picture.
// Business rule: a new username or email needs the current password.
// (The password itself is changed with /api/auth/change-password.)
app.put('/api/profile/:id', async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const changes = pickFields(req.body, PROFILE_FIELDS);
    const loginChanged = isChanged(changes.username, user.username) || isChanged(changes.email, user.email);

    if (loginChanged) {
      const currentPassword = String(req.body.currentPassword || '');
      if (!currentPassword) {
        return res.status(400).json({ message: 'Enter your current password to change your username or email' });
      }

      const passwordIsCorrect = await bcrypt.compare(currentPassword, user.password);
      if (!passwordIsCorrect) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }

      // The new username and email must not belong to someone else (ignoring capital letters)
      const username = String(changes.username ?? user.username).trim();
      const email = String(changes.email ?? user.email).trim();
      const taken = await UserModel.findOne({
        _id: { $ne: user._id },
        $or: [{ username: exactText(username) }, { email: exactText(email) }]
      });
      if (taken) {
        return res.status(400).json({ message: 'Username or email is already taken' });
      }
    }

    // save() checks the model's rules (username length, email format, picture size)
    user.set(changes);
    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    sendError(res, err);
  }
});
```

- [ ] **Step 2.6: Run the API checks**

Restart `fitpulse-server`, then run each block. The expected output is on the `# →` line.
```bash
ALEX=$(id_of users username alexsmith)

# 1. Login now sends the picture (empty for starter users)
send POST auth/login '{"username":"admin","password":"admin123"}' | j "JSON.stringify(d.user.picture)"
# → ""

# 2. Name and phone save without a password; role in the body is ignored
send PUT profile/$ALEX '{"name":"Alex S","phone":"91234567","role":"Admin"}' | j "[d.name, d.phone, d.role].join(' | ')"
# → Alex S | 91234567 | Member

# 3. New username without a password
status PUT profile/$ALEX '{"username":"alex2"}'; echo
send PUT profile/$ALEX '{"username":"alex2"}' | j d.message
# → 400
# → Enter your current password to change your username or email

# 4. Wrong password
status PUT profile/$ALEX '{"username":"alex2","currentPassword":"nope"}'; echo
send PUT profile/$ALEX '{"username":"alex2","currentPassword":"nope"}' | j d.message
# → 401
# → Current password is incorrect

# 5. Taken username (other capital letters) and taken email
send PUT profile/$ALEX '{"username":"OMARALI","currentPassword":"password123"}' | j d.message
send PUT profile/$ALEX '{"email":"Sara@FitPulse.io","currentPassword":"password123"}' | j d.message
# → Username or email is already taken
# → Username or email is already taken

# 6. Bad email (model rule)
send PUT profile/$ALEX '{"email":"not-an-email","currentPassword":"password123"}' | j d.message
# → Enter a valid email

# 7. Right password: saved, and login works with the new username
send PUT profile/$ALEX '{"username":"alex2","currentPassword":"password123"}' | j d.username
send POST auth/login '{"username":"alex2","password":"password123"}' | j d.user.username
# → alex2
# → alex2

# 8. Only capital letters changed: no password needed
send PUT profile/$ALEX '{"username":"Alex2"}' | j d.username
# → Alex2

# 9. Pictures: an image saves, text is refused, too big is refused, '' removes it
send PUT profile/$ALEX '{"picture":"data:image/jpeg;base64,AAAA"}' | j d.picture
# → data:image/jpeg;base64,AAAA
send PUT profile/$ALEX '{"picture":"hello"}' | j d.message
# → Picture must be an image smaller than 100 KB
node -e "require('fs').writeFileSync('big-picture.json', JSON.stringify({ picture: 'data:image/png;base64,' + 'A'.repeat(100000) }))"
curl -s -X PUT "$API/profile/$ALEX" -H "Content-Type: application/json" -d @big-picture.json | j d.message
rm big-picture.json
# → Picture must be an image smaller than 100 KB
send PUT profile/$ALEX '{"picture":""}' | j "JSON.stringify(d.picture)"
# → ""

# 10. Unknown id and malformed id
status PUT profile/000000000000000000000000 '{"name":"x"}'; echo
status PUT profile/abc '{"name":"x"}'; echo
# → 404
# → 400

# 11. The admin Users list shows the change
send GET users | j "d.find((u) => u._id === '$ALEX').username"
# → Alex2
```

- [ ] **Step 2.7: Restore the starter data**

```bash
(cd server && npm run seed:reset)
```
Expected: `Collections emptied`, then the counts, including `Users: 5`.

- [ ] **Step 2.8: Commit**

```bash
git add server/index.js
git commit -m "feat(server): PUT /api/profile/:id - edit your own profile, password needed for a new username or email

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Client helpers — Avatar, resizeImage, ProfileValidation

**Files:** Create `client/src/components/Avatar.jsx`, `client/src/utils/image.js`, `client/src/validations/ProfileValidation.js`

- [ ] **Step 3.1: Write the validation check first (it must fail)**

Run:
```bash
(cd client && node --input-type=module -e "
import { getProfileValidation, needsPassword } from './src/validations/ProfileValidation.js';
const user = { username: 'alexsmith', email: 'alex@fitpulse.io' };
const schema = getProfileValidation(user);
const check = async (values) => { try { await schema.validate(values); return 'ok'; } catch (e) { return e.message; } };
const base = { username: 'alexsmith', name: '', email: 'alex@fitpulse.io', phone: '', currentPassword: '' };
console.log(await check(base));
console.log(await check({ ...base, username: 'AlexSmith ' }));
console.log(await check({ ...base, username: 'alex2' }));
console.log(await check({ ...base, username: 'alex2', currentPassword: 'x' }));
console.log(await check({ ...base, username: 'al', currentPassword: 'x' }));
console.log(await check({ ...base, email: 'nope', currentPassword: 'x' }));
console.log(needsPassword({ username: 'alexsmith', email: 'new@fitpulse.io' }, user));
")
```
Expected now: an `ERR_MODULE_NOT_FOUND` error (the file does not exist yet).

- [ ] **Step 3.2: Create `client/src/validations/ProfileValidation.js`**

```js
import * as yup from 'yup';

// Was the value changed? Trimmed and ignoring capital letters (the server uses the same test)
const isChanged = (newValue, oldValue) => (newValue || '').trim().toLowerCase() !== (oldValue || '').toLowerCase();

// A new username or email needs the current password
export const needsPassword = (values, user) =>
  isChanged(values.username, user.username) || isChanged(values.email, user.email);

// Rules for the Edit Profile form (the server checks them again).
// It needs the saved user, because the current password is only required
// when the username or email is being changed.
export const getProfileValidation = (user) =>
  yup.object().shape({
    username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
    name: yup.string().trim(),
    email: yup.string().trim().required('Email is required').email('Enter a valid email'),
    phone: yup.string().trim(),
    currentPassword: yup.string().when(['username', 'email'], {
      is: (username, email) => needsPassword({ username, email }, user),
      then: (schema) => schema.required('Enter your current password to change your username or email')
    })
  });
```

- [ ] **Step 3.3: Run the check again**

Run the Step 3.1 command. Expected:
```
ok
ok
Enter your current password to change your username or email
ok
Username must be at least 3 characters
Enter a valid email
true
```

- [ ] **Step 3.4: Create `client/src/utils/image.js`**

```js
// ============================================================
// image.js: shrink a chosen picture before it is sent to the server
// ============================================================

// Profile pictures are saved as 200 x 200 squares
const PICTURE_SIZE = 200;

// Turn an image file into a small JPEG ("data:image/jpeg;base64,...").
// The middle square of the image is kept, so faces stay centred.
export const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Choose an image file'));
      return;
    }

    const image = new Image();

    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement('canvas');
      canvas.width = PICTURE_SIZE;
      canvas.height = PICTURE_SIZE;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; // white behind transparent images (JPEG has no transparency)
      ctx.fillRect(0, 0, PICTURE_SIZE, PICTURE_SIZE);
      ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);

      URL.revokeObjectURL(image.src);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };

    image.onerror = () => {
      URL.revokeObjectURL(image.src);
      reject(new Error('Choose an image file'));
    };

    image.src = URL.createObjectURL(file);
  });
```

- [ ] **Step 3.5: Create `client/src/components/Avatar.jsx`**

```jsx
// ============================================================
// Avatar: the user's profile picture in a circle,
// or the first letter of their name when they have no picture
// (FitPulse's version of the lecturer's Avatar component)
// ============================================================

const Avatar = ({ user, size = 32 }) => {
  const style = { width: size, height: size };

  if (user.picture) {
    return <img src={user.picture} alt={`${user.username}'s picture`} style={style} className="rounded-full object-cover shrink-0" />;
  }

  const letter = (user.name || user.username || '?').charAt(0).toUpperCase();
  return (
    <span
      style={{ ...style, fontSize: size * 0.45 }}
      className="rounded-full bg-slate-300 text-slate-700 font-bold inline-flex items-center justify-center shrink-0 select-none"
    >
      {letter}
    </span>
  );
};

export default Avatar;
```

- [ ] **Step 3.6: Lint**

```bash
(cd client && npm run lint)
```
Expected: no errors.

- [ ] **Step 3.7: Commit**

```bash
git add client/src/components/Avatar.jsx client/src/utils/image.js client/src/validations/ProfileValidation.js
git commit -m "feat(client): Avatar component, picture resizing and Edit Profile rules

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: `updateProfile` in UserSlice

**Files:** Modify `client/src/features/UserSlice.js`

- [ ] **Step 4.1: Add the thunk**

After the `updateUser` thunk, add:
```js

// UPDATE my own profile (any signed-in person): username, name, email, phone and picture
export const updateProfile = createAsyncThunk('user/updateProfile', async ({ _id, ...changes }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/profile/${_id}`, changes);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});
```

- [ ] **Step 4.2: Share one reducer for both kinds of user update**

After the `saveMessage` helper, add:
```js

// A user was updated (by an admin, or on their own profile): replace them in the list,
// and if it is the signed-in person, the header shows the new details straight away
const saveUpdatedUser = (state, action) => {
  finishLoading(state);
  const index = state.users.findIndex((u) => u._id === action.payload._id);
  if (index !== -1) state.users[index] = { ...state.users[index], ...action.payload };
  if (state.user?._id === action.payload._id) {
    state.user = action.payload;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
  }
};
```

Then replace the whole UPDATE user block in `extraReducers`:
```js
      // UPDATE user (admin): replace them in the list
      // (if admins edit themselves, the header shows the new details too)
      .addCase(updateUser.pending, startLoading)
      .addCase(updateUser.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.users.findIndex((u) => u._id === action.payload._id);
        if (index !== -1) state.users[index] = { ...state.users[index], ...action.payload };
        if (state.user?._id === action.payload._id) {
          state.user = action.payload;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
        }
      })
      .addCase(updateUser.rejected, setError)
```
with:
```js
      // UPDATE user (admin)
      .addCase(updateUser.pending, startLoading)
      .addCase(updateUser.fulfilled, saveUpdatedUser)
      .addCase(updateUser.rejected, setError)

      // UPDATE my profile (any signed-in person)
      .addCase(updateProfile.pending, startLoading)
      .addCase(updateProfile.fulfilled, saveUpdatedUser)
      .addCase(updateProfile.rejected, setError)
```

- [ ] **Step 4.3: Lint**

```bash
(cd client && npm run lint)
```
Expected: no errors.

- [ ] **Step 4.4: Commit**

```bash
git add client/src/features/UserSlice.js
git commit -m "feat(client): updateProfile thunk shares the user-update reducer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Shared Profile page with Edit Profile

**Files:** Rename `client/src/pages/ProfileMember.jsx` → `client/src/pages/Profile.jsx` (rewrite), modify `client/src/App.jsx`

- [ ] **Step 5.1: Rename the page**

```bash
git mv client/src/pages/ProfileMember.jsx client/src/pages/Profile.jsx
```

- [ ] **Step 5.2: Write `client/src/pages/Profile.jsx`**

Replace the whole file with:
```jsx
// ============================================================
// Route: /profile (members and admins)
// Shared page: view and edit your own details and picture,
// change your password, and (members only) see your bills
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FaPen, FaCamera } from 'react-icons/fa';
import { updateProfile, changePassword, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/BillSlice';
import { addToast } from '../features/ToastSlice';
import { getProfileValidation, needsPassword } from '../validations/ProfileValidation';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import Avatar from '../components/Avatar';
import ErrorBox from '../components/ErrorBox';
import { resizeImage } from '../utils/image';
import { showDate, invoiceNumber, formatItems } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_PASSWORD_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

// The text boxes of the Edit Profile form: [field name, label, input type]
const PROFILE_INPUTS = [
  ['username', 'Username', 'text'],
  ['name', 'Full Name', 'text'],
  ['email', 'Email', 'email'],
  ['phone', 'Phone', 'tel']
];

const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Profile component
// ------------------------------------------------------------
const Profile = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { user, isLoading } = useSelector((state) => state.user);
  const {
    bills,
    isLoading: billsLoading,
    isError: billsError,
    message: billsMessage
  } = useSelector((state) => state.bill);
  const isAdmin = user.role === 'Admin';

  // --- Page state ---
  const [isEditing, setIsEditing] = useState(false);
  const [profileError, setProfileError] = useState('');   // server error for the details card
  const [pictureError, setPictureError] = useState('');   // "Choose an image file"
  const [passwordError, setPasswordError] = useState(''); // server error for the password card

  // --- Effects ---
  // When the page opens: clear old messages and (members only) load this person's bills
  useEffect(() => {
    dispatch(resetStatus());
    if (!isAdmin) dispatch(getBills(user._id));
  }, [dispatch, isAdmin, user._id]);

  // --- Functions ---

  // "Edit": open the form with no old messages
  const handleEdit = () => {
    setProfileError('');
    setPictureError('');
    setIsEditing(true);
  };

  // A picture was chosen: shrink it in the browser, then put it in the form
  const handlePictureChange = async (e, setFieldValue) => {
    setPictureError('');
    try {
      setFieldValue('picture', await resizeImage(e.target.files[0]));
    } catch (err) {
      setPictureError(err.message);
    }
    e.target.value = ''; // so the same file can be chosen again
  };

  // Runs after Formik has checked the fields with ProfileValidation
  const handleProfileSubmit = async (values) => {
    setProfileError('');
    const result = await dispatch(updateProfile({ _id: user._id, ...values }));

    if (updateProfile.fulfilled.match(result)) {
      setIsEditing(false);
      dispatch(addToast('Profile updated'));
    } else {
      setProfileError(result.payload);
    }
  };

  // Runs after Formik has checked the fields with ChangePasswordValidation
  const handlePasswordSubmit = async (values, { resetForm }) => {
    setPasswordError('');
    const result = await dispatch(
      changePassword({
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );

    if (changePassword.fulfilled.match(result)) {
      resetForm();
      dispatch(addToast(result.payload));
    } else {
      setPasswordError(result.payload);
    }
  };

  // --- User detail rows (view mode) ---
  const details = [
    ['User ID', user._id],
    ['Username', user.username],
    ['Full Name', user.name || '-'],
    ['Email', user.email],
    ['Phone', user.phone || '-'],
    ['Role', user.role]
  ];

  // --- Starting values of the Edit Profile form ---
  const profileForm = {
    picture: user.picture || '',
    username: user.username,
    name: user.name || '',
    email: user.email,
    phone: user.phone || '',
    currentPassword: ''
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">
          {isAdmin
            ? 'View and edit your account details, and update your password.'
            : 'View and edit your account details, update your password, and check your bills.'}
        </p>
      </div>

      {/* ---------------- Details (view / edit) + Change password ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ---------------- Account details ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <span className="font-bold text-xs text-slate-800">{isEditing ? 'Edit Profile' : 'Account Details'}</span>
            {!isEditing && (
              <button
                onClick={handleEdit}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer inline-flex items-center gap-1.5"
              >
                <FaPen className="text-[10px]" />Edit
              </button>
            )}
          </div>

          {/* ---------------- View mode ---------------- */}
          {!isEditing && (
            <div className="p-4 text-xs">
              <div className="flex items-center gap-3 pb-3">
                <Avatar user={user} size={64} />
                <div>
                  <p className="font-bold text-sm text-slate-900">{user.name || user.username}</p>
                  <p className="text-slate-500">{user.role}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {details.map(([label, value]) => (
                  <div key={label} className="py-2.5 flex justify-between items-center gap-4">
                    <span className="text-slate-500">{label}</span>
                    <span className="font-semibold text-slate-900 text-right break-all">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- Edit mode ---------------- */}
          {isEditing && (
            <Formik initialValues={profileForm} validationSchema={getProfileValidation(user)} onSubmit={handleProfileSubmit}>
              {({ values, setFieldValue }) => (
                <Form noValidate className="p-4 space-y-3">
                  {profileError && <ErrorBox message={profileError} />}

                  {/* Picture: preview + choose / remove */}
                  <div className="flex items-center gap-3">
                    <Avatar user={{ ...user, ...values }} size={64} />
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <label className="px-2.5 py-1 border border-slate-300 hover:bg-slate-50 text-xs flat-btn cursor-pointer inline-flex items-center gap-1.5">
                          <FaCamera className="text-[11px]" />Choose picture
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePictureChange(e, setFieldValue)}
                          />
                        </label>
                        {values.picture && (
                          <button
                            type="button"
                            onClick={() => setFieldValue('picture', '')}
                            className="px-2 py-1 text-xs text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {pictureError && <p className={errorClass}>{pictureError}</p>}
                    </div>
                  </div>

                  {/* Username, full name, email, phone */}
                  {PROFILE_INPUTS.map(([name, label, type]) => (
                    <div key={name}>
                      <label htmlFor={`profile-${name}`} className={labelClass}>{label}</label>
                      <Field id={`profile-${name}`} name={name} type={type} className={inputClass} />
                      <ErrorMessage name={name} component="p" className={errorClass} />
                    </div>
                  ))}

                  {/* Only asked for when the username or email is being changed */}
                  {needsPassword(values, user) && (
                    <div>
                      <label htmlFor="profile-currentPassword" className={labelClass}>Current Password</label>
                      <Field id="profile-currentPassword" name="currentPassword" type="password" className={inputClass} />
                      <ErrorMessage name="currentPassword" component="p" className={errorClass} />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                    >
                      {isLoading ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>

        {/* ---------------- Change password ---------------- */}
        <div className="flat-box overflow-hidden self-start">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Change Password</span>
          </div>

          <Formik initialValues={EMPTY_PASSWORD_FORM} validationSchema={ChangePasswordValidation} onSubmit={handlePasswordSubmit}>
            <Form noValidate className="p-4 space-y-3">
              {passwordError && <ErrorBox message={passwordError} />}

              <div>
                <label htmlFor="currentPassword" className={labelClass}>Current Password</label>
                <Field id="currentPassword" name="currentPassword" type="password" className={inputClass} />
                <ErrorMessage name="currentPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="newPassword" className={labelClass}>New Password</label>
                <Field id="newPassword" name="newPassword" type="password" className={inputClass} />
                <ErrorMessage name="newPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>Confirm New Password</label>
                <Field id="confirmPassword" name="confirmPassword" type="password" className={inputClass} />
                <ErrorMessage name="confirmPassword" component="p" className={errorClass} />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
              >
                {isLoading ? 'Updating...' : 'Update Password'}
              </button>
            </Form>
          </Formik>
        </div>
      </div>

      {/* ---------------- My Bills (members only) ---------------- */}
      {!isAdmin && (
        <>
          {billsError && <ErrorBox message={billsMessage} />}

          <div className="flat-box overflow-hidden">
            <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <span className="font-bold text-xs text-slate-800">My Bills ({bills.length})</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Invoice #</th>
                    <th className="px-4 py-2">Items</th>
                    <th className="px-4 py-2">Amount</th>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {billsLoading && bills.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                    </tr>
                  )}
                  {!billsLoading && bills.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                    </tr>
                  )}

                  {bills.map((bill) => (
                    <tr key={bill._id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                      <td className="px-4 py-2 text-slate-600">{formatItems(bill.items)}</td>
                      <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                      <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
                      <td className="px-4 py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {bill.isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default Profile;
```

- [ ] **Step 5.3: Route `/profile` for members and admins**

In `client/src/App.jsx`:

Replace the file's header comment line:
```js
//   Member -> member pages (*Member.jsx)
//   Admin  -> admin pages  (*Admin.jsx)
```
with:
```js
//   Member -> member pages (*Member.jsx)
//   Admin  -> admin pages  (*Admin.jsx)
//   Both   -> the shared Profile page
```

Replace:
```js
import ProfileMember from './pages/ProfileMember';
import AccessDeniedMember from './pages/AccessDeniedMember';
```
with:
```js
import AccessDeniedMember from './pages/AccessDeniedMember';

// Shared page (members and admins)
import Profile from './pages/Profile';
```

Replace:
```js
    <Route path="/profile" element={<ProfileMember />} />
```
with:
```js
    <Route path="/profile" element={<Profile />} />
```

and in `adminRoutes`, replace:
```js
    <Route path="/admin/records" element={<RecordsAdmin />} />
```
with:
```js
    <Route path="/admin/records" element={<RecordsAdmin />} />
    <Route path="/profile" element={<Profile />} />
```

- [ ] **Step 5.4: Lint and build**

```bash
(cd client && npm run lint && npm run build)
```
Expected: no lint errors; build ends with `✓ built in ...`.

- [ ] **Step 5.5: Commit**

```bash
git add client/src/pages/Profile.jsx client/src/App.jsx
git commit -m "feat(client): shared Profile page with Edit Profile and picture upload

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Avatars in the headers and the Users table

**Files:** Modify `client/src/components/Header.jsx`, `client/src/pages/UsersAdmin.jsx`

- [ ] **Step 6.1: Header imports**

In `client/src/components/Header.jsx`, replace:
```js
  FaBolt, FaShieldAlt, FaSignOutAlt, FaSignInAlt, FaShoppingCart, FaRegUser, FaUserPlus
} from 'react-icons/fa';
```
with:
```js
  FaBolt, FaShieldAlt, FaSignOutAlt, FaSignInAlt, FaShoppingCart, FaUserPlus
} from 'react-icons/fa';
```
and below `import { logout } from '../features/UserSlice';` add:
```js
import Avatar from './Avatar';
```

- [ ] **Step 6.2: Admin header — name chip links to the profile**

Replace:
```jsx
          {/* ---------------- User name + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <span className="border border-amber-600/40 text-amber-300 text-xs px-2.5 py-1 rounded-md font-semibold">
              {user.name || user.username}
            </span>
```
with:
```jsx
          {/* ---------------- Avatar + name (links to the profile) + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <Link
              to="/profile"
              title="My profile"
              className="border border-amber-600/40 hover:bg-slate-800 text-amber-300 text-xs pl-1 pr-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Avatar user={user} size={20} />
              <span className="truncate max-w-[120px]">{user.name || user.username}</span>
            </Link>
```

- [ ] **Step 6.3: Member header — avatar instead of the user icon**

Replace:
```jsx
            <Link to="/profile" className="bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-800 text-xs font-semibold max-w-[120px] inline-flex items-center gap-1.5 transition-colors">
              <FaRegUser className="shrink-0" />
```
with:
```jsx
            <Link to="/profile" title="My profile" className="bg-slate-100 hover:bg-slate-200 pl-1 pr-2 py-1 rounded text-slate-800 text-xs font-semibold max-w-[140px] inline-flex items-center gap-1.5 transition-colors">
              <Avatar user={user} size={20} />
```

- [ ] **Step 6.4: Users table — avatar next to each username**

In `client/src/pages/UsersAdmin.jsx`, below `import ErrorBox from '../components/ErrorBox';` add:
```js
import Avatar from '../components/Avatar';
```
and replace:
```jsx
                  <td className="px-4 py-2 font-medium">{user.username}</td>
```
with:
```jsx
                  <td className="px-4 py-2 font-medium">
                    <span className="inline-flex items-center gap-2">
                      <Avatar user={user} size={24} />{user.username}
                    </span>
                  </td>
```

- [ ] **Step 6.5: Lint and build**

```bash
(cd client && npm run lint && npm run build)
```
Expected: no lint errors; build succeeds.

- [ ] **Step 6.6: Commit**

```bash
git add client/src/components/Header.jsx client/src/pages/UsersAdmin.jsx
git commit -m "feat(client): avatars in both headers and the Users table

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: README

**Files:** Modify `README.md`

- [ ] **Step 7.1: Features**

Replace:
```md
- **Authentication:** login (username or email), registration, password reset message, password change.
```
with:
```md
- **Authentication:** login (username or email), registration, password reset message, password change.
- **Edit Profile:** every user (members and admins) can change their username, name, email, phone and
  profile picture. A new username or email needs the current password. The picture is shrunk to
  200×200 in the browser and stored in MongoDB.
```

- [ ] **Step 7.2: Structure**

Replace:
```
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox
  src/pages/            One file per screen (*Member.jsx, *Admin.jsx, Login, Register, ...)
```
with:
```
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox, Avatar
  src/pages/            One file per screen (*Member.jsx, *Admin.jsx, Login, Register, Profile, ...)
```
and replace:
```
  src/utils/format.js   Helpers for dates, invoice numbers and bill item lists
```
with:
```
  src/utils/format.js   Helpers for dates, invoice numbers and bill item lists
  src/utils/image.js    Shrinks a chosen profile picture before it is uploaded
```

- [ ] **Step 7.3: Commit**

```bash
git add README.md
git commit -m "docs: README covers Edit Profile

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Browser check (member and admin)

No code changes unless a check fails (then fix, re-run, and commit the fix).

- [ ] **Step 8.1:** Start `fitpulse-server` and `fitpulse-client`. Clear `localStorage` (old sessions have no `picture`), sign in as `alexsmith` / `password123`.

- [ ] **Step 8.2: Upload a picture.** Open Profile → **Edit**. The in-app browser cannot open a file dialog, so set a file on the hidden input with this script (a 400×300 red/blue PNG):
```js
const canvas = document.createElement('canvas');
canvas.width = 400; canvas.height = 300;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#e11d48'; ctx.fillRect(0, 0, 400, 300);
ctx.fillStyle = '#2563eb'; ctx.fillRect(150, 100, 100, 100);
const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
const input = document.querySelector('input[type=file]');
const dt = new DataTransfer();
dt.items.add(new File([blob], 'me.png', { type: 'image/png' }));
input.files = dt.files;
input.dispatchEvent(new Event('change', { bubbles: true }));
```
Expected: the 64px preview shows a red square with a blue centre; **Remove** appears. Click **Save** → toast "Profile updated", view mode shows the picture, the header chip shows it too, and `JSON.parse(localStorage.fp_user).picture` starts with `data:image/jpeg` and is under 20,000 characters.

- [ ] **Step 8.3: Not an image.** Edit → set a `text/plain` File the same way → "Choose an image file" under the picture; the preview is unchanged. Cancel.

- [ ] **Step 8.4: Username rules.** Edit → change Username to `alex2` → a **Current Password** field appears. Save with it empty → "Enter your current password to change your username or email" under the field. Type `wrong1` → Save → red box "Current password is incorrect" **only** in the Edit Profile card (not in Change Password). Type `password123` → Save → the details show `alex2`.

- [ ] **Step 8.5: Change Password errors stay in their card.** In Change Password, enter a wrong current password and a valid new one → the red box appears only in that card.

- [ ] **Step 8.6: Sign in with the new username.** Sign out, sign in as `alex2` / `password123` → the header shows the picture.

- [ ] **Step 8.7: Admin.** Sign out, sign in as `admin` / `admin123`. The admin header chip links to `/profile`; the page has no "My Bills". Edit → upload a picture → Save → the chip shows it. Open **Users** → `alex2` and `admin` show their pictures; the others show letters.

- [ ] **Step 8.8: Console.** No errors in the browser console.

- [ ] **Step 8.9: Restore the starter data**

```bash
(cd server && npm run seed:reset)
```
Then clear `localStorage` in the browser (every `_id` changed).
