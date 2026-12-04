// ============================================================
// RecordSlice: saved body measurement records (CRUD)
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

// READ: with a userId -> only that member's records; without -> all records (admin)
export const getRecords = createAsyncThunk('record/getRecords', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `/api/records?userId=${userId}` : '/api/records';
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE (the server calculates BMI, calories and steps)
export const addRecord = createAsyncThunk('record/addRecord', async (record, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/records', record);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the server calculates the results again)
export const updateRecord = createAsyncThunk('record/updateRecord', async ({ _id, ...record }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/records/${_id}`, record);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteRecord = createAsyncThunk('record/deleteRecord', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/records/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  records: [],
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

const RecordSlice = createSlice({
  name: 'record',
  initialState,

  reducers: {
    resetRecordStatus: (state) => {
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
      .addCase(getRecords.pending, startLoading)
      .addCase(getRecords.fulfilled, (state, action) => {
        finishLoading(state);
        state.records = action.payload;
      })
      .addCase(getRecords.rejected, setError)

      // CREATE: add the new record at the top of the list
      .addCase(addRecord.pending, startLoading)
      .addCase(addRecord.fulfilled, (state, action) => {
        finishLoading(state);
        state.records.unshift(action.payload);
      })
      .addCase(addRecord.rejected, setError)

      // UPDATE: replace the old record with the new one
      .addCase(updateRecord.pending, startLoading)
      .addCase(updateRecord.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.records.findIndex((r) => r._id === action.payload._id);
        if (index !== -1) state.records[index] = action.payload;
      })
      .addCase(updateRecord.rejected, setError)

      // DELETE: remove the record from the list
      .addCase(deleteRecord.pending, startLoading)
      .addCase(deleteRecord.fulfilled, (state, action) => {
        finishLoading(state);
        state.records = state.records.filter((r) => r._id !== action.payload);
      })
      .addCase(deleteRecord.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { resetRecordStatus } = RecordSlice.actions;
export default RecordSlice.reducer;
