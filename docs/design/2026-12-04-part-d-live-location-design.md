# Part D — Live location delivery with Google Maps (the Location-Based Service)

Date: 2026-12-04
Branch: `feature/part-d-live-location` (cut from `feature/part-c-edit-profile`, because Parts A–C are not merged yet)
Status: Approved design, not yet implemented

## 1. Goal

Meet the handbook's Location-Based Service requirement — *"one feature that retrieves and uses real
location data (e.g., geolocation-based search, maps, distance calculation). Not hard-coded or mock
coordinates"* — with a feature that fits the t-shirt shop:

- At checkout a member chooses **Pick up at the shop** (free) or **Deliver to my location**.
- Delivery follows the member's **live** location (`watchPosition`) and shows it on a Google Map.
- The **server** calculates the distance to the shop and a delivery fee, refuses addresses too far away,
  and saves the location, distance and fee on the bill.
- The shop's location is set by an **admin from their own real location** — there are no coordinates
  anywhere in the code or the seed data.

Decisions taken with the team:
- **Feature:** delivery location at checkout (not "gyms near me" or a run tracker).
- **Map:** keyless Google Maps embed, like the lecturer (`maps.google.com/maps?q=lat,lng&output=embed`).
  Checked: it shows a pin; it cannot draw a route, so routes open in Google Maps through the official
  keyless Maps URL (`https://www.google.com/maps/dir/?api=1&origin=…&destination=…`).
- **Shop location:** set by an admin with "Set shop location to where I am now".
- **Approach:** live map in the cart + a server quote route; the server recalculates at checkout.
- **Fee:** $1.00 + $0.50 per km, delivery only within 50 km of the shop.

Out of scope: an API key / Maps JavaScript API, routes drawn on the map, login tokens, React tests,
Docker, deployment.

## 2. Server

### 2.1 Models

**`models/Location.js`** (new) — a sub-schema (not a collection), `{ _id: false }`:

| Field | Type | Rules |
|---|---|---|
| lat | Number | required, -90 to 90, "Latitude must be between -90 and 90" |
| lng | Number | required, -180 to 180, "Longitude must be between -180 and 180" |

**`models/Shop.js`** (new) — `ShopModel`, collection `Shop`, one document:

| Field | Type | Rules |
|---|---|---|
| location | Location | required ("The shop location is required") |
| accuracy | Number | metres reported by the device, min 0, default 0 |
| (timestamps) | Date | `updatedAt` = when the location was last set |

Named "Shop" because `client/src/store.js` is already the Redux store. `npm run seed:reset` does **not**
touch it, so the admin sets it once.

**`models/Bills.js`** — new fields:

| Field | Type | Rules |
|---|---|---|
| deliveryMethod | String | enum `pickup` / `delivery` ("Delivery method must be pickup or delivery"), default `pickup` |
| location | Location | required only when `deliveryMethod` is `delivery` ("A delivery needs a location") |
| distanceKm | Number | min 0, default 0 (calculated by the server) |
| deliveryFee | Number | min 0, default 0 (calculated by the server) |

The 6 starter bills stay pickups, so the seed data has no coordinates.

### 2.2 `calculations.js`

- `calcDistanceKm(from, to)` — Haversine formula (Earth radius 6371 km), rounded to 0.1 km.
- `DELIVERY_BASE_FEE = 1`, `DELIVERY_FEE_PER_KM = 0.5`, `MAX_DELIVERY_KM = 50`.
- `calcDeliveryFee(distanceKm)` = `DELIVERY_BASE_FEE + DELIVERY_FEE_PER_KM × distanceKm`, rounded to cents.
- `calcBillTotals(items, deliveryFee = 0)` → `{ subtotal, tax, deliveryFee, total }`;
  tax is on the shirts only; `total = subtotal + tax + deliveryFee`.

### 2.3 `index.js`

Helpers:
- `isValidLocation(location)` — `lat` and `lng` are numbers in range.
- `deliveryQuote(location)` → `{ distanceKm, deliveryFee, shop }` or `{ error }`:
  1. no shop → "Delivery is not available yet: the shop location has not been set"
  2. invalid location → "Your location is missing or invalid"
  3. distance > 50 km → "We only deliver within 50 km of the shop (you are 63.2 km away)"

Routes:
- `GET /api/shop` → the shop, or `404 "The shop location has not been set yet"`.
- `PUT /api/shop` body `{ lat, lng, accuracy }` → creates or updates the one shop document
  (`findOne()` or `new ShopModel()`, then `set` and `save`, so every model rule runs); model rules → 400.
