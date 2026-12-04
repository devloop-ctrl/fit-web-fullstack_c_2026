// ============================================================
// calculations.js: all of FitPulse's business logic (the maths)
// Used by the routes in index.js and by the starter data in seedData.js,
// so the numbers saved in the database are always calculated the same way.
// ============================================================

// Round to a number of decimal places, e.g. round(2.345, 2) -> 2.35
const round = (value, decimals) => Number(value.toFixed(decimals));

// ------------------------------------------------------------
// Measurement records
// ------------------------------------------------------------

// Body Mass Index = weight (kg) / height (m) squared
export const calcBmi = (height, weight) => round(weight / (height / 100) ** 2, 1);

// How many calories each goal adds or removes per day
export const GOAL_CALORIES = { lose: -400, maintain: 0, gain: 350 };

// Daily calories: Mifflin-St Jeor BMR x 1.4 (light activity), then adjusted for the goal
export const calcCalories = ({ weight, height, age, gender, goal }) => {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
  return Math.round(bmr * 1.4) + GOAL_CALORIES[goal];
};

// Daily steps for each activity level
export const ACTIVITY_STEPS = { low: 7000, moderate: 10000, high: 13000 };

// Daily step target: the activity level's steps, +2000 when the focus is fat loss
export const calcSteps = ({ activity, fatLossFocus }) => ACTIVITY_STEPS[activity] + (fatLossFocus ? 2000 : 0);

// Every number saved with a measurement record
export const calcRecordResults = (record) => ({
  bmi: calcBmi(record.height, record.weight),
  calories: calcCalories(record),
  steps: calcSteps(record)
});

// ------------------------------------------------------------
// Bills
// ------------------------------------------------------------
export const TAX_RATE = 0.05;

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
