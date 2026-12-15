# Part D — Live Location Delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At checkout a member chooses pickup (free) or delivery to their live location, shown on a Google Map; the server measures the distance to the shop, charges a delivery fee and saves both on the bill. This is the handbook's Location-Based Service.

**Architecture:** A `Location` sub-schema (lat/lng rules) is used by a new one-document `Shop` model and by new delivery fields on `Bills`. `calculations.js` gains the Haversine distance and the fee. New routes read and set the shop, give a delivery quote, and checkout recalculates everything itself. On the client, `location.js` wraps the browser Geolocation API and builds keyless Google Maps URLs, a `useLiveLocation` hook follows the device with `watchPosition`, and `MapEmbed` shows a pin. The cart, admin dashboard, invoices and profile use them.

**Tech Stack:** Node 26, Express 5.3, Mongoose 9.11 · React 19, Redux Toolkit 2.13, Tailwind 4, react-icons · browser Geolocation API · Google Maps keyless embed and directions URLs.

**Spec:** `docs/design/2026-12-04-part-d-live-location-design.md`

---

## Ground rules

- Git Bash, from the repo root `fit-web-fullstack_c_2026/`, on branch `feature/part-d-live-location`.
- Use `npm exec` / `npm run`, never `npx` (a broken old `npx` exists on this PC).
- Never open or print `server/.env`.
- The server and client run in the browser pane (`fitpulse-server`, `fitpulse-client` in `Final Project/.claude/launch.json`). After changing server code, restart `fitpulse-server`. If its log says "Database connection error", restart it again (if Atlas says the IP is not whitelisted, ask the user to add their current IP in Atlas Network Access).
- **No coordinates in app code or seed data.** Test coordinates appear only in the check commands below and in the browser test script.
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Starter accounts: `admin`/`admin123`; `alexsmith`, `sarajones` (Trainer), `omarali`, `lailasaid` — all `password123`.
- Starter shirt used in the checks: **Black Performance Training Shirt**, $24, stock 30 (after `npm run seed:reset`).

Shell helpers used by the curl checks (paste once per terminal):
```bash
API=http://localhost:3003/api
j() { node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log($1)"; }
send() { curl -s -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
status() { curl -s -o /dev/null -w '%{http_code}' -X "$1" "$API/$2" -H "Content-Type: application/json" ${3:+-d "$3"}; }
id_of() { send GET "$1" | j "d.find((x) => x.$2 === '$3')._id"; }
```

Test values (only in checks): shop at `lat 10, lng 20`; near member at `10.03, 20` (3.3 km → fee $2.65); far member at `10.5, 20` (55.6 km → refused).

## File map

| File | Task | Responsibility |
|---|---|---|
| `server/calculations.js` | 1 | `calcDistanceKm`, `calcDeliveryFee`, delivery constants, `calcBillTotals(items, deliveryFee)` |
| `server/models/Location.js` (new) | 2 | lat/lng sub-schema with range rules |
| `server/models/Shop.js` (new) | 2 | The one shop document: location, accuracy, timestamps |
| `server/models/Bills.js` | 2 | `deliveryMethod`, `location`, `distanceKm`, `deliveryFee` |
| `server/index.js` | 3 | `isValidLocation`, `deliveryQuote`, `GET/PUT /api/shop`, `POST /api/delivery-quote`, delivery at checkout |
| `client/src/utils/location.js` (new) | 4 | Error messages, one reading, map and directions URLs |
| `client/src/utils/useLiveLocation.js` (new) | 4 | Hook: follow the device while switched on |
| `client/src/components/MapEmbed.jsx` (new) | 4 | Google Map `<iframe>` with a pin |
| `client/src/features/ShopSlice.js` (new), `client/src/store.js` | 4 | Shop state in Redux |
| `client/src/features/CartSlice.js`, `client/src/components/CartDrawer.jsx` | 5 | Quote thunk; pickup/delivery choice, live map, fee, checkout |
| `client/src/pages/DashboardAdmin.jsx` | 6 | Shop Location card; corrected section descriptions |
| `client/src/utils/format.js`, `client/src/pages/BillsAdmin.jsx`, `client/src/pages/Profile.jsx` | 7 | Delivery column; map row with directions |
| `README.md` | 8 | Feature, structure, shop-location setup |

---

### Task 1: Distance and delivery fee in `calculations.js`

**Files:** Modify `server/calculations.js`

- [ ] **Step 1.1: Write the check first (it must fail)**

Run:
```bash
(cd server && node --input-type=module -e "
import { calcDistanceKm, calcDeliveryFee, calcBillTotals } from './calculations.js';
const items = [{ price: 24, qty: 1 }];
console.log([
  calcDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 }),
  calcDistanceKm({ lat: 10, lng: 20 }, { lat: 10.03, lng: 20 }),
  calcDistanceKm({ lat: 10, lng: 20 }, { lat: 10.5, lng: 20 }),
  calcDeliveryFee(4.2),
  JSON.stringify(calcBillTotals(items)),
  JSON.stringify(calcBillTotals(items, 2.65))
].join(' | '));
")
```
Expected now: `SyntaxError: The requested module './calculations.js' does not provide an export named ...`

- [ ] **Step 1.2: Change `calcBillTotals` and add the delivery maths**

In `server/calculations.js`, replace the Bills section (from `// Bill totals from its items` to the end of the file) with:
```js
// Bill totals from its items [{ price, qty }] and the delivery fee (0 for pickup).
// Tax is only on the shirts, not on the delivery.
export const calcBillTotals = (items, deliveryFee = 0) => {
  const subtotal = round(items.reduce((sum, item) => sum + item.price * item.qty, 0), 2);
  const tax = round(subtotal * TAX_RATE, 2);
  return { subtotal, tax, deliveryFee, total: round(subtotal + tax + deliveryFee, 2) };
};

// ------------------------------------------------------------
// Delivery (the Location-Based Service)
// ------------------------------------------------------------
export const DELIVERY_BASE_FEE = 1;      // $ for every delivery
export const DELIVERY_FEE_PER_KM = 0.5;  // $ for each km from the shop
export const MAX_DELIVERY_KM = 50;       // we do not deliver further than this

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees) => (degrees * Math.PI) / 180;

// Straight-line distance in km between two { lat, lng } places on Earth
// (the Haversine formula), rounded to 0.1 km
export const calcDistanceKm = (from, to) => {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a)), 1);
};

// Delivery fee = $1 + $0.50 per km, rounded to cents
export const calcDeliveryFee = (distanceKm) => round(DELIVERY_BASE_FEE + DELIVERY_FEE_PER_KM * distanceKm, 2);
```

- [ ] **Step 1.3: Run the check again (it must pass)**

Run the command from Step 1.1.
Expected: `111.2 | 3.3 | 55.6 | 3.1 | {"subtotal":24,"tax":1.2,"deliveryFee":0,"total":25.2} | {"subtotal":24,"tax":1.2,"deliveryFee":2.65,"total":27.85}`

`seedData.js` also calls `calcBillTotals(billItems)`: its bills now get `deliveryFee: 0`, which Task 2 adds to the model.

