import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  list: [],
  page: 1,
  totalPages: 1,
  loading: false,
  error: null,
  current: null,
  related: [],
  detailLoading: false,
  categories: [],
  admin: {
    list: [],
    page: 1,
    totalPages: 1,
    loading: false,
    error: null,
    current: null,
    saving: false
  }
};

export const fetchBlogs = createAsyncThunk(
  'blogs/fetchBlogs',
  async ({ page = 1, search = '', category = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/blogs', { params: { page, search, category } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load blogs');
    }
  }
);

export const fetchBlogBySlug = createAsyncThunk(
  'blogs/fetchBlogBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const res = await api.get(`/blogs/${slug}`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Blog not found');
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'blogs/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/blogs/categories');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load categories');
    }
  }
);

export const adminFetchBlogs = createAsyncThunk(
  'blogs/adminFetchBlogs',
  async ({ page = 1, search = '', status = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/blogs/admin/list', { params: { page, search, status } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load admin blogs');
    }
  }
);

export const adminFetchBlog = createAsyncThunk(
  'blogs/adminFetchBlog',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.get(`/blogs/admin/${id}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Blog not found');
    }
  }
);

export const createBlog = createAsyncThunk(
  'blogs/createBlog',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post('/blogs', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create blog');
    }
  }
);

export const updateBlog = createAsyncThunk(
  'blogs/updateBlog',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await api.put(`/blogs/${id}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update blog');
    }
  }
);

export const togglePublishBlog = createAsyncThunk(
  'blogs/togglePublish',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/blogs/${id}/toggle`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to toggle status');
    }
  }
);

export const deleteBlog = createAsyncThunk(
  'blogs/deleteBlog',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/blogs/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete blog');
    }
  }
);

const blogSlice = createSlice({
  name: 'blogs',
  initialState,
  reducers: {
    clearCurrentBlog: (state) => {
      state.current = null;
      state.related = [];
    },
    clearAdminCurrent: (state) => {
      state.admin.current = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBlogs.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchBlogs.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data;
        state.page = action.payload.page;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchBlogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchBlogBySlug.pending, (state) => {
        state.detailLoading = true;
        state.current = null;
        state.error = null;
      })
      .addCase(fetchBlogBySlug.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.current = action.payload.data;
        state.related = action.payload.related || [];
      })
      .addCase(fetchBlogBySlug.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload || [];
      })
      .addCase(adminFetchBlogs.pending, (state) => {
        state.admin.loading = true;
        state.admin.error = null;
      })
      .addCase(adminFetchBlogs.fulfilled, (state, action) => {
        state.admin.loading = false;
        state.admin.list = action.payload.data;
        state.admin.page = action.payload.page;
        state.admin.totalPages = action.payload.totalPages;
      })
      .addCase(adminFetchBlogs.rejected, (state, action) => {
        state.admin.loading = false;
        state.admin.error = action.payload;
      })
      .addCase(adminFetchBlog.fulfilled, (state, action) => {
        state.admin.current = action.payload;
      })
      .addCase(createBlog.pending, (state) => { state.admin.saving = true; })
      .addCase(createBlog.fulfilled, (state) => { state.admin.saving = false; })
      .addCase(createBlog.rejected, (state) => { state.admin.saving = false; })
      .addCase(updateBlog.pending, (state) => { state.admin.saving = true; })
      .addCase(updateBlog.fulfilled, (state, action) => {
        state.admin.saving = false;
        state.admin.current = action.payload;
      })
      .addCase(updateBlog.rejected, (state) => { state.admin.saving = false; })
      .addCase(togglePublishBlog.fulfilled, (state, action) => {
        const idx = state.admin.list.findIndex((b) => b._id === action.payload._id);
        if (idx >= 0) state.admin.list[idx] = { ...state.admin.list[idx], isPublished: action.payload.isPublished };
      })
      .addCase(deleteBlog.fulfilled, (state, action) => {
        state.admin.list = state.admin.list.filter((b) => b._id !== action.payload);
      });
  }
});

export const { clearCurrentBlog, clearAdminCurrent } = blogSlice.actions;
export default blogSlice.reducer;
