// ============================================================
// UserSlice: the signed-in user (login, register, passwords, logout)
// and the list of all users for the admin pages
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// ------------------------------------------------------------
// 2. Helpers
// ------------------------------------------------------------

// Get the message the server sent, or the normal error message
const getMessage = (err) => err.response?.data?.message || err.message;

// The signed-in user is saved in the browser, so a refresh keeps them signed in
const STORAGE_KEY = 'fp_user';
const loadUser = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

// ------------------------------------------------------------
// 3. Async thunks (talk to the server)
// ------------------------------------------------------------

// Login
export const login = createAsyncThunk('user/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/login', credentials);
    return res.data.user;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Register
export const register = createAsyncThunk('user/register', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/register', userData);
    return res.data.user;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Reset password
export const resetPassword = createAsyncThunk('user/resetPassword', async (email, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/reset-password', { email });
    return res.data.message;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// Change password (from the member profile)
export const changePassword = createAsyncThunk('user/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/auth/change-password', payload);
    return res.data.message;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// READ all users (admin)
export const getUsers = createAsyncThunk('user/getUsers', async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get('/api/users');
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// CREATE a user (admin)
export const addUser = createAsyncThunk('user/addUser', async (userData, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/users', userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE a user (admin): name, email, phone and role
export const updateUser = createAsyncThunk('user/updateUser', async ({ _id, ...userData }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/users/${_id}`, userData);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// UPDATE my own profile (any signed-in person): username, name, email, phone and picture
export const updateProfile = createAsyncThunk('user/updateProfile', async ({ _id, ...changes }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/profile/${_id}`, changes);
    return res.data;
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// DELETE a user (admin). The server also deletes their records.
export const deleteUser = createAsyncThunk('user/deleteUser', async (id, { rejectWithValue }) => {
  try {
    const res = await axios.delete(`/api/users/${id}`);
    return { id, message: res.data.message };
  } catch (err) {
    return rejectWithValue(getMessage(err));
  }
});

// ------------------------------------------------------------
// 4. Slice (state + reducers)
// ------------------------------------------------------------
const initialState = {
  user: null,     // the signed-in person
  users: [],      // all users (admin pages)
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

// Login and register both end with a signed-in user
const saveUser = (state, action) => {
  finishLoading(state);
  state.user = action.payload;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
};

// Reset password and change password both end with a message from the server
const saveMessage = (state, action) => {
  finishLoading(state);
  state.message = action.payload;
};

// A user was updated (by an admin, or on their own profile): replace them in the list,
// and if it is the signed-in person, the header shows the new details straight away
const saveUpdatedUser = (state, action) => {
  finishLoading(state);
  const index = state.users.findIndex((u) => u._id === action.payload._id);
  if (index !== -1) state.users[index] = { ...state.users[index], ...action.payload };
  if (state.user?._id === action.payload._id) {
    state.user = action.payload;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
  }
};

const UserSlice = createSlice({
  name: 'user',
  initialState: { ...initialState, user: loadUser() },

  reducers: {
    // Sign out: forget the user (every other slice also clears itself on logout)
    logout: () => {
      localStorage.removeItem(STORAGE_KEY);
      return initialState;
    },

    // Clear old success/error messages (called when a form opens or is submitted)
    resetStatus: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    }
  },

  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, startLoading)
      .addCase(login.fulfilled, saveUser)
      .addCase(login.rejected, setError)

      // Register
      .addCase(register.pending, startLoading)
      .addCase(register.fulfilled, saveUser)
      .addCase(register.rejected, setError)

      // Reset password
      .addCase(resetPassword.pending, startLoading)
      .addCase(resetPassword.fulfilled, saveMessage)
      .addCase(resetPassword.rejected, setError)

      // Change password
      .addCase(changePassword.pending, startLoading)
      .addCase(changePassword.fulfilled, saveMessage)
      .addCase(changePassword.rejected, setError)

      // READ users (admin)
      .addCase(getUsers.pending, startLoading)
      .addCase(getUsers.fulfilled, (state, action) => {
        finishLoading(state);
        state.users = action.payload;
      })
      .addCase(getUsers.rejected, setError)

      // CREATE user (admin): add the new user at the top of the list
      .addCase(addUser.pending, startLoading)
      .addCase(addUser.fulfilled, (state, action) => {
        finishLoading(state);
        state.users.unshift(action.payload);
      })
      .addCase(addUser.rejected, setError)

      // UPDATE user (admin)
      .addCase(updateUser.pending, startLoading)
      .addCase(updateUser.fulfilled, saveUpdatedUser)
      .addCase(updateUser.rejected, setError)

      // UPDATE my profile (any signed-in person)
      .addCase(updateProfile.pending, startLoading)
      .addCase(updateProfile.fulfilled, saveUpdatedUser)
      .addCase(updateProfile.rejected, setError)

      // DELETE user (admin): remove them from the list
      .addCase(deleteUser.pending, startLoading)
      .addCase(deleteUser.fulfilled, (state, action) => {
        finishLoading(state);
        state.users = state.users.filter((u) => u._id !== action.payload.id);
      })
      .addCase(deleteUser.rejected, setError);
  }
});

// ------------------------------------------------------------
// 5. Exports
// ------------------------------------------------------------
export const { logout, resetStatus } = UserSlice.actions;
export default UserSlice.reducer;
