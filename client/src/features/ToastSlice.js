// ============================================================
// ToastSlice: small popup messages (UI only, not database data)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice } from '@reduxjs/toolkit';

// ------------------------------------------------------------
// 2. Slice (state + reducers)
// ------------------------------------------------------------
const ToastSlice = createSlice({
  name: 'toast',
  initialState: { toasts: [] },

  reducers: {
    // Show a new message
    addToast: (state, action) => {
      state.toasts.push({ id: Date.now() + Math.random(), message: action.payload });
    },

    // Remove a message (ToastContainer calls this after 2.5 seconds)
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload);
    }
  }
});

// ------------------------------------------------------------
// 3. Exports
// ------------------------------------------------------------
export const { addToast, removeToast } = ToastSlice.actions;
export default ToastSlice.reducer;
