import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// API endpoint: change URL here
const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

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
// Used in: Login.jsx -> Log In form
// API endpoint: login POST
export const login = createAsyncThunk('user/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/login`, credentials);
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
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      // Login state: saves to localStorage
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.user = action.payload.user;
        state.message = action.payload.message || 'success';
        saveUser(action.payload.user);
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.message = action.payload.message || 'Registration successful. Please log in.';
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(updateProfile.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.user = action.payload.user;
        state.message = action.payload.message || 'Profile updated';
        saveUser(action.payload.user);
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(changePassword.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.message = action.payload.message || 'Password updated';
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getUsers.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(getUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.users = action.payload;
      })
      .addCase(getUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Fetch insights: loads saved list
      .addCase(fetchAdminInsights.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(fetchAdminInsights.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.insights = action.payload;
      })
      .addCase(fetchAdminInsights.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Generate insight: prepends new record
      .addCase(generateAdminInsight.pending, (state) => {
        state.isSaving = true;
        state.isError = false;
        state.message = '';
      })
      .addCase(generateAdminInsight.fulfilled, (state, action) => {
        state.isSaving = false;
        state.isSuccess = true;
        state.insights.unshift(action.payload.insight);
        state.message = action.payload.message || 'Weekly insight created';
      })
      .addCase(generateAdminInsight.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      });
  }
});

export const { logout, resetStatus } = UserSlice.actions;
export default UserSlice.reducer;