- [ ] **Step 1.4: Commit**
```bash
git add server/calculations.js
git commit -q -F - <<'EOF'
feat(server): delivery distance (Haversine) and fee in calculations.js

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: `Location` and `Shop` models, delivery fields on `Bills`

**Files:** Create `server/models/Location.js`, `server/models/Shop.js` · Modify `server/models/Bills.js`

- [ ] **Step 2.1: Write the check first (it must fail)**

Run:
```bash
(cd server && node --input-type=module -e "
import BillModel from './models/Bills.js';
import ShopModel from './models/Shop.js';
const base = { userId: '000000000000000000000001', customerName: 'A', subtotal: 1, tax: 0.05, total: 1.05,
  items: [{ tshirtId: '000000000000000000000002', title: 'T', price: 1, qty: 1 }] };
const first = (doc) => { const e = doc.validateSync(); return e ? Object.values(e.errors)[0].message : 'ok'; };
console.log([
  first(new BillModel(base)),
  first(new BillModel({ ...base, deliveryMethod: 'drone' })),
  first(new BillModel({ ...base, deliveryMethod: 'delivery' })),
  first(new BillModel({ ...base, deliveryMethod: 'delivery', location: { lat: 95, lng: 20 } })),
  first(new BillModel({ ...base, deliveryMethod: 'delivery', location: { lat: 10, lng: 20 }, distanceKm: 3.3, deliveryFee: 2.65 })),
  first(new ShopModel({})),
  first(new ShopModel({ location: { lat: 10, lng: 200 } }))
].join(' | '));
")
```
Expected now: `Cannot find module '.../server/models/Shop.js'`

- [ ] **Step 2.2: Create `server/models/Location.js`**
```js
import mongoose from 'mongoose';

// A place on Earth, read from a device (GPS or network location).
// Used inside other models (the shop and delivery bills): it has no _id and no collection.
const LocationSchema = new mongoose.Schema({
  lat: {
    type: Number,
    required: [true, 'Latitude is required'],
    min: [-90, 'Latitude must be between -90 and 90'],
    max: [90, 'Latitude must be between -90 and 90']
  },
  lng: {
    type: Number,
    required: [true, 'Longitude is required'],
    min: [-180, 'Longitude must be between -180 and 180'],
    max: [180, 'Longitude must be between -180 and 180']
  }
}, { _id: false });

export default LocationSchema;
```

- [ ] **Step 2.3: Create `server/models/Shop.js`**
```js
import mongoose from 'mongoose';
import LocationSchema from './Location.js';

// Shop: where deliveries start. There is only one shop document.
// An admin sets it from their own device's location, so no coordinates are written in the code.
// npm run seed:reset does not touch it.
const ShopSchema = new mongoose.Schema({
  location: { type: LocationSchema, required: [true, 'The shop location is required'] },
  // How exact the device said the location was, in metres
  accuracy: { type: Number, default: 0, min: [0, 'Accuracy cannot be negative'] }
}, {
  timestamps: true // updatedAt = when the location was last set
});

const ShopModel = mongoose.model('Shop', ShopSchema, 'Shop');
export default ShopModel;
```

- [ ] **Step 2.4: Add the delivery fields to `server/models/Bills.js`**

Add below `import mongoose from 'mongoose';`:
```js
import LocationSchema from './Location.js';
```

Replace the comment above `const BillSchema` with:
```js
// Bills: an invoice created when a member checks out.
// customerName and email are copied from the user at the time of purchase.
// subtotal, tax, distanceKm, deliveryFee and total are calculated by the server (calculations.js).
```

Add these fields between `total` and `isPaid`:
```js
  // Pickup at the shop (free) or delivery to the member's live location
  deliveryMethod: {
    type: String,
    enum: { values: ['pickup', 'delivery'], message: 'Delivery method must be pickup or delivery' },
    default: 'pickup'
  },
  // Where to deliver: needed only for a delivery
  location: {
    type: LocationSchema,
    required: [function () { return this.deliveryMethod === 'delivery'; }, 'A delivery needs a location']
  },
  distanceKm: { type: Number, default: 0, min: 0 },  // from the shop
  deliveryFee: { type: Number, default: 0, min: 0 },
```

- [ ] **Step 2.5: Run the check again (it must pass)**

Run the command from Step 2.1.
Expected: `ok | Delivery method must be pickup or delivery | A delivery needs a location | Latitude must be between -90 and 90 | ok | The shop location is required | Longitude must be between -180 and 180`

- [ ] **Step 2.6: Commit**
```bash
git add server/models/Location.js server/models/Shop.js server/models/Bills.js
git commit -q -F - <<'EOF'
feat(server): Location and Shop models, delivery fields on Bills

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Shop, delivery quote and delivery checkout routes

**Files:** Modify `server/index.js`

- [ ] **Step 3.1: Write the checks first (they must fail)**

Restart `fitpulse-server`, paste the shell helpers, then run:
```bash
status GET shop; echo
status POST delivery-quote '{"lat":10,"lng":20}'; echo
```
Expected now: `404` and `404` (Express has no such routes yet; its 404 page is HTML, not our JSON message).

- [ ] **Step 3.2: Imports**

In `server/index.js`, add below `import RecordModel from './models/Records.js';`:
```js
import ShopModel from './models/Shop.js';
```

Replace:
```js
import { calcRecordResults, calcBillTotals } from './calculations.js';
```
with:
```js
import { calcRecordResults, calcBillTotals, calcDistanceKm, calcDeliveryFee, MAX_DELIVERY_KM } from './calculations.js';
```

- [ ] **Step 3.3: Helpers**

Add below `const countAdmins = () => UserModel.countDocuments({ role: 'Admin' });`:
```js

// The two ways to get an order
const DELIVERY_METHODS = ['pickup', 'delivery'];

// True when location is { lat, lng } with real numbers on the map
const isValidLocation = (location) =>
  typeof location?.lat === 'number' && typeof location?.lng === 'number' &&
  Math.abs(location.lat) <= 90 && Math.abs(location.lng) <= 180;

// Delivery from the shop to a member's location.
// Returns { distanceKm, deliveryFee, shop } or { error } with a message for the member.
const deliveryQuote = async (location) => {
  const shop = await ShopModel.findOne();
  if (!shop) return { error: 'Delivery is not available yet: the shop location has not been set' };
  if (!isValidLocation(location)) return { error: 'Your location is missing or invalid' };

  const distanceKm = calcDistanceKm(shop.location, location);
  if (distanceKm > MAX_DELIVERY_KM) {
    return { error: `We only deliver within ${MAX_DELIVERY_KM} km of the shop (you are ${distanceKm} km away)` };
  }
  return { distanceKm, deliveryFee: calcDeliveryFee(distanceKm), shop: shop.location };
};
```

- [ ] **Step 3.4: Shop and quote routes**

Add above the line `// ---------------- Bills (checkout creates them; admin reads all, member reads own) ----------------`:
```js
// ---------------- Shop location (where deliveries start) ----------------

// READ the shop location
app.get('/api/shop', async (req, res) => {
  try {
    const shop = await ShopModel.findOne();
    if (!shop) return res.status(404).json({ message: 'The shop location has not been set yet' });
    res.json(shop);
  } catch (err) {
    sendError(res, err);
  }
});

// CREATE or UPDATE (admin): the shop moves to the admin's device location { lat, lng, accuracy }.
// There is only one shop: the first save creates it, later saves change it.
app.put('/api/shop', async (req, res) => {
  try {
    const { lat, lng, accuracy } = req.body;
    const shop = (await ShopModel.findOne()) || new ShopModel();
    shop.set({ location: { lat, lng }, accuracy: accuracy ?? 0 });
    await shop.save(); // runs the Location rules
    res.json(shop);
  } catch (err) {
    sendError(res, err);
  }
});

// Delivery quote: distance and fee from the shop to { lat, lng }.
// The cart asks again each time the member's live location changes.
app.post('/api/delivery-quote', async (req, res) => {
  try {
    const quote = await deliveryQuote(req.body);
    if (quote.error) return res.status(400).json({ message: quote.error });
    res.json(quote);
  } catch (err) {
    sendError(res, err);
  }
});

```

- [ ] **Step 3.5: Delivery at checkout**

In `app.post('/api/bills', …)`, replace the two comment lines above the route:
```js
// CREATE (checkout). The browser only sends { userId, items: [{ tshirtId, qty }] }.
// Names, prices, totals and stock all come from the database.
```
with:
```js
// CREATE (checkout). The browser only sends
//   { userId, items: [{ tshirtId, qty }], deliveryMethod, location }
// Names, prices, distance, fees, totals and stock all come from the server.
```

Replace:
```js
    const { userId, items } = req.body;
```
with:
```js
    const { userId, items, deliveryMethod = 'pickup', location } = req.body;
```

Replace:
```js
    // Step 3: totals from the real prices
    const totals = calcBillTotals(billItems);

    // Step 4: take the shirts out of stock (only while enough is left), then save the bill
```
with:
```js
    // Step 3: pickup is free; delivery needs the member's location close enough to the shop
    if (!DELIVERY_METHODS.includes(deliveryMethod)) {
      return res.status(400).json({ message: 'Delivery method must be pickup or delivery' });
    }
    let delivery = { deliveryMethod, distanceKm: 0, deliveryFee: 0 };
    if (deliveryMethod === 'delivery') {
      const quote = await deliveryQuote(location);
      if (quote.error) return res.status(400).json({ message: quote.error });
      delivery = {
        deliveryMethod,
        location: { lat: location.lat, lng: location.lng },
        distanceKm: quote.distanceKm,
        deliveryFee: quote.deliveryFee
      };
    }

    // Step 4: totals from the real prices and the delivery fee
    const totals = calcBillTotals(billItems, delivery.deliveryFee);

    // Step 5: take the shirts out of stock (only while enough is left), then save the bill
```

Replace:
```js
      items: billItems,
      ...totals,
      isPaid: true
```
with:
```js
      items: billItems,
      ...totals,
      ...delivery,
      isPaid: true
```

- [ ] **Step 3.6: Check syntax, restart, run the checks (they must pass)**

Run `node --check server/index.js` (no output = fine), restart `fitpulse-server` and wait for "Database connected" in its log. Then:
```bash
status GET shop; echo                                   # 404
send POST delivery-quote '{"lat":10,"lng":20}'; echo    # {"message":"Delivery is not available yet: the shop location has not been set"}
send PUT shop '{"lat":95,"lng":20}'; echo               # {"message":"Latitude must be between -90 and 90"}
send PUT shop '{"lng":20}'; echo                        # {"message":"Latitude is required"}
send PUT shop '{"lat":10,"lng":20,"accuracy":25}' | j "[d.location.lat, d.location.lng, d.accuracy].join(' ')"   # 10 20 25
send GET shop | j "d.location.lat + ' ' + d.location.lng"                                                       # 10 20
send POST delivery-quote '{"lat":10.03,"lng":20}'; echo # {"distanceKm":3.3,"deliveryFee":2.65,"shop":{"lat":10,"lng":20}}
send POST delivery-quote '{"lat":10.5,"lng":20}'; echo  # {"message":"We only deliver within 50 km of the shop (you are 55.6 km away)"}
send POST delivery-quote '{"lat":"x","lng":20}'; echo   # {"message":"Your location is missing or invalid"}
send POST delivery-quote '{}'; echo                     # {"message":"Your location is missing or invalid"}
```

Checkout checks:
```bash
ALEX=$(id_of users username alexsmith)
BLACK=$(id_of tshirts title 'Black Performance Training Shirt')
order() { echo "{\"userId\":\"$ALEX\",\"items\":[{\"tshirtId\":\"$BLACK\",\"qty\":1}]$1}"; }

send POST bills "$(order)" | j "[d.deliveryMethod, d.deliveryFee, d.total, d.location === undefined].join(' ')"
# pickup 0 25.2 true
send POST bills "$(order ',"deliveryMethod":"delivery","location":{"lat":10.03,"lng":20}')" | j "[d.deliveryMethod, d.distanceKm, d.deliveryFee, d.total, d.location.lat].join(' ')"
# delivery 3.3 2.65 27.85 10.03
send POST bills "$(order ',"deliveryMethod":"delivery"')"; echo
# {"message":"Your location is missing or invalid"}
send POST bills "$(order ',"deliveryMethod":"delivery","location":{"lat":10.5,"lng":20}')"; echo
# {"message":"We only deliver within 50 km of the shop (you are 55.6 km away)"}
send POST bills "$(order ',"deliveryMethod":"drone"')"; echo
# {"message":"Delivery method must be pickup or delivery"}
send GET "bills?userId=$ALEX" | j "d.slice(0, 2).map((b) => b.deliveryMethod + ' ' + b.deliveryFee).join(' | ')"
# delivery 2.65 | pickup 0
send GET tshirts | j "d.find((x) => x.title === 'Black Performance Training Shirt').stock"
# 28 (only the two accepted orders took stock)
```

- [ ] **Step 3.7: Remove the test data**

Delete the test shop (so the browser check starts from "not set") and restore the starter data:
```bash
(cd server && node --input-type=module -e "
import dns from 'node:dns';
import mongoose from 'mongoose';
import 'dotenv/config';
import ShopModel from './models/Shop.js';
dns.setServers(['8.8.8.8', '8.8.4.4']);
await mongoose.connect(process.env.MONGODB_URI);
console.log('shops deleted:', (await ShopModel.deleteMany({})).deletedCount);
await mongoose.disconnect();
")
(cd server && npm run seed:reset)
```
Expected: `shops deleted: 1`, then the reset script's normal output. `status GET shop` → `404`.

- [ ] **Step 3.8: Commit**
```bash
git add server/index.js
git commit -q -F - <<'EOF'
feat(server): shop location, delivery quote and delivery checkout routes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Location helpers, live-location hook, map, shop slice

**Files:** Create `client/src/utils/location.js`, `client/src/utils/useLiveLocation.js`, `client/src/components/MapEmbed.jsx`, `client/src/features/ShopSlice.js` · Modify `client/src/store.js`

- [ ] **Step 4.1: Write the check first (it must fail)**

Run:
```bash
(cd client && node --input-type=module -e "
import { mapUrl, directionsUrl, locationErrorMessage, getCurrentLocation, roundCoord } from './src/utils/location.js';
console.log(mapUrl({ lat: 10.12344, lng: 20.98766 }));
console.log(directionsUrl({ lat: 10, lng: 20 }, { lat: 10.03, lng: 20 }));
console.log([1, 2, 3].map((code) => locationErrorMessage({ code })).join(' | '));
console.log(roundCoord(10.123456));
await getCurrentLocation().catch((err) => console.log(err.message));
")
```
Expected now: `Cannot find module '.../client/src/utils/location.js'`

- [ ] **Step 4.2: Create `client/src/utils/location.js`**
```js
// ============================================================
// location.js: the device's real location and Google Maps links
// No coordinates are written in the code: they always come from the device.
// (Browsers only share location on https:// pages or on localhost.)
// ============================================================

export const NO_GEOLOCATION = 'This browser cannot share its location';

// A browser location error as a sentence people understand
export const locationErrorMessage = (err) => {
  if (err.code === 1) return 'Location permission was denied. Allow it in your browser to use delivery';
  if (err.code === 3) return 'Finding your location took too long. Try again';
  return 'Your location is not available right now'; // code 2 and anything else
};

// One reading: { location: { lat, lng }, accuracy in metres }
export const toReading = (position) => ({
  location: { lat: position.coords.latitude, lng: position.coords.longitude },
  accuracy: Math.round(position.coords.accuracy)
});

// Settings: use GPS when the device has one; accept a reading up to 10 seconds old.
// One reading waits at most 15 seconds. Following never times out (it just waits for movement).
export const ONE_READING_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 };
export const FOLLOW_OPTIONS = { enableHighAccuracy: true, maximumAge: 10000 };

// Ask the device once where it is -> Promise of a reading
export const getCurrentLocation = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error(NO_GEOLOCATION));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toReading(position)),
      (err) => reject(new Error(locationErrorMessage(err))),
      ONE_READING_OPTIONS
    );
  });

