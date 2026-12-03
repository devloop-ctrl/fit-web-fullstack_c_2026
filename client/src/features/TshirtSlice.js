// ============================================================
// TshirtSlice: t-shirts from the database (CRUD)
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

// READ
export const getTshirts = createAsyncThunk('tshirt/getTshirts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/tshirts');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE
export const addTshirt = createAsyncThunk('tshirt/addTshirt', async (tshirt, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/tshirts', tshirt);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the _id goes in the URL, the other fields in the body)
export const updateTshirt = createAsyncThunk('tshirt/updateTshirt', async ({ _id, ...tshirt }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/tshirts/${_id}`, tshirt);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteTshirt = createAsyncThunk('tshirt/deleteTshirt', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/tshirts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  tshirts: [],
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

const TshirtSlice = createSlice({
  name: 'tshirt',
  initialState,

  reducers: {
    resetTshirtStatus: (state) => {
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
      .addCase(getTshirts.pending, startLoading)
      .addCase(getTshirts.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts = action.payload;
      })
      .addCase(getTshirts.rejected, setError)

      // CREATE: add the new t-shirt at the top of the list
      .addCase(addTshirt.pending, startLoading)
      .addCase(addTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts.unshift(action.payload);
      })
      .addCase(addTshirt.rejected, setError)

      // UPDATE: replace the old t-shirt with the new one
      .addCase(updateTshirt.pending, startLoading)
      .addCase(updateTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.tshirts.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.tshirts[index] = action.payload;
      })
      .addCase(updateTshirt.rejected, setError)

      // DELETE: remove the t-shirt from the list
      .addCase(deleteTshirt.pending, startLoading)
      .addCase(deleteTshirt.fulfilled, (state, action) => {
        finishLoading(state);
        state.tshirts = state.tshirts.filter((t) => t._id !== action.payload);
      })
      .addCase(deleteTshirt.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetTshirtStatus } = TshirtSlice.actions;
export default TshirtSlice.reducer;
