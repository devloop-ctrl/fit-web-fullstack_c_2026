import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

const initialState = {
  records: [],
  isLoading: false,
  isSaving: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Load records for the logged-in user by email (admin receives all records)
export const getRecords = createAsyncThunk('fitness/getRecords', async (email, { rejectWithValue }) => {
  try {
    const url = email ? `${API}/api/records?email=${encodeURIComponent(email)}` : `${API}/api/records`;
    const res = await axios.get(url);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Insert a new measurement record into MongoDB
export const addRecord = createAsyncThunk('fitness/addRecord', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/records`, data);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Update an existing measurement record by MongoDB _id
export const updateRecord = createAsyncThunk('fitness/updateRecord', async ({ _id, ...data }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/records/${_id}`, data);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Delete a record by MongoDB _id (verified against user email)
export const deleteRecord = createAsyncThunk('fitness/deleteRecord', async ({ id, email }, { rejectWithValue }) => {
  try {
    const url = email ? `${API}/api/records/${id}?email=${encodeURIComponent(email)}` : `${API}/api/records/${id}`;
    await axios.delete(url);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

const FitnessSlice = createSlice({
  name: 'fitness',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => initialState)
      .addCase(getRecords.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(getRecords.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.records = action.payload;
      })
      .addCase(getRecords.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(addRecord.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(addRecord.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.records.unshift(action.payload.record);
        state.message = action.payload.message;
      })
      .addCase(addRecord.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(updateRecord.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(updateRecord.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        const index = state.records.findIndex((r) => r._id === action.payload.record._id);
        if (index !== -1) state.records[index] = action.payload.record;
        state.message = action.payload.message;
      })
      .addCase(updateRecord.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(deleteRecord.fulfilled, (state, action) => {
        state.records = state.records.filter((r) => r._id !== action.payload);
        state.message = 'Record deleted';
      })
      .addCase(deleteRecord.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export default FitnessSlice.reducer;