// Round a coordinate to 4 decimals (about 11 m), so tiny GPS jumps do not reload the map
export const roundCoord = (value) => Number(value.toFixed(4));

// Google Map with a pin, for an <iframe> (keyless embed, like the lecturer's project)
export const mapUrl = ({ lat, lng }) =>
  `https://maps.google.com/maps?q=${roundCoord(lat)},${roundCoord(lng)}&z=15&output=embed`;

// Google Maps directions from one place to another (opens in a new tab)
export const directionsUrl = (from, to) =>
  `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}`;
```

- [ ] **Step 4.3: Run the check again (it must pass)**

Run the command from Step 4.1. Expected:
```
https://maps.google.com/maps?q=10.1234,20.9877&z=15&output=embed
https://www.google.com/maps/dir/?api=1&origin=10,20&destination=10.03,20
Location permission was denied. Allow it in your browser to use delivery | Your location is not available right now | Finding your location took too long. Try again
10.1235
This browser cannot share its location
```
(Node has a `navigator` but no `navigator.geolocation`, so the last line checks the "no location" case.)

- [ ] **Step 4.4: Create `client/src/utils/useLiveLocation.js`**
```js
// ============================================================
// useLiveLocation: follow the device's real location while isOn is true
// Returns { location, accuracy, error }. location is null until the first reading.
// ============================================================
import { useEffect, useState } from 'react';
import { locationErrorMessage, toReading, FOLLOW_OPTIONS, NO_GEOLOCATION } from './location';

