import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  admin: {
    payments: [],
    paymentsPage: 1,
    paymentsTotalPages: 1,
    paymentsSummary: [],
    paymentsLoading: false,
    purchases: [],
    purchasesPage: 1,
    purchasesTotalPages: 1,
    purchasesLoading: false
  },
  checkoutLoading: false,
  verifyLoading: false
};

export const createCourseOrder = createAsyncThunk(
  'purchases/createOrder',
  async (courseId, { rejectWithValue }) => {
    try {
      const res = await api.post(`/courses/${courseId}/checkout`);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Checkout failed');
    }
  }
);

export const verifyCoursePayment = createAsyncThunk(
  'purchases/verify',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post('/courses/payment/verify', payload);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Verification failed');
    }
  }
);

export const adminFetchPayments = createAsyncThunk(
  'purchases/adminFetchPayments',
  async ({ page = 1, status = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/admin/payments', { params: { page, status } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load payments');
    }
  }
);

export const adminFetchPurchases = createAsyncThunk(
  'purchases/adminFetchPurchases',
  async ({ page = 1, status = '' } = {}, { rejectWithValue }) => {
    try {
      const res = await api.get('/courses/admin/purchases', { params: { page, status } });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load purchases');
    }
  }
);

export const adminUpdatePurchase = createAsyncThunk(
  'purchases/adminUpdatePurchase',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const res = await api.put(`/courses/admin/purchases/${id}`, { status });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update');
    }
  }
);

const purchaseSlice = createSlice({
  name: 'purchases',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createCourseOrder.pending, (s) => { s.checkoutLoading = true; })
      .addCase(createCourseOrder.fulfilled, (s) => { s.checkoutLoading = false; })
      .addCase(createCourseOrder.rejected, (s) => { s.checkoutLoading = false; })
      .addCase(verifyCoursePayment.pending, (s) => { s.verifyLoading = true; })
      .addCase(verifyCoursePayment.fulfilled, (s) => { s.verifyLoading = false; })
      .addCase(verifyCoursePayment.rejected, (s) => { s.verifyLoading = false; })

      .addCase(adminFetchPayments.pending, (s) => { s.admin.paymentsLoading = true; })
      .addCase(adminFetchPayments.fulfilled, (s, a) => {
        s.admin.paymentsLoading = false;
        s.admin.payments = a.payload.data;
        s.admin.paymentsPage = a.payload.page;
        s.admin.paymentsTotalPages = a.payload.totalPages;
        s.admin.paymentsSummary = a.payload.summary || [];
      })
      .addCase(adminFetchPayments.rejected, (s) => { s.admin.paymentsLoading = false; })

      .addCase(adminFetchPurchases.pending, (s) => { s.admin.purchasesLoading = true; })
      .addCase(adminFetchPurchases.fulfilled, (s, a) => {
        s.admin.purchasesLoading = false;
        s.admin.purchases = a.payload.data;
        s.admin.purchasesPage = a.payload.page;
        s.admin.purchasesTotalPages = a.payload.totalPages;
      })
      .addCase(adminFetchPurchases.rejected, (s) => { s.admin.purchasesLoading = false; })

      .addCase(adminUpdatePurchase.fulfilled, (s, a) => {
        const idx = s.admin.purchases.findIndex((p) => p._id === a.payload._id);
        if (idx >= 0) s.admin.purchases[idx] = { ...s.admin.purchases[idx], status: a.payload.status };
      });
  }
});

export default purchaseSlice.reducer;
