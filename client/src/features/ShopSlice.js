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
