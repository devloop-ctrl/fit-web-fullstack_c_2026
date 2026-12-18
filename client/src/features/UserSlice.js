import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// API endpoint: change URL here
const API = (import.meta.env.VITE_API_URL || 'http://localhost:3002').trim().replace(/\/+$/, '');

// _________
// LOCAL STORAGE HELPERS (Persist logged-in user session)
// _________
// Reads the saved user object from localStorage on app startup
export const loadSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem('fp_user') || 'null') || {};
  } catch {
    return {};
  }
};

// Saves the logged-in user object to localStorage
export const saveUser = (user) => {
  localStorage.setItem('fp_user', JSON.stringify(user));
};

// Removes the saved user session from localStorage
export const clearSavedUser = () => {
  localStorage.removeItem('fp_user');
};

// _________
// INITIAL STATE (Current user, admin users list, and request status flags)
// _________
const initialState = {
  user: loadSavedUser(),
  users: [],
  insights: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  isSaving: false,
  message: ''
};

// _________
// ASYNC THUNKS (API calls for auth, profile, password, and admin users list)
// _________
// Used in: Login.jsx -> Log In form (sends { email, password })
// API endpoint: login POST
export const login = createAsyncThunk('user/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/login`, { email, password });
    return res.data;
  } catch (err) {
    // Error message: edit fallback text
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Registration.jsx -> Create Account form
// API endpoint: register POST
export const register = createAsyncThunk('user/register', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/register`, userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Profile.jsx -> Edit Profile, Location Toggle, My Workout & Workouts.jsx -> Select Workout
// API endpoint: update profile PUT
export const updateProfile = createAsyncThunk('user/updateProfile', async ({ _id, ...changes }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/profile/${_id}`, changes);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Profile.jsx -> Renew Password section (Check button)
// API endpoint: verify old password
export const verifyPassword = createAsyncThunk('user/verifyPassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/verify-password`, payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: Profile.jsx -> Renew Password section (Update Password button)
// API endpoint: change password POST
export const changePassword = createAsyncThunk('user/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/change-password`, payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Users.jsx, admin/Dashboard.jsx, admin/Records.jsx
// API endpoint: fetch users GET
export const getUsers = createAsyncThunk('user/getUsers', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/users`);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Insights.jsx -> Insights table on mount
// API endpoint: fetch admin insights
export const fetchAdminInsights = createAsyncThunk('user/fetchAdminInsights', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/admin/insights`);
    return res.data;
  } catch (err) {
    // Error message: edit fallback text
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// Used in: admin/Insights.jsx -> Generate Weekly Insight button
// API endpoint: create weekly insight
export const generateAdminInsight = createAsyncThunk('user/generateAdminInsight', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/admin/insights`, payload);
    return res.data;
  } catch (err) {
    // Error message: edit fallback text
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// _________
// SLICE REDUCERS & EXPORTS (State updates for user actions and API responses)
// _________
const UserSlice = createSlice({
  name: 'user',
  initialState,
  // _________
  // REDUCERS
  // _________
  reducers: {
    // Used in: Header.jsx -> Logout button
    // Clear session: removes localStorage user
    logout: (state) => {
      clearSavedUser();
      state.user = {};
      state.users = [];
      state.insights = [];
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.isSaving = false;
      state.message = '';
    },
    // Used in: Login.jsx, Registration.jsx, Profile.jsx on mount/submit
    // Resets loading, error, and success flags before a new request
    resetStatus: (state) => {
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
      // Login loading (Login.jsx)
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      // Save user after login (Login.jsx)
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.user = action.payload.user;
        state.message = action.payload.message || 'success';
        saveUser(action.payload.user);
      })
      // Login error (Login.jsx)
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Register loading (Registration.jsx)
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      // Register success (Registration.jsx)
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.message = action.payload.message || 'Registration successful. Please log in.';
      })
      // Register error (Registration.jsx)
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Save profile loading (Profile.jsx)
      .addCase(updateProfile.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      // Save updated profile (Profile.jsx)
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.user = action.payload.user;
        state.message = action.payload.message || 'Profile updated';
        saveUser(action.payload.user);
      })
      // Profile update error (Profile.jsx)
      .addCase(updateProfile.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Change password loading (Profile.jsx)
      .addCase(changePassword.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      // Password updated (Profile.jsx)
      .addCase(changePassword.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.message = action.payload.message || 'Password updated';
      })
      // Password update error (Profile.jsx)
      .addCase(changePassword.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Load users loading (admin/Users.jsx)
      .addCase(getUsers.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      // Store users list (admin/Users.jsx)
      .addCase(getUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.users = action.payload;
      })
      // Load users error (admin/Users.jsx)
      .addCase(getUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Load insights loading (admin/Insights.jsx)
      .addCase(fetchAdminInsights.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      // Store insights list (admin/Insights.jsx)
      .addCase(fetchAdminInsights.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.insights = action.payload;
      })
      // Load insights error (admin/Insights.jsx)
      .addCase(fetchAdminInsights.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Generate insight loading (admin/Insights.jsx)
      .addCase(generateAdminInsight.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      // Save weekly insight (admin/Insights.jsx)
      .addCase(generateAdminInsight.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.insights.unshift(action.payload.insight);
        state.message = action.payload.message || 'Weekly insight created';
      })
      // Generate insight error (admin/Insights.jsx)
      .addCase(generateAdminInsight.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export const { logout, resetStatus } = UserSlice.actions;
export default UserSlice.reducer;