const NO_READING = { location: null, accuracy: null, error: '' };

const useLiveLocation = (isOn) => {
  const [reading, setReading] = useState(NO_READING);
  const canLocate = Boolean(navigator.geolocation);

  useEffect(() => {
    if (!isOn || !canLocate) return undefined;

    // watchPosition calls us again every time the device moves
    const watchId = navigator.geolocation.watchPosition(
      (position) => setReading({ ...toReading(position), error: '' }),
      // keep the last real reading (if any) and show the problem
      (err) => setReading((old) => ({ ...old, error: locationErrorMessage(err) })),
      FOLLOW_OPTIONS
    );

    // Stop following when switched off or when the component closes
    return () => {
      navigator.geolocation.clearWatch(watchId);
      setReading(NO_READING);
    };
  }, [isOn, canLocate]);

  if (!isOn) return NO_READING;
  if (!canLocate) return { ...NO_READING, error: NO_GEOLOCATION };
  return reading;
};

export default useLiveLocation;
```

- [ ] **Step 4.5: Create `client/src/components/MapEmbed.jsx`**
```jsx
// ============================================================
// MapEmbed: a Google Map with a pin on one place (no API key needed)
// The map only reloads when the rounded place changes (see mapUrl).
// ============================================================
import { mapUrl } from '../utils/location';

const MapEmbed = ({ location, height = 180, title = 'Map' }) => (
  <iframe
    title={title}
    src={mapUrl(location)}
    width="100%"
    height={height}
    loading="lazy"
    referrerPolicy="no-referrer-when-downgrade"
    className="block border border-slate-200 rounded"
  />
);

export default MapEmbed;
```

- [ ] **Step 4.6: Create `client/src/features/ShopSlice.js`**
```js
// ============================================================
// ShopSlice: the shop's location (where deliveries start)
// There is one shop. An admin sets it from their own device's location.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// READ. A 404 means "not set yet", which is not an error: shop is then null.
export const getShop = createAsyncThunk('shop/getShop', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/shop');
    return res.data;
  } catch (err) {
    if (err.response?.status === 404) return null;
    return rejectWithValue(getMessage(err));
  }
});

