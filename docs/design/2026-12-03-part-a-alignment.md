# Part A — Align FitPulse with the lecturer's project structure

Date: 2026-12-03
Branch: `refactor/align-structure`
Status: Approved design, not yet implemented

## 1. Goal

Restructure FitPulse so its backend and frontend follow the same patterns as the
lecturer's reference project (PostIT), while keeping the parts of FitPulse that
are stronger or that the handbook needs for marking and deployment.

Part A adds **no new features**. Everything that works today must still work
afterwards. It is the first of four parts:

| Part | Scope |
|---|---|
| **A** | Align structure with the lecturer's project (this document) |
| B | Full CRUD on every collection, server-side validation and business logic, ≥5 documents per collection with Text/Number/Boolean/Date fields |
| C | Edit Profile (username, email, password, profile picture) |
| D | Live location with Google Maps |

## 2. What we copy and what we keep

**Copy from the lecturer (style choices):**
- One Redux slice per collection, with `isLoading / isSuccess / isError / message` and a reset reducer
- Each page loads its own data in `useEffect`
- MongoDB `_id` instead of custom ids
- Formik + Yup, with schemas in a `validations/` folder
- `react-icons` for icons
- PascalCase file names; models named `UserModel` etc. with explicit collection names

**Keep from FitPulse (stronger, or needed for marking and deployment):**
- REST routes under `/api/...` with GET / POST / PUT / DELETE (the handbook asks for REST endpoints)
- Secrets in `server/.env`, never hard-coded (the lecturer hard-codes his connection string)
- Proper HTTP status codes (400 / 401 / 404 / 500) instead of `res.send(error)` with status 200
- Login and register never send the password hash back to the browser
- `axios.defaults.baseURL` from `VITE_API_URL`, plus the Vite `/api` proxy (needed for Docker and deployment)
- Session kept after a page refresh (localStorage)
- Tailwind CSS for styling, now installed properly through npm

## 3. Backend

### 3.1 Models

Rename the model files and their exports to match the lecturer's convention, and
pass the collection name explicitly:

| Old file | New file | Export | Collection |
|---|---|---|---|
| `models/User.js` | `models/Users.js` | `UserModel` | `Users` |
| `models/Workout.js` | `models/Workouts.js` | `WorkoutModel` | `Workouts` |
| `models/Tshirt.js` | `models/Tshirts.js` | `TshirtModel` | `Tshirts` |
| `models/Record.js` | `models/Records.js` | `RecordModel` | `Records` |
| `models/Bill.js` | `models/Bills.js` | `BillModel` | `Bills` |

Field changes:
- Remove the custom `id` field from every model. MongoDB's `_id` is the only identifier.
- `Records.userId` becomes `{ type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true }`.
  Remove `Records.name` and `Records.userEmail`. The member's name and email are read
  through `.populate('userId', 'username name email')`.
- `Bills` gains `userId` (an ObjectId referencing `Users`, required). It keeps `customerName`
  and `email` as a snapshot of the buyer's details at the time of purchase, because an
  invoice should not change when the user later edits their profile.

**Why link by `userId` and not by email:** Part C lets a user change their email.
With email links, an email change would cut the user off from their own
bills and records. A link by `_id` never changes.

### 3.2 Routes (`server/index.js`)

The route list and URLs stay the same. The changes are:
- Delete the `newId()` helper.
- The existing `PUT /api/workouts/:id`, `PUT /api/tshirts/:id` and `DELETE` routes for workouts,
  t-shirts and records use `findByIdAndUpdate` / `findByIdAndDelete` with the MongoDB `_id` from
  the URL. (Records get a `PUT` route in Part B.)
- `GET /api/records` and `GET /api/records?userId=...` populate the user's `username`, `name` and `email`.
- `GET /api/bills` filters with `?userId=...` instead of `?email=...`.
- `POST /api/bills` stores `userId` together with the snapshot fields.
- Login and register responses return `{ _id, username, name, email, phone, role }`.
- Password minimum length goes from 4 to 6 in `/api/auth/register`, `/api/auth/change-password`
  and `POST /api/users`, so the server and the Yup schemas enforce the same rule.
