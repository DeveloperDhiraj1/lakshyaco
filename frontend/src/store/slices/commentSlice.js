import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  byCourse: {}, // { [courseId]: { list: [], loading } }
  posting: false,
  error: null
};

export const fetchComments = createAsyncThunk(
  'comments/fetch',
  async ({ courseId, lessonId } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get(`/comments/course/${courseId}`, {
        params: lessonId ? { lessonId } : {}
      });
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load comments');
    }
  }
);

export const postComment = createAsyncThunk(
  'comments/post',
  async ({ courseId, text, lessonId, parentId }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/comments/course/${courseId}`, {
        text, lessonId, parentId
      });
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to post comment');
    }
  }
);

export const removeComment = createAsyncThunk(
  'comments/delete',
  async ({ courseId, commentId }, { rejectWithValue }) => {
    try {
      await api.delete(`/comments/${commentId}`);
      return { courseId, commentId };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete comment');
    }
  }
);

export const likeComment = createAsyncThunk(
  'comments/like',
  async ({ courseId, commentId }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/comments/${commentId}/like`);
      return { courseId, commentId, ...res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to like');
    }
  }
);

const commentSlice = createSlice({
  name: 'comments',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchComments.pending, (s, a) => {
      const cid = a.meta.arg.courseId;
      s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: true };
    })
      .addCase(fetchComments.fulfilled, (s, a) => {
        s.byCourse[a.payload.courseId] = { list: a.payload.data, loading: false };
      })
      .addCase(fetchComments.rejected, (s, a) => {
        const cid = a.meta.arg.courseId;
        s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: false };
        s.error = a.payload;
      })
      .addCase(postComment.pending, (s) => { s.posting = true; })
      .addCase(postComment.fulfilled, (s, a) => {
        s.posting = false;
        const { courseId, data } = a.payload;
        const bucket = s.byCourse[courseId] || { list: [], loading: false };
        if (data.parent) {
          const parent = bucket.list.find((c) => c._id === String(data.parent));
          if (parent) {
            parent.replies = [...(parent.replies || []), data];
          }
        } else {
          bucket.list = [{ ...data, replies: [] }, ...bucket.list];
        }
        s.byCourse[courseId] = bucket;
      })
      .addCase(postComment.rejected, (s) => { s.posting = false; })
      .addCase(removeComment.fulfilled, (s, a) => {
        const { courseId, commentId } = a.payload;
        const bucket = s.byCourse[courseId];
        if (!bucket) return;
        bucket.list = bucket.list
          .filter((c) => c._id !== commentId)
          .map((c) => ({ ...c, replies: (c.replies || []).filter((r) => r._id !== commentId) }));
      })
      .addCase(likeComment.fulfilled, (s, a) => {
        const { courseId, commentId, likes } = a.payload;
        const bucket = s.byCourse[courseId];
        if (!bucket) return;
        for (const c of bucket.list) {
          if (c._id === commentId) c.likesCount = likes;
          for (const r of (c.replies || [])) {
            if (r._id === commentId) r.likesCount = likes;
          }
        }
      });
  }
});

export default commentSlice.reducer;