// CREATE or UPDATE: { lat, lng, accuracy } from the admin's device
export const setShopLocation = createAsyncThunk('shop/setShopLocation', async (reading, { rejectWithValue }) => {
  try {
    const res = await axios.put('/api/shop', reading);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  shop: null, // { location: { lat, lng }, accuracy, updatedAt } or null when not set yet
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Every request goes through the same three steps
const startLoading = (state) => {
  state.isLoading = true;
  state.isSuccess = false;
  state.isError = false;
  state.message = '';
};
const finishLoading = (state) => {
  state.isLoading = false;
  state.isSuccess = true;
};
const setError = (state, action) => {
  state.isLoading = false;
  state.isError = true;
  state.message = action.payload;
};

// Both requests end with the shop the server sent back
const saveShop = (state, action) => {
  finishLoading(state);
  state.shop = action.payload;
};

const ShopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {},

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getShop.pending, startLoading)
      .addCase(getShop.fulfilled, saveShop)
      .addCase(getShop.rejected, setError)

      // CREATE or UPDATE
      .addCase(setShopLocation.pending, startLoading)
      .addCase(setShopLocation.fulfilled, saveShop)
      .addCase(setShopLocation.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export default ShopSlice.reducer;
```

- [ ] **Step 4.7: Add the slice to `client/src/store.js`**

Add below `import cart from './features/CartSlice';`:
```js
import shop from './features/ShopSlice';
```
Replace:
```js
  reducer: { user, workout, tshirt, record, bill, cart, toast }
```
with:
```js
  reducer: { user, workout, tshirt, record, bill, cart, shop, toast }
```

- [ ] **Step 4.8: Lint**

Run `(cd client && npm run lint)`. Expected: no errors.
If `react-hooks/set-state-in-effect` flags the `setReading(NO_READING)` in the cleanup, remove that line: `if (!isOn) return NO_READING;` already hides the old reading, and Task 5 shows a quote only while there is a location.

- [ ] **Step 4.9: Commit**
```bash
git add client/src/utils/location.js client/src/utils/useLiveLocation.js client/src/components/MapEmbed.jsx client/src/features/ShopSlice.js client/src/store.js
git commit -q -F - <<'EOF'
feat(client): location helpers, live location hook, map embed and shop slice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Pickup or live-location delivery in the cart

**Files:** Modify `client/src/features/CartSlice.js`, `client/src/components/CartDrawer.jsx`

- [ ] **Step 5.1: Quote thunk in `client/src/features/CartSlice.js`**

Replace:
```js
// CREATE a bill. Only { userId, items: [{ tshirtId, qty }] } is sent:
// the server looks up the prices, works out the totals and checks the stock.
```
with:
```js
// CREATE a bill. Only { userId, items: [{ tshirtId, qty }], deliveryMethod, location } is sent:
// the server looks up the prices, works out the distance, fee and totals, and checks the stock.
```

Add after the `checkout` thunk (before the `// 3. Helpers` block):
```js

// Delivery distance and fee from the shop to { lat, lng }.
// The cart drawer keeps the answer itself, because it changes while the member moves.
export const getDeliveryQuote = createAsyncThunk('cart/getDeliveryQuote', async (location, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/delivery-quote', location);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});
```
Also change the block heading `// 2. Async thunk (talk to the server)` to `// 2. Async thunks (talk to the server)`.

- [ ] **Step 5.2: Replace `client/src/components/CartDrawer.jsx` with:**
```jsx
// ============================================================
// CartDrawer: the sliding shopping cart (members only)
// Pickup is free. Delivery follows the member's live location on a Google Map;
// the server works out the distance and the fee.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FaTimes } from 'react-icons/fa';
import { toggleCartDrawer, updateCartQty, checkout, getDeliveryQuote, maxQty } from '../features/CartSlice';
import { getTshirts } from '../features/TshirtSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from './ErrorBox';
import MapEmbed from './MapEmbed';
import useLiveLocation from '../utils/useLiveLocation';
import { roundCoord, directionsUrl } from '../utils/location';

// ------------------------------------------------------------
// 2. Constants: the delivery choices [value, label]
// ------------------------------------------------------------
const DELIVERY_OPTIONS = [
  ['pickup', 'Pick up at the shop (free)'],
  ['delivery', 'Deliver to my location']
];

// ------------------------------------------------------------
// 3. CartDrawer component
// ------------------------------------------------------------
const CartDrawer = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { items, isDrawerOpen, isLoading } = useSelector((state) => state.cart);
  const user = useSelector((state) => state.user.user);

  // --- Delivery state ---
  const [deliveryMethod, setDeliveryMethod] = useState('pickup');
  const [quote, setQuote] = useState(null); // { distanceKm, deliveryFee, shop } from the server
  const [quoteError, setQuoteError] = useState('');
  const isDelivery = deliveryMethod === 'delivery';

  // Follow the member's real location only while the cart is open and delivery is chosen
  const { location, accuracy, error: locationError } = useLiveLocation(isDrawerOpen && isDelivery);

  // Rounded to about 11 m, so a new quote is asked for only when the member has really moved
  const lat = location ? roundCoord(location.lat) : null;
  const lng = location ? roundCoord(location.lng) : null;
  const hasQuote = isDelivery && location !== null && quote !== null;

  // --- Totals (shown here as a preview; the server calculates the real bill) ---
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subtotal * 0.05;
  const deliveryFee = hasQuote ? quote.deliveryFee : 0;
  const total = subtotal + tax + deliveryFee;

  // --- Effects ---
  // Ask the server for the distance and fee each time the location changes
  useEffect(() => {
    if (lat === null) return undefined;

    let isLatest = true; // ignore this answer if the member has moved again meanwhile
    dispatch(getDeliveryQuote({ lat, lng })).then((result) => {
      if (!isLatest) return;
      if (getDeliveryQuote.fulfilled.match(result)) {
        setQuote(result.payload);
        setQuoteError('');
      } else {
        setQuote(null);
        setQuoteError(result.payload);
      }
    });

    return () => {
      isLatest = false;
    };
  }, [dispatch, lat, lng]);

  // --- Functions ---

  // Pay: send only the shirt ids and quantities (+ the location for delivery); the server does the rest
  const handleCheckout = async () => {
    const order = {
      userId: user._id,
      items: items.map((item) => ({ tshirtId: item._id, qty: item.qty })),
      deliveryMethod,
      location: isDelivery ? { lat, lng } : undefined
    };

    const result = await dispatch(checkout(order));
    if (checkout.fulfilled.match(result)) {
      dispatch(addToast(`Bill created: $${result.payload.total.toFixed(2)}`));
      dispatch(getTshirts()); // the stock has changed
      setDeliveryMethod('pickup'); // stop following the location
    } else {
      dispatch(addToast(`Checkout error: ${result.payload}`));
    }
  };

  // --- Render ---
  return (
    <>
      {/* ---------------- Dark background (click to close) ---------------- */}
      {isDrawerOpen && (
        <div onClick={() => dispatch(toggleCartDrawer(false))} className="fixed inset-0 bg-black/40 z-40" />
      )}

      {/* ---------------- Drawer ---------------- */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white border-l border-slate-200 z-50 transition-transform duration-200 flex flex-col ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* ---------------- Title ---------------- */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-sm text-slate-900">Shopping Cart</span>
          <button onClick={() => dispatch(toggleCartDrawer(false))} className="text-slate-500 hover:text-black cursor-pointer">
            <FaTimes />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* ---------------- Cart items ---------------- */}
          {items.length === 0 && <div className="text-center text-xs text-slate-400 py-10">Cart is empty.</div>}

          {items.map((item) => (
            <div key={item._id} className="p-2 border border-slate-200 rounded flex justify-between items-center text-xs">
              <div className="flex-1 pr-2">
                <div className="font-bold text-slate-900">{item.title}</div>
                <div className="text-slate-500 font-mono">${(item.price * item.qty).toFixed(2)}</div>
              </div>

              <div className="flex items-center space-x-1.5">
                <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer">-</button>
                <span className="w-4 text-center font-mono">{item.qty}</span>
                <button
                  onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))}
                  disabled={item.qty >= maxQty(item.stock)}
                  className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          {/* ---------------- Pickup or delivery ---------------- */}
          {items.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-900">Delivery</div>

              {DELIVERY_OPTIONS.map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value={value}
                    checked={deliveryMethod === value}
                    onChange={() => setDeliveryMethod(value)}
                  />
                  {label}
                </label>
              ))}

              {isDelivery && (
                <div className="space-y-2">
                  {locationError && <ErrorBox message={locationError} />}
                  {!location && !locationError && <p className="text-slate-400">Finding your location...</p>}

                  {location && (
                    <>
                      <MapEmbed location={location} title="Your delivery location" />
                      <p className="text-slate-500">Your live location (±{accuracy} m)</p>
                      {quoteError && <ErrorBox message={quoteError} />}
                    </>
                  )}

                  {hasQuote && (
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900">
                        {quote.distanceKm} km from the shop · Delivery ${quote.deliveryFee.toFixed(2)}
                      </p>
                      <a
                        href={directionsUrl(quote.shop, location)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-600 underline hover:text-black"
                      >
                        Directions from the shop
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ---------------- Totals + pay button ---------------- */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Tax (5%)</span>
            <span>${tax.toFixed(2)}</span>
          </div>
          {isDelivery && (
            <div className="flex justify-between text-slate-600">
              <span>Delivery</span>
              <span>{hasQuote ? `$${deliveryFee.toFixed(2)}` : '-'}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || isLoading || (isDelivery && !hasQuote)}
            className="w-full py-2.5 text-white font-medium text-xs mt-2 cursor-pointer bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      </div>
    </>
  );
};

export default CartDrawer;
```

- [ ] **Step 5.3: Lint and build**

Run `(cd client && npm run lint && npm run build)`. Expected: no lint errors; the build ends with `✓ built in …`.
(The cart is checked in the browser in Task 9.)

- [ ] **Step 5.4: Commit**
```bash
git add client/src/features/CartSlice.js client/src/components/CartDrawer.jsx
git commit -q -F - <<'EOF'
feat(client): pickup or live-location delivery in the cart

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: Shop Location card on the admin dashboard

**Files:** Modify `client/src/pages/DashboardAdmin.jsx`

- [ ] **Step 6.1: Replace `client/src/pages/DashboardAdmin.jsx` with:**
```jsx
// ============================================================
// Route: /admin
// Admin page: overview with a card and a count for each section,
// and the shop location that deliveries start from
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaMapMarkerAlt } from 'react-icons/fa';
import { getBills } from '../features/BillSlice';
import { getUsers } from '../features/UserSlice';
import { getWorkouts } from '../features/WorkoutSlice';
import { getTshirts } from '../features/TshirtSlice';
import { getRecords } from '../features/RecordSlice';
import { getShop, setShopLocation } from '../features/ShopSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';
import MapEmbed from '../components/MapEmbed';
import { getCurrentLocation } from '../utils/location';
import { showDate } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants: sections [count key, url, title, description, Icon]
// ------------------------------------------------------------
const SECTIONS = [
  ['bills', '/admin/bills', 'Billing & Invoices', 'View invoices, mark them paid or pending, and delete them', FaFileInvoiceDollar],
  ['users', '/admin/users', 'Users', 'Create, edit and delete member, trainer and admin accounts', FaUsers],
  ['workouts', '/admin/workouts', 'Workouts', 'Manage workout routines and exercise plans', FaDumbbell],
  ['tshirts', '/admin/tshirts', 'T-Shirts Inventory', 'Manage store apparel, pricing, and stock', FaTshirt],
  ['records', '/admin/records', 'Measurement Records', 'Create, edit and delete member body measurement logs', FaNotesMedical]
];

// ------------------------------------------------------------
// 3. DashboardAdmin component
// ------------------------------------------------------------
const DashboardAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();

  // How many items each section has
  const counts = {
    bills: useSelector((state) => state.bill.bills.length),
    users: useSelector((state) => state.user.users.length),
    workouts: useSelector((state) => state.workout.workouts.length),
    tshirts: useSelector((state) => state.tshirt.tshirts.length),
    records: useSelector((state) => state.record.records.length)
  };

  const { shop, isLoading: shopLoading, isError: shopError, message: shopMessage } = useSelector((state) => state.shop);

  // --- Page state ---
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // --- Effects ---
  // READ: load every collection so the counts are up to date, and the shop location
  useEffect(() => {
    dispatch(getBills());
    dispatch(getUsers());
    dispatch(getWorkouts());
    dispatch(getTshirts());
    dispatch(getRecords());
    dispatch(getShop());
  }, [dispatch]);

  // --- Functions ---

  // "Set shop location": read this device's real location, then save it as the shop
  const handleSetShop = async () => {
    setLocationError('');
    setIsLocating(true);
    try {
      const { location, accuracy } = await getCurrentLocation();
      const result = await dispatch(setShopLocation({ ...location, accuracy }));
      if (setShopLocation.fulfilled.match(result)) {
        dispatch(addToast('Shop location saved'));
      }
    } catch (err) {
      setLocationError(err.message); // the browser could not give a location
    } finally {
      setIsLocating(false);
    }
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Top banner with counts ---------------- */}
      <div className="flat-box p-4 bg-slate-900 text-white flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-base font-bold">Admin Management Dashboard</h2>
          <p className="text-xs text-slate-400">Select a section below to manage database records.</p>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-mono">
          {SECTIONS.map(([key, , title]) => (
            <span key={key}>{title}: <b>{counts[key]}</b></span>
          ))}
        </div>
      </div>

      {/* ---------------- Section cards ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTIONS.map(([key, url, title, description, Icon]) => (
          <Link key={key} to={url} className="flat-box p-5 hover:border-slate-400 transition-colors flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
                <Icon />
              </div>
              <span className="text-xl font-bold font-mono text-slate-900">{counts[key]}</span>
            </div>

            <div>
              <h3 className="font-bold text-sm text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500 mt-1">{description}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* ---------------- Shop location (deliveries start here) ---------------- */}
      <div className="flat-box p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaMapMarkerAlt />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Shop Location</h3>
              <p className="text-xs text-slate-500">Delivery distances and fees are measured from here.</p>
            </div>
          </div>

          <p className="text-xs text-slate-700">
            {shop ? `Set on ${showDate(shop.updatedAt)} (±${shop.accuracy} m)` : 'Not set yet: delivery is off'}
          </p>

          {(locationError || shopError) && <ErrorBox message={locationError || shopMessage} />}

          <button
            onClick={handleSetShop}
            disabled={isLocating || shopLoading}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLocating ? 'Finding your location...' : 'Set shop location to where I am now'}
          </button>
        </div>

        {shop && <MapEmbed location={shop.location} height={200} title="Shop location" />}
      </div>
    </section>
  );
};

