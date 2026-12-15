// ============================================================
// WorkoutSlice: workout routines from the database (CRUD)
// + the category filter used on the member Workouts page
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
export const getWorkouts = createAsyncThunk('workout/getWorkouts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/workouts');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE
export const addWorkout = createAsyncThunk('workout/addWorkout', async (workout, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/workouts', workout);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE (the _id goes in the URL, the other fields in the body)
export const updateWorkout = createAsyncThunk('workout/updateWorkout', async ({ _id, ...workout }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/workouts/${_id}`, workout);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE
export const deleteWorkout = createAsyncThunk('workout/deleteWorkout', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/workouts/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  workouts: [],
  category: 'all',   // filter on the member Workouts page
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

const WorkoutSlice = createSlice({
  name: 'workout',
  initialState,

  reducers: {
    setWorkoutCategory: (state, action) => {
      state.category = action.payload;
    },
    resetWorkoutStatus: (state) => {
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
      .addCase(getWorkouts.pending, startLoading)
      .addCase(getWorkouts.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts = action.payload;
      })
      .addCase(getWorkouts.rejected, setError)

      // CREATE: add the new workout at the top of the list
      .addCase(addWorkout.pending, startLoading)
      .addCase(addWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts.unshift(action.payload);
      })
      .addCase(addWorkout.rejected, setError)

      // UPDATE: replace the old workout with the new one
      .addCase(updateWorkout.pending, startLoading)
      .addCase(updateWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        const index = state.workouts.findIndex((w) => w._id === action.payload._id);
        if (index !== -1) state.workouts[index] = action.payload;
      })
      .addCase(updateWorkout.rejected, setError)

      // DELETE: remove the workout from the list
      .addCase(deleteWorkout.pending, startLoading)
      .addCase(deleteWorkout.fulfilled, (state, action) => {
        finishLoading(state);
        state.workouts = state.workouts.filter((w) => w._id !== action.payload);
      })
      .addCase(deleteWorkout.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { setWorkoutCategory, resetWorkoutStatus } = WorkoutSlice.actions;
export default WorkoutSlice.reducer;
