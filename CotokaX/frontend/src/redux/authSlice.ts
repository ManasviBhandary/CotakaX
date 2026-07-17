import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  id: number;
  username: string;
  email: string;
  roleName: string;
  isMfaEnabled: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  requiresMfa: boolean;
  mfaEmail: string | null;
}

// Initial state, restoring user details from localStorage
const storedToken = localStorage.getItem('cotokax_token');
const storedUser = localStorage.getItem('cotokax_user');

const initialState: AuthState = {
  user: storedUser ? JSON.parse(storedUser) : null,
  token: storedToken,
  isAuthenticated: !!storedToken,
  isLoading: false,
  error: null,
  requiresMfa: false,
  mfaEmail: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    authSuccess: (state, action: PayloadAction<{ token: string; user: User }>) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.requiresMfa = false;
      state.mfaEmail = null;
      state.error = null;
      
      localStorage.setItem('cotokax_token', action.payload.token);
      localStorage.setItem('cotokax_user', JSON.stringify(action.payload.user));
    },
    authFailure: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    setMfaRequired: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.requiresMfa = true;
      state.mfaEmail = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.requiresMfa = false;
      state.mfaEmail = null;
      state.error = null;
      
      localStorage.removeItem('cotokax_token');
      localStorage.removeItem('cotokax_user');
    },
    clearError: (state) => {
      state.error = null;
    }
  },
});

export const { authStart, authSuccess, authFailure, setMfaRequired, logout, clearError } = authSlice.actions;
export default authSlice.reducer;
export type { User };