export default DashboardAdmin;
```

- [ ] **Step 6.2: Lint**

Run `(cd client && npm run lint)`. Expected: no errors.

- [ ] **Step 6.3: Commit**
```bash
git add client/src/pages/DashboardAdmin.jsx
git commit -q -F - <<'EOF'
feat(client): shop location card on the admin dashboard, up-to-date section descriptions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Delivery on the invoices (admin) and My Bills (member)

**Files:** Modify `client/src/utils/format.js`, `client/src/pages/BillsAdmin.jsx`, `client/src/pages/Profile.jsx`

- [ ] **Step 7.1: Write the check first (it must fail)**

Run:
```bash
(cd client && node --input-type=module -e "
import { showDelivery } from './src/utils/format.js';
console.log([showDelivery({}), showDelivery({ deliveryMethod: 'pickup' }), showDelivery({ deliveryMethod: 'delivery', distanceKm: 4.2, deliveryFee: 3.1 })].join(' | '));
")
```
Expected now: `SyntaxError: The requested module './src/utils/format.js' does not provide an export named 'showDelivery'`

- [ ] **Step 7.2: Add `showDelivery` to `client/src/utils/format.js`**

Add at the end of the file:
```js

// How a bill reaches the member, e.g. "Pickup" or "4.2 km · $3.10"
// (bills from before delivery existed have no deliveryMethod: they were pickups)
export const showDelivery = (bill) =>
  bill.deliveryMethod === 'delivery' ? `${bill.distanceKm} km · $${Number(bill.deliveryFee).toFixed(2)}` : 'Pickup';
```

