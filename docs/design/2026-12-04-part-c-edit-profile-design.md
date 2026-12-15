# Part C — Edit Profile (username, email, name, phone, profile picture)

Date: 2026-12-04
Branch: `feature/part-c-edit-profile` (cut from `feature/part-b-crud`, because Parts A and B are not merged yet)
Status: Approved design, not yet implemented

## 1. Goal

Let every signed-in person (Member, Trainer and Admin) edit their own profile: username, full name,
email, phone and a profile picture. Changing the password keeps its own form and route.

Decisions taken with the team:
- **Picture:** the person uploads an image file. The browser shrinks it to a 200×200 JPEG and the
  server stores it in the user's MongoDB document (no extra packages, survives Docker and deployment).
- **Who:** members and admins share the same profile page.
- **Security rule:** a new username or email is only saved with the correct current password.
  Name, phone and picture save without it.
- **Structure:** edit in place on `/profile`, saved by a new route `PUT /api/profile/:id`.
  The existing `/api/auth/change-password` route is unchanged.

Out of scope: login tokens / auth middleware (the whole app, like the lecturer's project, trusts the
id it is sent), Google Maps (Part D), navbar search, About page, React tests, Docker, deployment.

## 2. Server

### 2.1 Users model (`server/models/Users.js`)

New field:

| Field | Type | Rules |
|---|---|---|
| picture | String | default `''`; must be `''` or start with `data:image/`, and be at most `MAX_PICTURE_LENGTH` (100,000) characters. Message: "Picture must be an image smaller than 100 KB" |

The starter users keep an empty picture, so the seed data does not change.

### 2.2 `server/index.js`

- `app.use(express.json({ limit: '200kb' }))`: Express's default 100 KB body limit is too small for
  the largest picture the model allows. A normal resized picture is about 20 KB.
- `publicUser` also returns `picture`, so login, register and every user update send it to the browser.
- New constant `PROFILE_FIELDS = ['username', 'name', 'email', 'phone', 'picture']`.
  There is no `role` in it, so nobody can promote themselves.
- New helper `isChanged(newValue, oldValue)`: true when a value was sent and differs from the saved one
  (trimmed, ignoring case, because login also ignores case).

### 2.3 New route: `PUT /api/profile/:id`

Body: any of `username, name, email, phone, picture`, plus `currentPassword` when needed.

1. Find the user by id → `404 "User not found"` (a malformed id → `400 "Invalid id"` from `sendError`).
2. `changes = pickFields(req.body, PROFILE_FIELDS)` — fields that were not sent keep their old value.
3. If `isChanged(changes.username, user.username)` or `isChanged(changes.email, user.email)`:
   - no `currentPassword` → `400 "Enter your current password to change your username or email"`
   - wrong password → `401 "Current password is incorrect"`
   - another user already has the new username or email (case-insensitive, same check as Register)
     → `400 "Username or email is already taken"`
4. `user.set(changes)` then `user.save()`, so the model rules run (username ≥ 3 characters,
   valid email, picture rule). A broken rule → `400` with the rule's message via `sendError`.
5. Respond with `publicUser(user)`.

## 3. Client

### 3.1 New files

- `components/Avatar.jsx` — `Avatar({ user, size = 32 })`: the picture in a circle, or the first letter
  of the name (or username) on a grey circle when there is no picture.
- `utils/image.js` — `resizeImage(file)` returns a Promise with a data URL:
  rejects with "Choose an image file" for anything that is not an image; otherwise draws the centre
  square of the image on a white 200×200 canvas and returns `canvas.toDataURL('image/jpeg', 0.8)`.
- `validations/ProfileValidation.js` — `getProfileValidation(user)` returns a Yup schema:
  username required, min 3; email required, valid; name and phone optional;
  `currentPassword` required only when the username or email differs from the saved one
  (trimmed, ignoring case — the same test as the server's `isChanged`)
  ("Enter your current password to change your username or email").

### 3.2 `features/UserSlice.js`

- New thunk `updateProfile({ _id, ...changes })` → `PUT /api/profile/:id`.
- `updateProfile.fulfilled` and `updateUser.fulfilled` share one reducer: replace the person in
  `users` (if loaded) and, when it is the signed-in person, update `user` and `localStorage`
  (so the header shows the new name and picture straight away).

### 3.3 Profile page

- `pages/ProfileMember.jsx` is renamed `pages/Profile.jsx` (shared by members and admins, like `Login.jsx`).
- `App.jsx`: `/profile` is added to the admin routes too.
- **Account Details card**
  - View mode: large avatar, the details list, and an **Edit** button in the card header.
  - Edit mode (Formik + `getProfileValidation(user)`):
    picture preview with **Choose picture** (file input, `accept="image/*"`) and **Remove**;
    username, full name, email, phone;
    **Current password** — shown only when the username or email has been changed;
    **Cancel** and **Save**.
  - Save success → back to view mode + toast "Profile updated".
- **Change Password card** — unchanged form, but its server error is now kept in the page's own state.
- **Errors per card:** each card shows only its own server error (local state set from the rejected
  thunk), instead of both cards reading the slice's shared `isError`.
- **My Bills** — hidden for admins (they do not buy t-shirts); its `getBills` call is skipped for them.

### 3.4 Other pages

- `Header.jsx`: member header — the small user icon becomes `<Avatar size={20} />`;
  admin header — the name chip becomes a link to `/profile` with the avatar.
- `UsersAdmin.jsx`: a small avatar next to each username.
- `README.md`: Edit Profile feature, the new files.

## 4. Errors

| Where | What the person sees |
|---|---|
| Typing in the form | Yup messages under each field |
| A file that is not an image | "Choose an image file" under the picture |
| Server rule broken / name taken / password missing | 400 message in the Account Details card |
| Wrong current password | 401 "Current password is incorrect" in that card |
| Unknown user | 404 "User not found" |

## 5. Testing

- **API (curl):** name + phone save without a password; new username without a password → 400;
  wrong password → 401; right password → 200 and login with the new username works;
  username taken (different capital letters) → 400; bad email → 400; picture that is not an image → 400;
  picture over 100,000 characters → 400; remove picture (`''`) → 200; unknown id → 404;
  malformed id → 400; `role` in the body is ignored.
- **Browser:** as a member and as an admin — upload a picture and see it in the header, profile and the
  Users table; change the username, sign out and sign in with the new one; each card shows only its own
  errors; no console errors.
- `npm run build` and `npm run lint` pass; `npm run seed:reset` afterwards.
