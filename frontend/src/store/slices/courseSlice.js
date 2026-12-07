import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  list: [],
  page: 1,
  totalPages: 1,
  loading: false,
  error: null,
  current: null,
  currentLessons: [],
  hasPurchased: false,
  detailLoading: false,
  categories: [],
  featured: [],
  latest: [],
  stats: { totalCourses: 0, totalEnrollments: 0, totalInstructors: 0, totalLessons: 0 },
  myCourses: [],
  myCoursesLoading: false,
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

// Public — list / search / filter
export const fetchCourses = createAsyncThunk(
  'courses/fetchCourses',
  async ({ page = 1, search = '', category = '', level = '', sort = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses', { params: { page, search, category, level, sort } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load courses');
    }
  }
);

export const fetchCourseBySlug = createAsyncThunk(
  'courses/fetchCourseBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const res = await api.get(`/courses/${slug}`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Course not found');
    }
  }
);

export const fetchCourseCategories = createAsyncThunk(
  'courses/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/categories');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load categories');
    }
  }
);

export const fetchFeaturedCourses = createAsyncThunk(
  'courses/fetchFeatured',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/featured');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load featured courses');
    }
  }
);

export const fetchLatestCourses = createAsyncThunk(
  'courses/fetchLatest',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses', { params: { page: 1, limit: 6 } });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load latest courses');
    }
  }
);

export const fetchCourseStats = createAsyncThunk(
  'courses/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/stats');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load stats');
    }
  }
);

export const fetchMyCourses = createAsyncThunk(
  'courses/fetchMyCourses',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/my-courses');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load my courses');
    }
  }
);

// Admin
export const adminFetchCourses = createAsyncThunk(
  'courses/adminFetch',
  async ({ page = 1, search = '', status = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/admin/list', { params: { page, search, status } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load courses');
    }
  }
);

export const adminFetchCourse = createAsyncThunk(
  'courses/adminFetchOne',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.get(`/courses/admin/${id}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Course not found');
    }
  }
);

export const createCourse = createAsyncThunk(
  'courses/create',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post('/courses', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create course');
    }
  }
);

export const updateCourse = createAsyncThunk(
  'courses/update',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await api.put(`/courses/${id}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update course');
    }
  }
);

export const deleteCourse = createAsyncThunk(
  'courses/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/courses/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete course');
    }
  }
);

export const toggleCourseStatus = createAsyncThunk(
  'courses/toggleStatus',
  async (id, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/courses/${id}/toggle`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to toggle status');
    }
  }
);

const courseSlice = createSlice({
  name: 'courses',
  initialState,
  reducers: {
    clearCurrentCourse: (state) => {
      state.current = null;
      state.currentLessons = [];
      state.hasPurchased = false;
    },
    clearAdminCurrentCourse: (state) => {
      state.admin.current = null;
    },
    setHasPurchased: (state, action) => {
      state.hasPurchased = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchCourses.fulfilled, (s, a) => {
        s.loading = false;
        s.list = a.payload.data;
        s.page = a.payload.page;
        s.totalPages = a.payload.totalPages;
      })
      .addCase(fetchCourses.rejected, (s, a) => { s.loading = false; s.error = a.payload; })

      .addCase(fetchCourseBySlug.pending, (s) => {
        s.detailLoading = true;
        s.current = null;
        s.currentLessons = [];
        s.error = null;
      })
      .addCase(fetchCourseBySlug.fulfilled, (s, a) => {
        s.detailLoading = false;
        s.current = a.payload.data;
        s.currentLessons = a.payload.lessons || [];
        s.hasPurchased = !!a.payload.hasPurchased;
      })
      .addCase(fetchCourseBySlug.rejected, (s, a) => { s.detailLoading = false; s.error = a.payload; })

      .addCase(fetchCourseCategories.fulfilled, (s, a) => { s.categories = a.payload || []; })
      .addCase(fetchFeaturedCourses.fulfilled, (s, a) => { s.featured = a.payload || []; })
      .addCase(fetchLatestCourses.fulfilled, (s, a) => { s.latest = a.payload || []; })
      .addCase(fetchCourseStats.fulfilled, (s, a) => { s.stats = a.payload || s.stats; })

      .addCase(fetchMyCourses.pending, (s) => { s.myCoursesLoading = true; })
      .addCase(fetchMyCourses.fulfilled, (s, a) => {
        s.myCoursesLoading = false;
        s.myCourses = a.payload || [];
      })
      .addCase(fetchMyCourses.rejected, (s) => { s.myCoursesLoading = false; })

      .addCase(adminFetchCourses.pending, (s) => { s.admin.loading = true; s.admin.error = null; })
      .addCase(adminFetchCourses.fulfilled, (s, a) => {
        s.admin.loading = false;
        s.admin.list = a.payload.data;
        s.admin.page = a.payload.page;
        s.admin.totalPages = a.payload.totalPages;
      })
      .addCase(adminFetchCourses.rejected, (s, a) => { s.admin.loading = false; s.admin.error = a.payload; })

      .addCase(adminFetchCourse.fulfilled, (s, a) => { s.admin.current = a.payload; })
      .addCase(createCourse.pending, (s) => { s.admin.saving = true; })
      .addCase(createCourse.fulfilled, (s) => { s.admin.saving = false; })
      .addCase(createCourse.rejected, (s) => { s.admin.saving = false; })
      .addCase(updateCourse.pending, (s) => { s.admin.saving = true; })
      .addCase(updateCourse.fulfilled, (s, a) => { s.admin.saving = false; s.admin.current = a.payload; })
      .addCase(updateCourse.rejected, (s) => { s.admin.saving = false; })
      .addCase(toggleCourseStatus.fulfilled, (s, a) => {
        const idx = s.admin.list.findIndex((c) => c._id === a.payload._id);
        if (idx >= 0) s.admin.list[idx] = { ...s.admin.list[idx], status: a.payload.status };
      })
      .addCase(deleteCourse.fulfilled, (s, a) => {
        s.admin.list = s.admin.list.filter((c) => c._id !== a.payload);
      });
  }
});

export const { clearCurrentCourse, clearAdminCurrentCourse, setHasPurchased } = courseSlice.actions;
export default courseSlice.reducer;
