import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './UserSlice';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

const initialState = {
  workouts: [],
  selectedWorkouts: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  message: ''
};

// Get all workouts created by admin
export const getWorkouts = createAsyncThunk('workout/getWorkouts', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/workouts`);
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Add a new workout (admin)
export const addWorkout = createAsyncThunk('workout/addWorkout', async (title, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/workouts`, { title });
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Update a workout title by MongoDB _id (admin)
export const updateWorkout = createAsyncThunk('workout/updateWorkout', async ({ id, title }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/workouts/${id}`, { title });
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Delete a workout by MongoDB _id (admin)
export const deleteWorkout = createAsyncThunk('workout/deleteWorkout', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`${API}/api/workouts/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Get workouts selected by a specific user email
export const getUserWorkouts = createAsyncThunk('workout/getUserWorkouts', async (email, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/user-workouts`, { params: { email } });
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

// Toggle a workout selection immediately in MongoDB for a user
export const toggleUserWorkout = createAsyncThunk(
  'workout/toggleUserWorkout',
  async ({ email, workoutId }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API}/api/user-workouts/toggle`, { email, workoutId });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

const WorkoutSlice = createSlice({
  name: 'workout',
  initialState,
  reducers: {
    resetWorkoutStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(logout, () => initialState)
      .addCase(getWorkouts.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(getWorkouts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.workouts = action.payload;
      })
      .addCase(getWorkouts.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(addWorkout.pending, (state) => {
        state.isLoading = true;
        state.isSuccess = false;
        state.isError = false;
        state.message = '';
      })
      .addCase(addWorkout.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.workouts.push(action.payload.workout);
        state.message = 'Workout added successfully.';
      })
      .addCase(addWorkout.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(updateWorkout.fulfilled, (state, action) => {
        state.isSuccess = true;
        state.isError = false;
        const index = state.workouts.findIndex((w) => w._id === action.payload.workout._id);
        if (index !== -1) state.workouts[index] = action.payload.workout;
        state.message = 'Workout updated successfully.';
      })
      .addCase(updateWorkout.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(deleteWorkout.fulfilled, (state, action) => {
        state.isSuccess = true;
        state.isError = false;
        state.workouts = state.workouts.filter((w) => w._id !== action.payload);
        state.message = 'Workout deleted.';
      })
      .addCase(deleteWorkout.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getUserWorkouts.fulfilled, (state, action) => {
        state.selectedWorkouts = action.payload;
      })
      .addCase(getUserWorkouts.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(toggleUserWorkout.fulfilled, (state, action) => {
        state.selectedWorkouts = action.payload.selected;
        state.isError = false;
      })
      .addCase(toggleUserWorkout.rejected, (state, action) => {
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export const { resetWorkoutStatus } = WorkoutSlice.actions;
export default WorkoutSlice.reducer;
