import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// _________
// LOCAL STORAGE HELPERS (Persist logged-in user session)
// _________
export const loadSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem('fp_user') || 'null') || {};
  } catch {
    return {};
  }
};

export const saveUser = (user) => {
  localStorage.setItem('fp_user', JSON.stringify(user));
};

export const clearSavedUser = () => {
  localStorage.removeItem('fp_user');
};

// _________
// INITIAL STATE (Current user, admin users list, and request status flags)
// _________
const initialState = {
  user: loadSavedUser(),
  users: [],
  isLoading: false,
  isSuccess: false,
  isError: false,
  isSaving: false,
  message: ''
};

// _________
// ASYNC THUNKS (API calls for auth, profile, password, and admin users list)
// _________
export const login = createAsyncThunk('user/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/login`, credentials);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const register = createAsyncThunk('user/register', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/register`, userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const updateProfile = createAsyncThunk('user/updateProfile', async ({ _id, ...changes }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${API}/api/profile/${_id}`, changes);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const verifyPassword = createAsyncThunk('user/verifyPassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/verify-password`, payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const changePassword = createAsyncThunk('user/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post(`${API}/api/auth/change-password`, payload);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const getUsers = createAsyncThunk('user/getUsers', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${API}/api/users`);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

// _________
// SLICE REDUCERS & EXPORTS (State updates for user actions and API responses)
// _________
const UserSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    logout: (state) => {
      clearSavedUser();
      state.user = {};
      state.users = [];
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.isSaving = false;
      state.message = '';
    },
    resetStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.isSaving = false;
      state.message = '';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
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
      });
  }
});

export const { logout, resetStatus } = UserSlice.actions;
export default UserSlice.reducer;
