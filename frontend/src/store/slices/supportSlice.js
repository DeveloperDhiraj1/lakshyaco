import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  byCourse: {},
  saving: false,
  error: null
};

export const fetchTickets = createAsyncThunk(
  'support/fetch',
  async ({ courseId }, { rejectWithValue }) => {
    try {
      const res = await api.get(`/support/course/${courseId}`);
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load tickets');
    }
  }
);

export const createTicket = createAsyncThunk(
  'support/create',
  async ({ courseId, subject, message, lessonId, priority }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/support/course/${courseId}`, {
        subject, message, lessonId, priority
      }); 
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create ticket');
    }
  }
);

export const replyToTicket = createAsyncThunk(
  'support/reply',
  async ({ courseId, ticketId, message }, { rejectWithValue }) => {
    try {
      const res = await api.post(`/support/${ticketId}/reply`, { message });
      return { courseId, data: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to reply');
    }
  }
);

export const removeTicket = createAsyncThunk(
  'support/delete',
  async ({ courseId, ticketId }, { rejectWithValue }) => {
    try {
      await api.delete(`/support/${ticketId}`);
      return { courseId, ticketId };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete ticket');
    }
  }
);

const supportSlice = createSlice({
  name: 'support',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchTickets.pending, (s, a) => {
      const cid = a.meta.arg.courseId;
      s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: true };
    })
      .addCase(fetchTickets.fulfilled, (s, a) => {
        s.byCourse[a.payload.courseId] = { list: a.payload.data, loading: false };
      })
      .addCase(fetchTickets.rejected, (s, a) => {
        const cid = a.meta.arg.courseId;
        s.byCourse[cid] = { ...(s.byCourse[cid] || { list: [] }), loading: false };
        s.error = a.payload;
      })
      .addCase(createTicket.pending, (s) => { s.saving = true; })
      .addCase(createTicket.fulfilled, (s, a) => {
        s.saving = false;
        const { courseId, data } = a.payload;
        const bucket = s.byCourse[courseId] || { list: [], loading: false };
        bucket.list = [data, ...bucket.list];
        s.byCourse[courseId] = bucket;
      })
      .addCase(createTicket.rejected, (s) => { s.saving = false; })
      .addCase(replyToTicket.fulfilled, (s, a) => {
        const { courseId, data } = a.payload;
        const bucket = s.byCourse[courseId];
        if (!bucket) return;
        const idx = bucket.list.findIndex((t) => t._id === data._id);
        if (idx >= 0) bucket.list[idx] = data;
      })
      .addCase(removeTicket.fulfilled, (s, a) => {
        const { courseId, ticketId } = a.payload;
        const bucket = s.byCourse[courseId];
        if (!bucket) return;
        bucket.list = bucket.list.filter((t) => t._id !== ticketId);
      });
  }
});

export default supportSlice.reducer;
