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

// Load all records, or one member's records when userId is given
export const getRecords = createAsyncThunk('fitness/getRecords', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `${API}/api/records?userId=${userId}` : `${API}/api/records`;
    const res = await axios.get(url);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Create a record (the server calculates BMI, calories and steps)
export const addRecord = createAsyncThunk('fitness/addRecord', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/records`, data);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Update a record
export const updateRecord = createAsyncThunk('fitness/updateRecord', async ({ _id, ...data }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/records/${_id}`, data);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Delete a record
export const deleteRecord = createAsyncThunk('fitness/deleteRecord', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/api/records/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

const FitnessSlice = createSlice({
  name: 'fitness',
  initialState,
  reducers: {
    // Clear loading, error and message flags
    resetFitnessStatus: (state) => {
      state.isLoading = false;
      state.isSaving = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },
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
        // Keep the joined user data of the old row
        const index = state.records.findIndex((r) => r._id === action.payload.record._id);
        if (index !== -1) state.records[index] = { ...state.records[index], ...action.payload.record };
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

export const { resetFitnessStatus } = FitnessSlice.actions;
export default FitnessSlice.reducer;
