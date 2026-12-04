// ============================================================
// BillSlice: invoices from the database (Read, Update, Delete)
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
// 3. Async thunks (talk to the server)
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

// UPDATE: only the paid status can change
export const updateBill = createAsyncThunk('bill/updateBill', async ({ _id, isPaid }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/bills/${_id}`, { isPaid });
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteBill = createAsyncThunk('bill/deleteBill', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/bills/${id}`);
    return id;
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
      .addCase(getBills.pending, startLoading)
      .addCase(getBills.fulfilled, (state, action) => {
        finishLoading(state);
        state.bills = action.payload;
      })
      .addCase(getBills.rejected, setError)

      // UPDATE: replace the old bill with the new one
      .addCase(updateBill.pending, startLoading)
      .addCase(updateBill.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.bills.findIndex((b) => b._id === action.payload._id);
        if (index !== -1) state.bills[index] = action.payload;
      })
      .addCase(updateBill.rejected, setError)

      // DELETE: remove the bill from the list
      .addCase(deleteBill.pending, startLoading)
      .addCase(deleteBill.fulfilled, (state, action) => {
        finishLoading(state);
        state.bills = state.bills.filter((b) => b._id !== action.payload);
      })
      .addCase(deleteBill.rejected, setError)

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
