// ============================================================
// BillSlice: invoices from the database (Read)
// New bills are created by the cart checkout (see CartSlice)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';
import { checkout } from './CartSlice';

// ------------------------------------------------------------
// 2. Helper
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// ------------------------------------------------------------
// 3. Async thunk (talk to the server)
// ------------------------------------------------------------

// READ: with a userId -> only that member's bills; without -> all bills (admin)
export const getBills = createAsyncThunk('bill/getBills', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `/api/bills?userId=${userId}` : '/api/bills';
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  bills: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

const BillSlice = createSlice({
  name: 'bill',
  initialState,

  reducers: {
    resetBillStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: clear everything
      .addCase(logout, () => initialState)

      // READ
      .addCase(getBills.pending, (state) => {
        state.isLoading = true;
        state.isSuccess = false;
        state.isError = false;
        state.message = '';
      })
      .addCase(getBills.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.bills = action.payload;
      })
      .addCase(getBills.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })

      // Checkout done: add the new bill at the top of the list
      .addCase(checkout.fulfilled, (state, action) => {
        state.bills.unshift(action.payload);
      });
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetBillStatus } = BillSlice.actions;
export default BillSlice.reducer;
