import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

// API endpoint: change URL here
const API = (import.meta.env.VITE_API_URL || 'http://localhost:3002').trim().replace(/\/+$/, '');

// _________
// INITIAL STATE (Workouts list, measurement records, active filter, and status flags)
// _________
const initialState = {
  workouts: [],
  records: [],
  category: 'all',
  isLoading: false,
  isSuccess: false,
  isError: false,
  isSaving: false,
  message: ''
};

// _________
// ASYNC THUNKS (API calls for Workouts and Records CRUD)
// _________
// Used in: Workouts.jsx, Profile.jsx, admin/Workouts.jsx, admin/Dashboard.jsx
// API endpoint: fetch workouts GET
export const getWorkouts = createAsyncThunk('fitness/getWorkouts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/workouts`);
    return res.data;
  } catch (err) {
    // Error message: edit fallback text
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Workouts.jsx -> Add Workout form
// API endpoint: add workout POST
export const addWorkout = createAsyncThunk('fitness/addWorkout', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/workouts`, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Workouts.jsx -> Edit Workout form
// API endpoint: update workout PUT
export const updateWorkout = createAsyncThunk('fitness/updateWorkout', async ({ _id, ...data }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/workouts/${_id}`, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Workouts.jsx -> Delete Workout button
// API endpoint: delete workout DELETE
export const deleteWorkout = createAsyncThunk('fitness/deleteWorkout', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/api/workouts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Calculators.jsx, admin/Records.jsx, admin/Dashboard.jsx
// API endpoint: fetch records GET
export const getRecords = createAsyncThunk('fitness/getRecords', async (userId, { rejectWithValue }) => {
  try {
    const url = userId ? `${API}/api/records?userId=${userId}` : `${API}/api/records`;
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Calculators.jsx -> Save Record form & admin/Records.jsx -> Add Record form
// API endpoint: add record POST
export const addRecord = createAsyncThunk('fitness/addRecord', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/records`, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Calculators.jsx & admin/Records.jsx -> Delete Record button
// API endpoint: delete record DELETE
export const deleteRecord = createAsyncThunk('fitness/deleteRecord', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/api/records/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// _________
// SLICE REDUCERS & EXPORTS (Category filter and API state transitions)
// _________
const FitnessSlice = createSlice({
  name: 'fitness',
  initialState,
  // _________
  // REDUCERS
  // _________
  reducers: {
    // Used in: Workouts.jsx -> Category filter buttons
    // Filter workouts: sets active category
    setWorkoutCategory: (state, action) => {
      state.category = action.payload;
    },
    // Used in: admin/Workouts.jsx & admin/Records.jsx when opening forms
    // Resets loading, error, and success flags for fitness requests
    resetFitnessStatus: (state) => {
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
      // Reset fitness on logout (Header.jsx)
      .addCase(logout, () => initialState)
      // Load workouts loading (Workouts.jsx)
      .addCase(getWorkouts.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      // Store workouts list (Workouts.jsx)
      .addCase(getWorkouts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.workouts = action.payload;
      })
      // Load workouts error (Workouts.jsx)
      .addCase(getWorkouts.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Add workout loading (admin/Workouts.jsx)
      .addCase(addWorkout.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      // Prepend new workout (admin/Workouts.jsx)
      .addCase(addWorkout.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.workouts.unshift(action.payload.workout);
        state.message = action.payload.message || 'Workout added';
      })
      // Add workout error (admin/Workouts.jsx)
      .addCase(addWorkout.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Update workout loading (admin/Workouts.jsx)
      .addCase(updateWorkout.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      // Replace edited workout (admin/Workouts.jsx)
      .addCase(updateWorkout.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        const index = state.workouts.findIndex((w) => w._id === action.payload.workout._id);
        if (index !== -1) state.workouts[index] = action.payload.workout;
        state.message = action.payload.message || 'Workout updated';
      })
      // Update workout error (admin/Workouts.jsx)
      .addCase(updateWorkout.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Remove deleted workout (admin/Workouts.jsx)
      .addCase(deleteWorkout.fulfilled, (state, action) => {
        state.workouts = state.workouts.filter((w) => w._id !== action.payload);
        state.message = 'Workout deleted';
      })
      // Delete workout error (admin/Workouts.jsx)
      .addCase(deleteWorkout.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })
      // Load records loading (Calculators.jsx)
      .addCase(getRecords.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      // Store records list (Calculators.jsx)
      .addCase(getRecords.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.records = action.payload;
      })
      // Load records error (Calculators.jsx)
      .addCase(getRecords.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Save record loading (Calculators.jsx)
      .addCase(addRecord.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      // Prepend new record (Calculators.jsx)
      .addCase(addRecord.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.records.unshift(action.payload.record);
        state.message = action.payload.message || 'Record saved';
      })
      // Save record error (Calculators.jsx)
      .addCase(addRecord.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Remove deleted record (Calculators.jsx)
      .addCase(deleteRecord.fulfilled, (state, action) => {
        state.records = state.records.filter((r) => r._id !== action.payload);
        state.message = 'Record deleted';
      })
      // Delete record error (Calculators.jsx)
      .addCase(deleteRecord.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export const { setWorkoutCategory, resetFitnessStatus } = FitnessSlice.actions;
export default FitnessSlice.reducer;
