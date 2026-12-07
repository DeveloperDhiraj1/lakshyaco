import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  byCourse: {}, // { [courseId]: { lessons: [], hasPurchased, loading } }
  currentLesson: null,
  lessonLoading: false,
  saving: false
};

export const fetchLessonsForCourse = createAsyncThunk(
  'lessons/fetchForCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      const res = await api.get(`/lessons/course/${courseId}`);
      return { courseId, ...res.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load lessons');
    }
  }
);

export const fetchLesson = createAsyncThunk(
  'lessons/fetchOne',
  async (lessonId, { rejectWithValue }) => {
    try {
      const res = await api.get(`/lessons/${lessonId}`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load lesson');
    }
  }
);

export const markLessonComplete = createAsyncThunk(
  'lessons/markComplete',
  async (lessonId, { rejectWithValue }) => {
    try {
      const res = await api.post(`/lessons/${lessonId}/complete`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update progress');
    }
  }
);

export const adminCreateLesson = createAsyncThunk(
  'lessons/adminCreate',
  async ({ courseId, payload }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/lessons/course/${courseId}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create lesson');
    }
  }
);

export const adminUpdateLesson = createAsyncThunk(
  'lessons/adminUpdate',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await api.put(`/lessons/${id}`, payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update lesson');
    }
  }
);

export const adminDeleteLesson = createAsyncThunk(
  'lessons/adminDelete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/lessons/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete lesson');
    }
  }
);

const lessonSlice = createSlice({
  name: 'lessons',
  initialState,
  reducers: {
    clearCurrentLesson: (s) => { s.currentLesson = null; }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLessonsForCourse.pending, (s, a) => {
        const cid = a.meta.arg;
        s.byCourse[cid] = { ...(s.byCourse[cid] || {}), loading: true };
      })
      .addCase(fetchLessonsForCourse.fulfilled, (s, a) => {
        const { courseId, data, hasPurchased } = a.payload;
        s.byCourse[courseId] = { lessons: data, hasPurchased, loading: false };
      })
      .addCase(fetchLessonsForCourse.rejected, (s, a) => {
        const cid = a.meta.arg;
        s.byCourse[cid] = { ...(s.byCourse[cid] || {}), loading: false };
      })
      .addCase(fetchLesson.pending, (s) => { s.lessonLoading = true; s.currentLesson = null; })
      .addCase(fetchLesson.fulfilled, (s, a) => { s.lessonLoading = false; s.currentLesson = a.payload; })
      .addCase(fetchLesson.rejected, (s) => { s.lessonLoading = false; })
      .addCase(adminCreateLesson.pending, (s) => { s.saving = true; })
      .addCase(adminCreateLesson.fulfilled, (s) => { s.saving = false; })
      .addCase(adminCreateLesson.rejected, (s) => { s.saving = false; })
      .addCase(adminUpdateLesson.pending, (s) => { s.saving = true; })
      .addCase(adminUpdateLesson.fulfilled, (s) => { s.saving = false; })
      .addCase(adminUpdateLesson.rejected, (s) => { s.saving = false; });
  }
});

export const { clearCurrentLesson } = lessonSlice.actions;
export default lessonSlice.reducer;
