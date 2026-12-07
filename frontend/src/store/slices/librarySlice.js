import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

import { LIBRARY_TYPES } from '../../constants/categories';

export const LIBRARY_CATEGORIES = LIBRARY_TYPES.map((t) => ({ id: t.slug, label: t.label }));

const initialState = {
  list: [],
  page: 1,
  totalPages: 1,
  total: 0,
  loading: false,
  error: null,
  categoryCounts: {},

  current: null,
  detailLoading: false,

  mine: [],
  mineLoading: false,

  admin: {
    list: [],
    page: 1,
    totalPages: 1,
    loading: false,
    stats: null
  },

  uploading: false,
  moderating: false
};

export const fetchLibrary = createAsyncThunk(
  'library/fetch',
  async ({ page = 1, search = '', category = '', subject = '', premium = '', sort = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/library', {
        params: { page, search, category, subject, premium, sort }
      });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load library');
    }
  }
);

export const fetchCategoryCounts = createAsyncThunk(
  'library/categoryCounts',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/library/categories');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load categories');
    }
  }
);

export const fetchResourceBySlug = createAsyncThunk(
  'library/fetchOne',
  async (slug, { rejectWithValue }) => {
    try {
      const res = await api.get(`/library/${slug}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Resource not found');
    }
  }
);

export const recordResourceDownload = createAsyncThunk(
  'library/recordDownload',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.post(`/library/${id}/download`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Download failed');
    }
  }
);

export const uploadResource = createAsyncThunk(
  'library/upload',
  async (formData, { rejectWithValue }) => {
    try {
      const res = await api.post('/library', formData);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Upload failed');
    }
  }
);

export const fetchMyResources = createAsyncThunk(
  'library/fetchMine',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/library/mine/list');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load your uploads');
    }
  }
);

export const adminFetchLibrary = createAsyncThunk(
  'library/adminFetch',
  async ({ page = 1, status = '', category = '', search = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/library/admin/list', { params: { page, status, category, search } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load admin list');
    }
  }
);

export const adminFetchStats = createAsyncThunk(
  'library/adminStats',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/library/admin/stats');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load stats');
    }
  }
);

export const moderateResource = createAsyncThunk(
  'library/moderate',
  async ({ id, action, reason }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/library/${id}/moderate`, { action, reason });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Moderation failed');
    }
  }
);

export const deleteResource = createAsyncThunk(
  'library/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/library/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Delete failed');
    }
  }
);

const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    clearCurrentResource: (s) => { s.current = null; }
  },
  extraReducers: (b) => {
    b.addCase(fetchLibrary.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchLibrary.fulfilled, (s, a) => {
        s.loading = false;
        s.list = a.payload.data;
        s.page = a.payload.page;
        s.totalPages = a.payload.totalPages;
        s.total = a.payload.total;
      })
      .addCase(fetchLibrary.rejected, (s, a) => { s.loading = false; s.error = a.payload; })

      .addCase(fetchCategoryCounts.fulfilled, (s, a) => {
        s.categoryCounts = a.payload?.counts || {};
      })

      .addCase(fetchResourceBySlug.pending, (s) => {
        s.detailLoading = true; s.current = null;
      })
      .addCase(fetchResourceBySlug.fulfilled, (s, a) => {
        s.detailLoading = false; s.current = a.payload;
      })
      .addCase(fetchResourceBySlug.rejected, (s, a) => {
        s.detailLoading = false; s.error = a.payload;
      })

      .addCase(recordResourceDownload.fulfilled, (s, a) => {
        if (s.current && a.payload?.fileUrl) {
          s.current.downloads = a.payload.downloads;
          s.current.fileUrl = a.payload.fileUrl;
          s.current.locked = false;
        }
      })

      .addCase(uploadResource.pending, (s) => { s.uploading = true; })
      .addCase(uploadResource.fulfilled, (s, a) => {
        s.uploading = false;
        s.mine = [a.payload, ...s.mine];
      })
      .addCase(uploadResource.rejected, (s) => { s.uploading = false; })

      .addCase(fetchMyResources.pending, (s) => { s.mineLoading = true; })
      .addCase(fetchMyResources.fulfilled, (s, a) => {
        s.mineLoading = false; s.mine = a.payload || [];
      })
      .addCase(fetchMyResources.rejected, (s) => { s.mineLoading = false; })

      .addCase(adminFetchLibrary.pending, (s) => { s.admin.loading = true; })
      .addCase(adminFetchLibrary.fulfilled, (s, a) => {
        s.admin.loading = false;
        s.admin.list = a.payload.data;
        s.admin.page = a.payload.page;
        s.admin.totalPages = a.payload.totalPages;
      })
      .addCase(adminFetchLibrary.rejected, (s) => { s.admin.loading = false; })

      .addCase(adminFetchStats.fulfilled, (s, a) => { s.admin.stats = a.payload; })

      .addCase(moderateResource.pending, (s) => { s.moderating = true; })
      .addCase(moderateResource.fulfilled, (s, a) => {
        s.moderating = false;
        const updated = a.payload;
        const idx = s.admin.list.findIndex((d) => d._id === updated._id);
        if (idx >= 0) s.admin.list[idx] = updated;
      })
      .addCase(moderateResource.rejected, (s) => { s.moderating = false; })

      .addCase(deleteResource.fulfilled, (s, a) => {
        s.admin.list = s.admin.list.filter((d) => d._id !== a.payload);
        s.mine = s.mine.filter((d) => d._id !== a.payload);
      });
  }
});

export const { clearCurrentResource } = librarySlice.actions;
export default librarySlice.reducer;
