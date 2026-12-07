import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  byCourse: {}, // { [courseId]: { list: [], loading } }
  uploading: false,
  error: null
};

export const fetchNotes = createAsyncThunk(
  'notes/fetch',
  async ({ courseId, lessonId } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get(`/notes/course/${courseId}`, {
        params: lessonId ? { lessonId } : {}
      });
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load notes');
    }
  }
);

export const uploadNote = createAsyncThunk(
  'notes/upload',
  async ({ courseId, formData }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/notes/course/${courseId}`, formData);
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to upload note');
    }
  }
);

export const deleteNote = createAsyncThunk(
  'notes/delete',
  async ({ courseId, noteId }, { rejectWithValue }) => {
    try {
      await api.delete(`/notes/${noteId}`);
      return { courseId, noteId };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete note');
    }
  }
);

const noteSlice = createSlice({
  name: 'notes',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchNotes.pending, (s, a) => {
      const cid = a.meta.arg.courseId;
      s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: true };
    })
      .addCase(fetchNotes.fulfilled, (s, a) => {
        s.byCourse[a.payload.courseId] = { list: a.payload.data, loading: false };
      })
      .addCase(fetchNotes.rejected, (s, a) => {
        const cid = a.meta.arg.courseId;
        s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: false };
        s.error = a.payload;
      })
      .addCase(uploadNote.pending, (s) => { s.uploading = true; s.error = null; })
      .addCase(uploadNote.fulfilled, (s, a) => {
        s.uploading = false;
        const cid = a.payload.courseId;
        const bucket = s.byCourse[cid] || { list: [], loading: false };
        bucket.list = [a.payload.data, ...bucket.list];
        s.byCourse[cid] = bucket;
      })
      .addCase(uploadNote.rejected, (s, a) => { s.uploading = false; s.error = a.payload; })
      .addCase(deleteNote.fulfilled, (s, a) => {
        const { courseId, noteId } = a.payload;
        if (s.byCourse[courseId]) {
          s.byCourse[courseId].list = s.byCourse[courseId].list.filter((n) => n._id !== noteId);
        }
      });
  }
});

export default noteSlice.reducer;
