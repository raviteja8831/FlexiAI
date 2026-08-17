import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const loadStoredAuth = createAsyncThunk('auth/loadStored', async () => {
  try {
    const [token, userStr] = await Promise.all([
      AsyncStorage.getItem('token'),
      AsyncStorage.getItem('user'),
    ]);
    return { token, user: userStr ? JSON.parse(userStr) : null };
  } catch {
    return { token: null, user: null };
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: null, user: null, isAuthenticated: false, loaded: false },
  reducers: {
    setCredentials(state, { payload }) {
      state.token = payload.token;
      const merged = { ...(state.user || {}), ...payload.user };
      if (merged.name && merged.name !== merged.phone) {
        merged.onboarded = true;
      }
      state.user = merged;
      state.isAuthenticated = true;
      state.loaded = true;
      AsyncStorage.setItem('token', payload.token).catch(() => {});
      AsyncStorage.setItem('user', JSON.stringify(state.user)).catch(() => {});
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.loaded = true;
      AsyncStorage.multiRemove(['token', 'user']).catch(() => {});
    },
    updateUser(state, { payload }) {
      state.user = { ...state.user, ...payload };
      if (state.user.name && state.user.name !== state.user.phone) {
        state.user.onboarded = true;
      }
      AsyncStorage.setItem('user', JSON.stringify(state.user)).catch(() => {});
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadStoredAuth.pending, (state) => {
        state.loaded = false;
      })
      .addCase(loadStoredAuth.fulfilled, (state, { payload }) => {
        state.token = payload.token;
        state.user = payload.user;
        state.isAuthenticated = !!payload.token;
        state.loaded = true;
      })
      .addCase(loadStoredAuth.rejected, (state) => {
        state.loaded = true;
      });
  },
});

export const { setCredentials, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;