- [ ] **Step 7.3: Run the check again (it must pass)**

Run the command from Step 7.1. Expected: `Pickup | Pickup | 4.2 km · $3.10`

- [ ] **Step 7.4: Replace `client/src/pages/BillsAdmin.jsx` with:**
```jsx
// ============================================================
// Route: /admin/bills
// Admin page: invoices created by member checkouts (Read, mark paid/pending, Delete)
// A delivery invoice can show its delivery place on a Google Map.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { Fragment, useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills, updateBill, deleteBill } from '../features/BillSlice';
import { getShop } from '../features/ShopSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';
import MapEmbed from '../components/MapEmbed';
import { showDate, invoiceNumber, formatItems, showDelivery } from '../utils/format';
import { directionsUrl } from '../utils/location';

// ------------------------------------------------------------
// 2. BillsAdmin component
// ------------------------------------------------------------
const BillsAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { bills, isLoading, isError, message } = useSelector((state) => state.bill);
  const shop = useSelector((state) => state.shop.shop);

  // --- Page state ---
  const [mapBillId, setMapBillId] = useState(null); // the invoice whose map is open

  // --- Effects ---
  // READ: load every bill when the page opens, and the shop (for directions)
  useEffect(() => {
    dispatch(getBills());
    dispatch(getShop());
  }, [dispatch]);

  // --- Functions ---

  // "Map" / "Hide map": show one invoice's delivery place at a time
  const handleToggleMap = (bill) => {
    setMapBillId(mapBillId === bill._id ? null : bill._id);
  };

  // UPDATE: switch between Paid and Pending
  const handleTogglePaid = async (bill) => {
    const result = await dispatch(updateBill({ _id: bill._id, isPaid: !bill.isPaid }));
    if (updateBill.fulfilled.match(result)) {
      dispatch(addToast(`${invoiceNumber(bill)} marked ${result.payload.isPaid ? 'paid' : 'pending'}`));
    }
  };

  // DELETE (removes the invoice only; stock is not put back)
  const handleDelete = async (bill) => {
    if (!window.confirm(`Delete invoice ${invoiceNumber(bill)}?`)) return;

    const result = await dispatch(deleteBill(bill._id));
    if (deleteBill.fulfilled.match(result)) {
      dispatch(addToast('Invoice deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && <ErrorBox message={message} />}

      <div className="flat-box overflow-hidden">
        {/* ---------------- Title ---------------- */}
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({bills.length})</span>
          <p className="text-[11px] text-slate-500">Invoices from member checkouts. Totals are calculated by the server and never change.</p>
        </div>

        {/* ---------------- Table ---------------- */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Delivery</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <Fragment key={bill._id}>
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                    <td className="px-4 py-2">
                      {bill.customerName}
                      <span className="block text-[10px] text-slate-400">{bill.email}</span>
                    </td>
                    <td className="px-4 py-2 max-w-xs text-slate-600">{formatItems(bill.items)}</td>
                    <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 whitespace-nowrap">{showDelivery(bill)}</td>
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
                    <td className="px-4 py-2 text-right space-x-2 whitespace-nowrap">
                      {bill.location && (
                        <button onClick={() => handleToggleMap(bill)} className="text-slate-600 hover:text-black cursor-pointer">
                          {mapBillId === bill._id ? 'Hide map' : 'Map'}
                        </button>
                      )}
                      <button onClick={() => handleTogglePaid(bill)} className="text-slate-600 hover:text-black cursor-pointer">
                        {bill.isPaid ? 'Mark pending' : 'Mark paid'}
                      </button>
                      <button onClick={() => handleDelete(bill)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                    </td>
                  </tr>

                  {/* ---------------- The delivery place, under its invoice ---------------- */}
                  {mapBillId === bill._id && (
                    <tr>
                      <td colSpan="8" className="px-4 py-3 bg-slate-50">
                        <MapEmbed location={bill.location} height={220} title={`Delivery for ${invoiceNumber(bill)}`} />
                        {shop && (
                          <a
                            href={directionsUrl(shop.location, bill.location)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block mt-2 text-slate-600 underline hover:text-black"
                          >
                            Directions from the shop
                          </a>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default BillsAdmin;
```

- [ ] **Step 7.5: Delivery column in My Bills (`client/src/pages/Profile.jsx`)**

Replace:
```js
import { showDate, invoiceNumber, formatItems } from '../utils/format';
```
with:
```js
import { showDate, invoiceNumber, formatItems, showDelivery } from '../utils/format';
```

Replace (in the My Bills table head):
```jsx
                    <th className="px-4 py-2">Amount</th>
                    <th className="px-4 py-2">Date</th>
```
with:
```jsx
                    <th className="px-4 py-2">Amount</th>
                    <th className="px-4 py-2">Delivery</th>
                    <th className="px-4 py-2">Date</th>
```

Replace every `colSpan="5"` with `colSpan="6"` (two places: "Loading bills..." and "No bills found.").

Replace:
```jsx
                      <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                      <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
```
with:
```jsx
                      <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                      <td className="px-4 py-2 text-slate-600 whitespace-nowrap">{showDelivery(bill)}</td>
                      <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
```

- [ ] **Step 7.6: Lint**

Run `(cd client && npm run lint)`. Expected: no errors.

- [ ] **Step 7.7: Commit**
```bash
git add client/src/utils/format.js client/src/pages/BillsAdmin.jsx client/src/pages/Profile.jsx
git commit -q -F - <<'EOF'
feat(client): delivery column on invoices and My Bills, delivery map with directions for admins

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 8: README

**Files:** Modify `README.md`

- [ ] **Step 8.1: Feature**

Add after the **Edit Profile** bullet (after the line `  200×200 in the browser and stored in MongoDB.`):
```markdown
- **Live Location Delivery (Google Maps):** at checkout a member chooses *Pick up at the shop* (free) or
  *Deliver to my location*. Delivery follows the member's live location (browser Geolocation API) on a
  Google Map. The server measures the distance to the shop (Haversine formula), charges $1 + $0.50 per km
  (only within 50 km) and saves the location, distance and fee on the bill. Admins see each delivery on a
  map with directions from the shop. An admin sets the shop location from their own device, so no
  coordinates are written in the code.
