import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  list: [],
  page: 1,
  totalPages: 1,
  loading: false,
  upcoming: [],
  current: null,
  detailLoading: false,
  admin: {
    list: [],
    page: 1,
    totalPages: 1,
    loading: false,
    saving: false
  }
};

export const fetchLiveClasses = createAsyncThunk(
  'liveClasses/fetch',
  async ({ filter = '', page = 1, courseId = '', category = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/live-classes', { params: { filter, page, courseId, category } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load live classes');
    }
  }
);

export const fetchUpcomingLiveClasses = createAsyncThunk(
  'liveClasses/upcoming',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/live-classes/upcoming');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load upcoming live classes');
    }
  }
);

export const fetchLiveClass = createAsyncThunk(
  'liveClasses/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.get(`/live-classes/${id}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Live class not found');
    }
  }
);

export const joinLiveClass = createAsyncThunk(
  'liveClasses/join',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.post(`/live-classes/${id}/join`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Cannot join class');
    }
  }
);

export const adminFetchLiveClasses = createAsyncThunk(
  'liveClasses/adminFetch',
  async ({ page = 1, search = '', status = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/live-classes/admin/list', { params: { page, search, status } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load');
    }
  }
);

export const createLiveClass = createAsyncThunk(
  'liveClasses/create',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post('/live-classes', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create');
    }
  }
);

export const updateLiveClass = createAsyncThunk(
  'liveClasses/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await api.put(`/live-classes/${id}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update');
    }
  }
);

export const deleteLiveClass = createAsyncThunk(
  'liveClasses/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/live-classes/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete');
    }
  }
);

const liveClassSlice = createSlice({
  name: 'liveClasses',
  initialState,
  reducers: {
    clearCurrentLiveClass: (s) => { s.current = null; }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLiveClasses.pending, (s) => { s.loading = true; })
      .addCase(fetchLiveClasses.fulfilled, (s, a) => {
        s.loading = false;
        s.list = a.payload.data;
        s.page = a.payload.page;
        s.totalPages = a.payload.totalPages;
      })
      .addCase(fetchLiveClasses.rejected, (s) => { s.loading = false; })
      .addCase(fetchUpcomingLiveClasses.fulfilled, (s, a) => { s.upcoming = a.payload || []; })
      .addCase(fetchLiveClass.pending, (s) => { s.detailLoading = true; s.current = null; })
      .addCase(fetchLiveClass.fulfilled, (s, a) => { s.detailLoading = false; s.current = a.payload; })
      .addCase(fetchLiveClass.rejected, (s) => { s.detailLoading = false; })
      .addCase(adminFetchLiveClasses.pending, (s) => { s.admin.loading = true; })
      .addCase(adminFetchLiveClasses.fulfilled, (s, a) => {
        s.admin.loading = false;
        s.admin.list = a.payload.data;
        s.admin.page = a.payload.page;
        s.admin.totalPages = a.payload.totalPages;
      })
      .addCase(adminFetchLiveClasses.rejected, (s) => { s.admin.loading = false; })
      .addCase(createLiveClass.pending, (s) => { s.admin.saving = true; })
      .addCase(createLiveClass.fulfilled, (s) => { s.admin.saving = false; })
      .addCase(createLiveClass.rejected, (s) => { s.admin.saving = false; })
      .addCase(updateLiveClass.pending, (s) => { s.admin.saving = true; })
      .addCase(updateLiveClass.fulfilled, (s) => { s.admin.saving = false; })
      .addCase(updateLiveClass.rejected, (s) => { s.admin.saving = false; })
      .addCase(deleteLiveClass.fulfilled, (s, a) => {
        s.admin.list = s.admin.list.filter((c) => c._id !== a.payload);
      });
  }
});

export const { clearCurrentLiveClass } = liveClassSlice.actions;
export default liveClassSlice.reducer;
