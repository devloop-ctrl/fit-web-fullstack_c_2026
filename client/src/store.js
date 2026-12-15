// ============================================================
// Redux store: combines all the slices in one place
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { configureStore } from '@reduxjs/toolkit';
import user from './features/UserSlice';
import workout from './features/WorkoutSlice';
import tshirt from './features/TshirtSlice';
import record from './features/RecordSlice';
import bill from './features/BillSlice';
import cart from './features/CartSlice';
import shop from './features/ShopSlice';
import toast from './features/ToastSlice';

// ------------------------------------------------------------
// 2. Create the store
// ------------------------------------------------------------
export const store = configureStore({
  reducer: { user, workout, tshirt, record, bill, cart, shop, toast }
});
