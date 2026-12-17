import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// API endpoint: change URL here
const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// _________
// INITIAL STATE (T-shirts catalog, cart items, bills, shop location, and status flags)
// _________
const initialState = {
  tshirts: [],
  cart: [],
  bills: [],
  shop: null,
  isLoading: false,
  isSuccess: false,
  isError: false,
  isSaving: false,
  message: ''
};

// _________
// ASYNC THUNKS (API calls for T-shirts, Shop location, and Bills)
// _________
// Used in: Store.jsx, Cart.jsx, admin/Tshirts.jsx, admin/Dashboard.jsx
// API endpoint: fetch tshirts GET
export const getTshirts = createAsyncThunk('store/getTshirts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/tshirts`);
    return res.data;
  } catch (err) {
    // Error message: edit fallback text
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Tshirts.jsx -> Add T-Shirt form
// API endpoint: add tshirt POST
export const addTshirt = createAsyncThunk('store/addTshirt', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/tshirts`, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Tshirts.jsx -> Edit T-Shirt form
// API endpoint: update tshirt PUT
export const updateTshirt = createAsyncThunk('store/updateTshirt', async ({ _id, ...data }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/tshirts/${_id}`, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Tshirts.jsx -> Delete T-Shirt button
// API endpoint: delete tshirt DELETE
export const deleteTshirt = createAsyncThunk('store/deleteTshirt', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/api/tshirts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Dashboard.jsx -> Shop Location section
// API endpoint: fetch shop GET
export const getShop = createAsyncThunk('store/getShop', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/shop`);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Dashboard.jsx -> Set Shop Location button
// API endpoint: save shop PUT
export const setShopLocation = createAsyncThunk('store/setShopLocation', async (coords, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/shop`, coords);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Profile.jsx -> My Bills, admin/Bills.jsx, admin/Dashboard.jsx
// API endpoint: fetch bills GET
export const getBills = createAsyncThunk('store/getBills', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `${API}/api/bills?userId=${userId}` : `${API}/api/bills`;
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Cart.jsx -> Complete Order & Generate Bill button
// API endpoint: create bill POST
export const createBill = createAsyncThunk('store/createBill', async (order, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/bills`, order);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// _________
// SLICE REDUCERS & EXPORTS (Cart operations and API state transitions)
// _________
const StoreSlice = createSlice({
  name: 'store',
  initialState,
  // _________
  // REDUCERS
  // _________
  reducers: {
    // Used in: Store.jsx -> Add to Cart button
    // Add item: increments cart qty
    addToCart: (state, action) => {
      const shirt = action.payload;
      const limit = Math.min(10, shirt.stock || 0);
      const existing = state.cart.find((item) => item._id === shirt._id);
      if (existing) {
        if (existing.qty < limit) existing.qty += 1;
      } else if (limit > 0) {
        state.cart.push({
          _id: shirt._id,
          title: shirt.title,
          price: shirt.price,
          stock: shirt.stock,
          qty: 1
        });
      }
    },
    // Used in: Cart.jsx -> +/- quantity buttons
    // Increases or decreases a cart item's quantity, removing it at 0
    updateCartQty: (state, action) => {
      const { _id, delta } = action.payload;
      const item = state.cart.find((i) => i._id === _id);
      if (!item) return;
      const nextQty = item.qty + delta;
      if (nextQty <= 0) {
        state.cart = state.cart.filter((i) => i._id !== _id);
      } else if (nextQty <= Math.min(10, item.stock || 10)) {
        item.qty = nextQty;
      }
    },
    // Used in: Cart.jsx -> Remove item button
    // Removes a single item from the cart by ID
    removeFromCart: (state, action) => {
      state.cart = state.cart.filter((i) => i._id !== action.payload);
    },
    // Used in: StoreSlice checkout & logout flow
    // Clear cart: empties cart array
    clearCart: (state) => {
      state.cart = [];
    },
    // Used in: admin/Tshirts.jsx when opening Add/Edit form
    // Resets loading, error, and success flags for store requests
    resetStoreStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.isSaving = false;
      state.message = '';
    }
  },
  // _________
  // EXTRA REDUCERS
  // _________
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => initialState)
      .addCase(getTshirts.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(getTshirts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.tshirts = action.payload;
      })
      .addCase(getTshirts.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(addTshirt.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(addTshirt.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.tshirts.unshift(action.payload.tshirt);
        state.message = action.payload.message || 'T-shirt added';
      })
      .addCase(addTshirt.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(updateTshirt.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(updateTshirt.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        const index = state.tshirts.findIndex((t) => t._id === action.payload.tshirt._id);
        if (index !== -1) state.tshirts[index] = action.payload.tshirt;
        state.message = action.payload.message || 'T-shirt updated';
      })
      .addCase(updateTshirt.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(deleteTshirt.fulfilled, (state, action) => {
        state.tshirts = state.tshirts.filter((t) => t._id !== action.payload);
        state.message = 'T-shirt deleted';
      })
      .addCase(deleteTshirt.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getShop.fulfilled, (state, action) => {
        state.shop = action.payload;
      })
      .addCase(setShopLocation.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(setShopLocation.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.shop = action.payload.shop;
        state.message = action.payload.message || 'Shop location saved';
      })
      .addCase(setShopLocation.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getBills.pending, (state) => {
        state.isLoading = true;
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
      .addCase(createBill.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(createBill.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.cart = [];
        state.bills.unshift(action.payload.bill);
        state.message = action.payload.message || 'Order completed';
      })
      .addCase(createBill.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export const { addToCart, updateCartQty, removeFromCart, clearCart, resetStoreStatus } = StoreSlice.actions;
export default StoreSlice.reducer;