```

- [ ] **Step 8.2: Project structure**

Replace these lines:
```
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox, Avatar
```
```
  src/features/         Redux slices: User, Workout, Tshirt, Record, Bill, Cart, Toast
```
```
  src/utils/format.js   Helpers for dates, invoice numbers and bill item lists
  src/utils/image.js    Shrinks a chosen profile picture before it is uploaded
```
```
  models/               Mongoose models with their field rules: Users, Workouts, Tshirts, Records, Bills
  calculations.js       Business logic: BMI, calories, steps, bill totals
```
```
  resetDb.js            Empties the collections and reseeds them (npm run seed:reset)
```
with (in the same places):
```
  src/components/       Header, Footer, CartDrawer, ToastContainer, ErrorBox, Avatar, MapEmbed
```
```
  src/features/         Redux slices: User, Workout, Tshirt, Record, Bill, Cart, Shop, Toast
```
```
  src/utils/format.js   Helpers for dates, invoice numbers, bill item lists and delivery
  src/utils/image.js    Shrinks a chosen profile picture before it is uploaded
  src/utils/location.js The device's real location and the Google Maps links
  src/utils/useLiveLocation.js  Follows the device's location while delivery is chosen
```
```
  models/               Mongoose models with their field rules: Users, Workouts, Tshirts, Records, Bills,
                        Shop (+ Location, used inside Shop and Bills)
  calculations.js       Business logic: BMI, calories, steps, bill totals, delivery distance and fee
```
```
  resetDb.js            Empties the collections and reseeds them (npm run seed:reset; keeps the shop location)
```

- [ ] **Step 8.3: Setup: the shop location**

Add after the paragraph that ends `the server on port 3003.` (before `## Starter Accounts`):
```markdown
### 3. Shop location (needed for delivery)

Delivery is off until the shop has a location. Sign in as `admin`, open the dashboard and press
**Set shop location to where I am now** (allow location when the browser asks). `npm run seed:reset`
keeps the shop location. Browsers only share location on `https://` pages or on `localhost`, so the
public deploy must use https. The Google Maps embeds and links need no API key.
```

- [ ] **Step 8.4: Commit**
```bash
git add README.md
git commit -q -F - <<'EOF'
docs: README for live location delivery

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 9: Browser check and clean-up

The in-app browser may have no location service, so **only in this test** a page script stands in for the device: run it with the browser's JavaScript tool *after* the page has loaded, and move between pages by clicking (a full reload removes it). The app code is not changed.

Fake device (shop / near member / far member: change `LAT`):
```js
const LAT = 10, LNG = 20;
const fake = { coords: { latitude: LAT, longitude: LNG, accuracy: 25 } };
navigator.geolocation.getCurrentPosition = (ok) => setTimeout(() => ok(fake), 100);
navigator.geolocation.watchPosition = (ok) => { setTimeout(() => ok(fake), 100); return 1; };
navigator.geolocation.clearWatch = () => {};
```
Permission denied:
```js
const denied = { code: 1, message: 'User denied Geolocation' };
navigator.geolocation.getCurrentPosition = (ok, fail) => setTimeout(() => fail(denied), 100);
navigator.geolocation.watchPosition = (ok, fail) => { setTimeout(() => fail(denied), 100); return 1; };
navigator.geolocation.clearWatch = () => {};
```

- [ ] **Step 9.1: Admin sets the shop**

Restart `fitpulse-server` if needed; open `http://localhost:5173`, clear `localStorage`, sign in as `admin` (wait 2 s before moving on).
- Dashboard: Shop Location card says **Not set yet: delivery is off**; section descriptions are the new ones.
- Run the **denied** script → press **Set shop location to where I am now** → red box "Location permission was denied. Allow it in your browser to use delivery"; still "Not set yet".
- Run the **fake device** script with `LAT = 10` → press the button → toast **Shop location saved**; "Set on <today> (±25 m)"; the map iframe `src` contains `q=10,20`.

- [ ] **Step 9.2: Member delivery**

Sign out, sign in as `alexsmith`, open **T-Shirts**, add **Black Performance Training Shirt** once, open the cart.
- Pickup is selected; totals Subtotal $24.00, Tax $1.20, Total $25.20; no Delivery line.
- Run the fake device script with `LAT = 10.5` → choose **Deliver to my location** → map, "Your live location (±25 m)", red box "We only deliver within 50 km of the shop (you are 55.6 km away)"; Delivery "-"; pay button disabled.
- Choose **Pick up at the shop (free)**; run the fake device script with `LAT = 10.03`; choose **Deliver to my location** again → map iframe `src` contains `q=10.03,20`; "3.3 km from the shop · Delivery $2.65"; **Directions from the shop** `href` is `https://www.google.com/maps/dir/?api=1&origin=10,20&destination=10.03,20`; Delivery $2.65; Total $27.85; pay button enabled.
- Pay → toast **Bill created: $27.85**; the cart empties and closes.
- Add the shirt again, open the cart, run the **denied** script, choose **Deliver to my location** → red box "Location permission was denied. Allow it in your browser to use delivery"; pay disabled. Choose **Pick up at the shop (free)** → pay enabled, Total $25.20. Pay → toast **Bill created: $25.20**.
- **Profile → My Bills**: newest two rows show Delivery **Pickup** and **3.3 km · $2.65**; Amounts $25.20 and $27.85.

- [ ] **Step 9.3: Admin invoices**

Sign out, sign in as `admin`, open **Invoices**.
- The Delivery column shows **3.3 km · $2.65** for the delivery invoice and **Pickup** for the others; only the delivery invoice has a **Map** button.
- Press **Map** → a row opens under it with the map (`q=10.03,20`) and **Directions from the shop** (`origin=10,20&destination=10.03,20`); the button says **Hide map**; pressing it closes the row.
- Read the console: no errors (warnings from Google's iframe are not ours).

- [ ] **Step 9.4: Clean up**

Delete the test shop and restore the starter data (same commands as Step 3.7):
```bash
(cd server && node --input-type=module -e "
import dns from 'node:dns';
import mongoose from 'mongoose';
import 'dotenv/config';
import ShopModel from './models/Shop.js';
dns.setServers(['8.8.8.8', '8.8.4.4']);
await mongoose.connect(process.env.MONGODB_URI);
console.log('shops deleted:', (await ShopModel.deleteMany({})).deletedCount);
await mongoose.disconnect();
")
(cd server && npm run seed:reset)
```
Clear the browser's `localStorage` (the reset changed every `_id`).

- [ ] **Step 9.5: Final checks**

Run:
```bash
node --check server/index.js && (cd client && npm run lint && npm run build)
git status --short
```
Expected: no errors; `✓ built in …`; nothing left uncommitted.

The team still needs to: try delivery on a real device in normal Chrome (allow location), and set the real shop location from the admin dashboard.