- The `dns.setServers(['8.8.8.8', '8.8.4.4'])` line stays, with a comment explaining that some
  networks cannot resolve `mongodb+srv://` addresses without it.

### 3.3 Seed data (`server/seedData.js`)

- Insert the users first. Records and bills are then built from the inserted users' real `_id`s.
- The admin seed password changes from `admin` to `admin123`, because the new 6-character
  minimum would block a 5-character password at the login form.
- Document counts stay as they are; Part B raises them to at least 5 per collection.
- Seeding still runs only when a collection is empty.

### 3.4 Configuration

- `server/.env.example`: `PORT=3003`, matching the README, `client/.env.example` and the Vite proxy.
- Development database: a new database name on Atlas, e.g. `.../fitpulse?...`. It starts
  empty, so the seed fills it with the new structure. The old database is not touched.

## 4. Frontend structure and styling

### 4.1 Folders and file names

```
client/src/
  components/   Header, Footer, CartDrawer, ToastContainer
  pages/        Home, Login, Register, ResetPassword,
                CalculatorsMember, StoreMember, WorkoutsMember, ProfileMember, AccessDeniedMember,
                DashboardAdmin, BillsAdmin, UsersAdmin, WorkoutsAdmin, TshirtsAdmin, RecordsAdmin
  features/     UserSlice, WorkoutSlice, TshirtSlice, RecordSlice, BillSlice, CartSlice, ToastSlice
  validations/  LoginValidation, RegisterValidation, ResetPasswordValidation, ChangePasswordValidation
```

Every page file is renamed from kebab-case to PascalCase (`calculators-member.jsx` →
`CalculatorsMember.jsx`). Windows ignores letter case in file names, so each rename is done in
two `git mv` steps (via a temporary name) so git records it.

### 4.2 Tailwind through npm

- Install `tailwindcss` and `@tailwindcss/vite`, and add the plugin to `vite.config.js`.
- `index.css` starts with `@import "tailwindcss";` and keeps the `.flat-box`, `.flat-btn` and
  `.flat-input` classes.
- Remove the Tailwind CDN `<script>` and the duplicate `<style>` block from `index.html`.
- `Home.jsx` currently builds class names such as `` `bg-${color}-50` ``. The npm build cannot
  see names assembled at runtime, so they are replaced with complete class names written out in
  the code (e.g. `bg-emerald-50 text-emerald-700`).
- The visual design (colours, spacing, layout) does not change.

### 4.3 Icons

Replace every Font Awesome `<i className="fa-...">` with the matching `react-icons` component
(e.g. `FaDumbbell`, `FaShirt`, `FaCartShopping`), and remove the Font Awesome CDN link from
`index.html`.

### 4.4 Clean-up

- Uninstall `reactstrap` and `bootstrap` (not used, since we keep Tailwind).
- Keep `formik`, `yup` and `react-icons` (used from Part A onwards).
- Delete `fitpulse_health_fitness_platform_v2.html` from the repository root.

## 5. Redux

### 5.1 Store

```js
configureStore({ reducer: { user, workout, tshirt, record, bill, cart, toast } })
```

`FitnessSlice.js` is deleted.

### 5.2 Slice shape

Each data slice follows the lecturer's `PostSlice`:

```js
initialState = { workouts: [], isLoading: false, isSuccess: false, isError: false, message: '' }
```

| Slice | Thunks | Notes |
|---|---|---|
| `UserSlice` | `login`, `register`, `resetPassword`, `changePassword`, `getUsers`, `addUser` | Holds `user` (the signed-in person) and `users` (admin list). Reducers `logout` and `resetStatus`. |
| `WorkoutSlice` | `getWorkouts`, `addWorkout`, `updateWorkout`, `deleteWorkout` | `resetWorkoutStatus` |
| `TshirtSlice` | `getTshirts`, `addTshirt`, `updateTshirt`, `deleteTshirt` | `resetTshirtStatus` |
| `RecordSlice` | `getRecords(userId?)`, `addRecord`, `deleteRecord` | `resetRecordStatus`. Part B adds update. |
| `BillSlice` | `getBills(userId?)` | Also handles `checkout.fulfilled` to add the new bill to the list. |
| `CartSlice` | `checkout` | Unchanged apart from sending `userId` with the bill. |
| `ToastSlice` | none | `addToast`, `removeToast` (moved out of FitnessSlice) |

