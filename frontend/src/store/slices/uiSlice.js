import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  darkMode: false,
  sidebarOpen: false,
  toasts: [] // [{ id, message, type: 'success' | 'error' | 'info' }]
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleDarkMode: (state) => {
      state.darkMode = false;
      localStorage.removeItem('darkMode');
      document.documentElement.classList.remove('dark');
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    addToast: (state, action) => {
      const { message, type = 'info', duration = 3000 } = action.payload;
      const id = Date.now() + Math.random().toString(36).substr(2, 9);
      state.toasts.push({ id, message, type, duration });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter(toast => toast.id !== action.payload);
    }
  }
});

export const { toggleDarkMode, setSidebarOpen, addToast, removeToast } = uiSlice.actions;
export default uiSlice.reducer;
