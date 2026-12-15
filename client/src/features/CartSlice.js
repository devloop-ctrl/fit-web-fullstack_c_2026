// ============================================================
// CartSlice: shopping cart items, drawer visibility, and checkout
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// ------------------------------------------------------------
// 2. Async thunks (talk to the server)
// ------------------------------------------------------------

// CREATE a bill. Only { userId, items: [{ tshirtId, qty }], deliveryMethod, location } is sent:
// the server looks up the prices, works out the distance, fee and totals, and checks the stock.
export const checkout = createAsyncThunk('cart/checkout', async (order, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/bills', order);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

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

// ------------------------------------------------------------
// 3. Helpers
// ------------------------------------------------------------

// The most of one shirt a member can buy: what is in stock, and never more than 10 (the server's limit)
const MAX_PER_ITEM = 10;
export const maxQty = (stock) => Math.min(stock ?? MAX_PER_ITEM, MAX_PER_ITEM);

// Save the cart in the browser so it stays after a refresh
const STORAGE_KEY = 'fp_cart';
const saveCart = (items) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

const emptyCart = { items: [], isDrawerOpen: false, isLoading: false };

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const CartSlice = createSlice({
  name: 'cart',
  initialState: {
    ...emptyCart,
    items: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  },

  reducers: {
    // Open or close the drawer (true / false)
    toggleCartDrawer: (state, action) => {
      state.isDrawerOpen = action.payload;
    },

    // Add a shirt, or +1 if it is already in the cart (never more than maxQty)
    addToCart: (state, action) => {
      const shirt = action.payload;
      const existing = state.items.find((item) => item._id === shirt._id);

      if (existing) {
        existing.stock = shirt.stock;
        existing.qty = Math.min(existing.qty + 1, maxQty(shirt.stock));
      } else {
        state.items.push({ _id: shirt._id, title: shirt.title, price: shirt.price, stock: shirt.stock, qty: 1 });
      }
      saveCart(state.items);
    },

    // Change quantity by +1 or -1 (never more than maxQty; removed when it reaches 0)
    updateCartQty: (state, action) => {
      const item = state.items.find((x) => x._id === action.payload._id);
      if (!item) return;

      item.qty = Math.min(item.qty + action.payload.delta, maxQty(item.stock));

      if (item.qty <= 0) {
        state.items = state.items.filter((x) => x._id !== item._id);
      }
      saveCart(state.items);
    }
  },

  extraReducers: (builder) => {
    builder
      // On logout: empty the cart so the next person starts fresh
      .addCase(logout, () => {
        saveCart([]);
        return emptyCart;
      })

      // Paying
      .addCase(checkout.pending, (state) => {
        state.isLoading = true;
      })
      // After payment: empty the cart and close the drawer
      .addCase(checkout.fulfilled, (state) => {
        state.items = [];
        state.isDrawerOpen = false;
        state.isLoading = false;
        saveCart([]);
      })
      .addCase(checkout.rejected, (state) => {
        state.isLoading = false;
      });
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { toggleCartDrawer, addToCart, updateCartQty } = CartSlice.actions;
export default CartSlice.reducer;