- `POST /api/delivery-quote` body `{ lat, lng }` → `deliveryQuote()`; `{ error }` → 400.
- `POST /api/bills` also accepts `deliveryMethod` (default `pickup`) and `location`:
  - a method other than pickup / delivery → `400 "Delivery method must be pickup or delivery"`
  - delivery → `deliveryQuote(location)`; `{ error }` → 400; otherwise the bill stores
    `location`, `distanceKm`, `deliveryFee`, and the totals include the fee
  - pickup → no location is stored, fee 0.

## 3. Client

### 3.1 New files

- `utils/location.js`
  - `locationErrorMessage(err)` — browser error codes to plain English (see §4).
  - `getCurrentLocation()` — Promise with one reading `{ location: { lat, lng }, accuracy }`.
  - `mapUrl(location)` — keyless pin embed; coordinates rounded to 4 decimals (about 11 m) so the map
    only reloads when the person has really moved.
  - `directionsUrl(from, to)` — official Google Maps directions link.
- `utils/useLiveLocation.js` — `useLiveLocation(isOn)` hook: `watchPosition` while `isOn`, `clearWatch`
  when off or on unmount; returns `{ location, accuracy, error }`. (Its own file so `location.js` has no
  React import and can be checked with Node.)
- `components/MapEmbed.jsx` — `MapEmbed({ location, height = 180 })`: the `<iframe>` for `mapUrl`.
- `features/ShopSlice.js` — `getShop` (a 404 means "not set yet": `shop` stays `null`), `setShopLocation`;
  state `shop`, isLoading / isSuccess / isError / message; clears on logout; added to `store.js` as `shop`.

### 3.2 Changed files

- `features/CartSlice.js` — `getDeliveryQuote({ lat, lng })` thunk (the component keeps the result).
- `components/CartDrawer.jsx`
  - Radio group **Pick up at the shop (free)** / **Deliver to my location**.
  - Delivery (and the drawer open) → `useLiveLocation(true)`:
    "Finding your location…" → `MapEmbed` with the live pin, "±20 m",
    "4.2 km from the shop · Delivery $3.10", **Directions from the shop** link.
    A quote is requested each time the rounded location changes.
  - Location or quote errors in an ErrorBox; Pickup always works.
  - Totals: Subtotal, Tax, **Delivery** (for delivery), Total. Pay is disabled for delivery until a quote arrived.
  - Checkout sends `deliveryMethod` (+ `location` for delivery).
- `pages/DashboardAdmin.jsx` — **Shop Location** card: `MapEmbed` of the shop, "Set on <date> (±N m)"
  or "Not set yet: delivery is off", button **Set shop location to where I am now**
  (`getCurrentLocation` → `setShopLocation` → toast). The out-of-date card descriptions are corrected
  (invoices can be marked paid and deleted; users and records can be edited and deleted).
- `pages/BillsAdmin.jsx` — **Delivery** column (`showDelivery`); a **Show map** button under the distance opens a row below with
  the delivery pin and **Directions from the shop**.
- `pages/Profile.jsx` — **Delivery** column in My Bills.
- `utils/format.js` — `showDelivery(bill)` → "Pickup" or "4.2 km · $3.10".
- `README.md` — the feature and the new files.

## 4. Errors

| Situation | Message |
|---|---|
| No `navigator.geolocation` | "This browser cannot share its location" |
| Permission denied (code 1) | "Location permission was denied. Allow it in your browser to use delivery" |
| Position unavailable (code 2) | "Your location is not available right now" |
| Timeout (code 3) | "Finding your location took too long. Try again" |
| Shop not set / invalid location / too far / bad method | server 400 message in the cart's ErrorBox |

There is never a fallback position: without a real location, delivery cannot be chosen.
Browsers only share location on `https://` pages or `localhost` — the public deploy must use https.

## 5. Testing

- **Node checks:** `calcDistanceKm({0,0},{0,1})` = 111.2; `calcDeliveryFee(4.2)` = 3.1; totals with a fee;
  Location rules; a delivery bill without a location is refused.
- **API (curl):** no shop → GET 404, quote 400; invalid shop location → 400; set shop; near quote →
  distance + fee; quote over 50 km → 400; invalid quote → 400; pickup checkout → fee 0; delivery checkout
  → fee in the total; delivery without location → 400; unknown method → 400; GET bills has the new fields.
  Test coordinates appear only in the curl commands.
- **Browser:** the in-app browser may have no location service, so **only in the test** a page script
  stands in a position (or a "denied" error); the app code never contains coordinates. Admin sets the
  shop; member delivery (pin, distance, fee, Delivery line, pay); invoice Delivery column + map;
  "denied" message while Pickup still works; no console errors.
- **Real device (team):** in normal Chrome, allow location and try delivery, ideally away from the shop.
- **Clean up:** delete the test shop location and `npm run seed:reset`; the team sets the real shop
  location from the admin dashboard. `npm run lint` and `npm run build` pass.
