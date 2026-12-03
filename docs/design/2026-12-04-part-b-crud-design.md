# Part B — Full CRUD, server-side validation and business logic

Date: 2026-12-04
Branch: `feature/part-b-crud` (cut from `refactor/align-structure`, because Part A is not merged yet)
Status: Approved design, not yet implemented

## 1. Goal

Make every collection fully manageable (Create, Read, Update, Delete), move all validation
and calculations to the server, and meet the handbook's database rules. Also add two of the
handbook's required UI controls that fit naturally here: a **Radio** group and a **Date-picker**.

Handbook items this part covers:
- "Server-side validation and business logic (calculations/processing) must happen before data
  is stored or updated. Client-side checks alone are not sufficient."
- "MongoDB: at least 3 collections, each with ≥5 documents, using Text, Number, Boolean and Date
  types (the login/user collection does not count toward this)."
- "Build your Express/Node.js API with full CRUD operations."
- Frontend controls: Radio and Date-picker.

Out of scope (later parts): navbar search, Edit Profile (Part C), Google Maps (Part D), About page,
automated tests, Docker, deployment.

## 2. Data model

Every model keeps `{ timestamps: true }`, so each document also has `createdAt` / `updatedAt` Dates.

### 2.1 Workouts (6 starter documents)

| Field | Type | Rules |
|---|---|---|
| title | String | required, trimmed, max 80 |
| category | String | enum Upper Body / Lower Body / Cardio |
| difficulty | String | enum Easy / Medium / Hard |
| exercises | String | required |
| **durationMins** | Number | required, whole number, 5–180 (replaces the text field `duration`) |
| **needsEquipment** | Boolean | default false |

### 2.2 Tshirts (6 starter documents)

| Field | Type | Rules |
|---|---|---|
| title | String | required, trimmed |
| price | Number | required, ≥ 0 |
| stock | Number | required, whole number, ≥ 0 |
| color, image, desc | String | image required |
| **isAvailable** | Boolean | default true; unavailable shirts are hidden from the store |
| **releaseDate** | Date | default now; the store shows a "New" badge for 30 days after it |

### 2.3 Records (6 starter documents)