- The status flag is spelled `isSuccess`; the lecturer's typo `isSucess` is not copied.
- Every data slice handles `logout` by returning its initial state, so no data leaks to the
  next person who signs in on the same browser.
- Thunks use `rejectWithValue(err.response?.data?.message || err.message)`, as now.

### 5.3 Data loading

- `App.jsx` no longer dispatches `fetchData` on sign-in.
- Each page dispatches its own `get...` thunk in `useEffect` when it opens, e.g.
  `WorkoutsMember` → `getWorkouts()`, `CalculatorsMember` → `getRecords(user._id)`,
  `ProfileMember` → `getBills(user._id)`.
- `DashboardAdmin` dispatches every `get...` thunk on mount to show its counts.
- While `isLoading` is true and the list is empty, the page shows "Loading…".
  When `isError` is true, the page shows a red error box with `message`.
- Lists, the cart and update/delete calls use `_id` (React `key`s, `addToCart`, etc.).
- The localStorage keys change (`fp_current_session_user` → `fp_user`, `fp_cart_data` → `fp_cart`),
  so a browser that still holds an old-format session or cart (with custom ids) simply starts
  signed out with an empty cart instead of crashing.

## 6. Forms and validation

### 6.1 Yup schemas (`client/src/validations/`)

| File | Rules |
|---|---|
| `LoginValidation.js` | `username` (username or email) required; `password` required, min 6 |
| `RegisterValidation.js` | `username` required, min 3; `email` required, valid; `phone` required; `password` required, min 6; `repassword` must equal `password` |
| `ResetPasswordValidation.js` | `email` required, valid |
| `ChangePasswordValidation.js` | `currentPassword` required; `newPassword` required, min 6; `confirmPassword` must equal `newPassword` |

### 6.2 Formik

- `Login`, `Register`, `ResetPassword` and the change-password form in `ProfileMember` use
  `<Formik>`, `<Form>`, `<Field>` and `<ErrorMessage>`, styled with the existing Tailwind classes.
- Each field shows its own error message underneath it in red.
- Errors returned by the server (wrong password, email already registered) come from the slice's
  `message` and show in the red box at the top of the form, as now.

### 6.3 Unchanged forms

The admin add/edit forms and the calculators keep plain `useState`, like the lecturer's
edit-post modal. Part B adds server-side validation for them. Part C's Edit Profile form will use
Formik + Yup from the start.

The one change: the **Records admin form** picks the member from a dropdown of users
(`<select>` filled from `state.user.users`), because an ObjectId cannot be typed by hand.

## 7. Verification

Part A is done when all of these pass:

1. **Client build:** `npm run build` and `npm run lint` succeed in `client/`.
2. **Server:** with `server/.env` pointing at the new Atlas database, the server starts, logs that
   it seeded the collections, and every route responds correctly when called directly:
   list each collection; log in as admin and as a member; add, edit and delete a workout and a
   t-shirt; add and delete a record; create a bill through checkout; change a password.
3. **Browser click-through:** as a member and as admin, every page loads its data. All existing
   add/edit/delete actions work, checkout creates a bill visible in the profile and admin
   invoices, password change works, and signing out then in as someone else shows none of the
   previous user's data.
4. **Out of scope:** the four automated React tests the handbook requires are a later, separate step.

## 8. Git workflow

- Work happens on `refactor/align-structure`, branched from `main`. Nothing is pushed without
  the user's go-ahead.
- Small commits, one per step, under the user's own git identity. Each commit message ends with
  a `Co-Authored-By: Claude` line, which matches the handbook's AI-declaration requirement.