| Field | Type | Rules |
|---|---|---|
| userId | ObjectId → Users | required |
| **date** | Date | required, default now, cannot be in the future (one day of slack, because a Date-picker's `YYYY-MM-DD` is read as midnight UTC and Oman is UTC+4) |
| height | Number | 50–250 (cm) |
| weight | Number | 20–300 (kg) |
| **age** | Number | whole number, 10–100 |
| **gender** | String | enum male / female |
| **goal** | String | enum lose / maintain / gain |
| **activity** | String | enum low / moderate / high |
| **fatLossFocus** | Boolean | default false |
| bmi, calories, steps | Number | **calculated by the server**, never taken from the request |

### 2.4 Bills (6 starter documents)

| Field | Type | Rules |
|---|---|---|
| userId | ObjectId → Users | required |
| customerName, email | String | copied from the user **by the server** at checkout |
| **items** | Array of `{ tshirtId (ObjectId → Tshirts), title, price, qty }` | at least one item; qty whole number 1–10 |
| **subtotal, tax, total** | Number | calculated by the server |
| **isPaid** | Boolean | default true (replaces the text field `status`) |
| **date** | Date | default now (replaces the text date) |

### 2.5 Users (not counted by the handbook; 5 starter documents)

Same fields as now. New rules: username trimmed and at least 3 characters; email trimmed,
lower-case and must look like an email. Two more starter members are added.

### 2.6 Starter data and reset

`server/seedData.js` holds 5 users, 6 workouts, 6 t-shirts, 6 records and 6 bills. Records and
bills point to real user `_id`s, and bill items to real t-shirt `_id`s. Their computed numbers
come from `calculations.js`, so seeded documents follow the same rules as new ones.

New `server/resetDb.js` plus the script `"seed:reset": "node resetDb.js"`: it connects, empties the
five FitPulse collections, runs the seed, prints the counts and disconnects. It is used once now
(the field types changed) and can be reused to get clean data before the demo.

## 3. Server

### 3.1 Business logic — `server/calculations.js` (new)

| Function | Rule |
|---|---|
| `calcBmi(height, weight)` | weight ÷ (height in m)², 1 decimal place |
| `calcCalories({ weight, height, age, gender, goal })` | BMR = 10·w + 6.25·h − 5·age + (male ? 5 : −161); calories = round(BMR × 1.4) + (lose −400 / maintain 0 / gain +350) |
| `calcSteps({ activity, fatLossFocus })` | low 7000 / moderate 10000 / high 13000, plus 2000 if fatLossFocus |
| `calcBillTotals(items)` | subtotal = Σ price × qty; tax = 5 %; total = subtotal + tax; all rounded to 2 decimals |

### 3.2 Validation and errors

- The rules in section 2 live in the Mongoose schemas, each with a readable message
  (e.g. `min: [0, 'Price cannot be negative']`).
- Every update uses `{ returnDocument: 'after', runValidators: true }`, so edits obey the same rules.
- One helper in `index.js`, used by every `catch`:

  | Error | Response |
  |---|---|
  | `ValidationError` | 400 + the first rule message |
  | `CastError` (bad id or bad number) | 400 `Invalid <field>` |
  | duplicate key (`code 11000`) | 400 `<field> already exists` |
  | anything else | 500 + message |

- Update and delete routes return **404** when the document does not exist.

### 3.3 Routes

| Collection | Create | Read | Update | Delete |
|---|---|---|---|---|
| Users | `POST /api/users`, `POST /api/auth/register` | `GET /api/users` | **`PUT /api/users/:id`** — name, email, phone, role (no password) | **`DELETE /api/users/:id`** — also deletes the user's records; keeps their bills; refuses to delete the last Admin |
| Workouts | `POST` | `GET` | `PUT` (rules) | `DELETE` (404) |
| Tshirts | `POST` | `GET` | `PUT` (rules) | `DELETE` (404) |
| Records | `POST` — server computes bmi, calories, steps | `GET` (`?userId=`) | **`PUT /api/records/:id`** — recomputes | `DELETE` (404) |
| Bills | `POST` — checkout (3.4) | `GET` (`?userId=`) | **`PUT /api/bills/:id`** — only `isPaid` | **`DELETE /api/bills/:id`** |

Bill items and totals are never edited (an invoice does not change). Deleting a bill removes the
invoice only; it does not put stock back.

### 3.4 Checkout — `POST /api/bills`

Request body: `{ userId, items: [{ tshirtId, qty }] }`. Prices and totals from the browser are ignored.

1. Find the user (404 if missing); take `customerName` and `email` from the database.
2. Reject an empty cart (400). For each item: qty must be a whole number 1–10; the t-shirt must
   exist and be available; stock must cover the quantity — otherwise 400, e.g.
   `Only 2 left of Navy Blue Quick-Dry Training Tee`.
3. Build the bill items from the database (title, price) and compute totals with `calcBillTotals`.
4. Reduce each t-shirt's stock by its quantity, then create the bill.

Each stock update only applies while enough stock is left (`{ _id, stock: { $gte: qty } }` with
`$inc: { stock: -qty }`), so two buyers cannot push stock below zero.

Known limitation: these steps are not wrapped in a MongoDB transaction; if the server crashed after
reducing stock but before saving the bill, the stock would stay reduced without a bill. Acceptable
for this project's scale.

## 4. Client

### 4.1 Slices

| Slice | New thunks |
|---|---|
| `UserSlice` | `updateUser({ _id, ...fields })`, `deleteUser(id)` |
| `RecordSlice` | `updateRecord({ _id, ...fields })` |
| `BillSlice` | `updateBill({ _id, isPaid })`, `deleteBill(id)` |

All follow the Part A pattern (status flags, `rejectWithValue`, list updated on success).
`CartSlice.checkout` sends `{ userId, items: [{ tshirtId, qty }] }`.

### 4.2 Pages

| Page | Changes |
|---|---|
| UsersAdmin | Edit (name, email, phone, role) and Delete with confirm; no Delete on your own row |
| WorkoutsAdmin | Duration (minutes) number input, Needs equipment checkbox; both shown in the table |
| WorkoutsMember | "N mins" from `durationMins`; "Equipment" tag when needed |
| TshirtsAdmin | Available in store checkbox, Release date **Date-picker**; table shows stock, availability, release date |
| StoreMember | Hides unavailable shirts; "N left" on each card; "New" badge within 30 days of release; Add to Cart disabled when out of stock or the cart already holds all of it |
| CartDrawer | Checkout sends ids and quantities only; toast shows the server's total or its error |
| CalculatorsMember | Gender as **Radio** buttons; Measurement date **Date-picker** (default today, no future dates); Save sends the inputs; the live preview stays (same formulas on screen) |
| RecordsAdmin | Edit and Delete; Add/Edit form has member dropdown, **Date-picker**, height, weight, age, gender **Radio**, goal, activity, fat-loss checkbox |
| BillsAdmin | Read-only badge removed; Mark paid / Mark pending button; Delete with confirm; items shown as "Title ×qty, …" |
| ProfileMember | Bills show the item list and Paid / Pending from `isPaid` |

### 4.3 Dates

- Date-picker values use `YYYY-MM-DD`; values from the database are cut with `.slice(0, 10)`.
- Tables show dates with `new Date(value).toLocaleDateString()`.

## 5. Verification

1. `npm run seed:reset` prints Users 5, Workouts 6, Tshirts 6, Records 6, Bills 6.
2. curl checks, at least: every new route works; a broken rule gives 400 with its message
   (negative price, 0-minute workout, future record date, bad email); a bad id gives 400; a
   missing id gives 404; the last Admin cannot be deleted; deleting a user removes their records
   but not their bills; checkout ignores a fake total, rejects too little stock, and reduces stock.
3. `npm run build` and `npm run lint` pass in `client/`.
4. Browser click-through of every changed page as member and admin.

## 6. Git

Small commits on `feature/part-b-crud` under the user's identity, each ending with the
`Co-Authored-By: Claude` line. Nothing is pushed without the user's go-ahead.
