import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchPublicSiteContent = createAsyncThunk(
  'site/fetchPublic',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/site/content');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load site content');
    }
  }
);

export const fetchAdminSiteContent = createAsyncThunk(
  'site/fetchAdmin',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get('/admin/site');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load site settings');
    }
  }
);

export const updateSiteBanner = createAsyncThunk(
  'site/updateBanner',
  async (homeBanner, { rejectWithValue }) => {
    try {
      const res = await api.put('/admin/site', { homeBanner });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Update failed');
    }
  }
);

const uploadWithForm = (url, formData) => api.post(url, formData);

export const uploadBannerPoster = createAsyncThunk(
  'site/uploadBanner',
  async (file, { rejectWithValue }) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadWithForm('/admin/site/banner', fd);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Upload failed');
    }
  }
);

export const deleteHomeBannerPoster = createAsyncThunk(
  'site/deleteHomeBannerPoster',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.delete('/admin/site/banner');
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Delete failed');
    }
  }
);

export const uploadPromoPoster = createAsyncThunk(
  'site/uploadPoster',
  async ({ file, title, link }, { rejectWithValue }) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (title) fd.append('title', title);
      if (link) fd.append('link', link);
      const res = await uploadWithForm('/admin/site/posters', fd);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Upload failed');
    }
  }
);

export const uploadTeacherImage = createAsyncThunk(
  'site/uploadTeacher',
  async ({ file, name, role, subject, experience, profileUrl }, { rejectWithValue }) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (name) fd.append('name', name);
      if (role) fd.append('role', role);
      if (subject) fd.append('subject', subject);
      if (experience) fd.append('experience', experience);
      if (profileUrl) fd.append('profileUrl', profileUrl);
      const res = await uploadWithForm('/admin/site/teachers', fd);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Upload failed');
    }
  }
);

export const uploadStudentImage = createAsyncThunk(
  'site/uploadStudent',
  async ({ file, name, role }, { rejectWithValue }) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (name) fd.append('name', name);
      if (role) fd.append('role', role);
      const res = await uploadWithForm('/admin/site/students', fd);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Upload failed');
    }
  }
);

export const deleteSiteGalleryItem = createAsyncThunk(
  'site/deleteItem',
  async ({ type, id }, { rejectWithValue }) => {
    try {
      await api.delete(`/admin/site/${type}/${id}`);
      return { type, id };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Delete failed');
    }
  }
);

export const updateGalleryItem = createAsyncThunk(
  'site/updateGalleryItem',
  async ({ type, id, payload }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/admin/site/${type}/${id}`, payload);
      return { type, item: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Update failed');
    }
  }
);

export const replaceGalleryImage = createAsyncThunk(
  'site/replaceGalleryImage',
  async ({ type, id, file }, { rejectWithValue }) => {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadWithForm(`/admin/site/${type}/${id}/replace-image`, fd);
      return { type, item: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Replace failed');
    }
  }
);

export const toggleGalleryItem = createAsyncThunk(
  'site/toggleGalleryItem',
  async ({ type, id }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/admin/site/${type}/${id}/toggle`);
      return { type, item: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Toggle failed');
    }
  }
);

export const seedDefaultStudents = createAsyncThunk(
  'site/seedDefaultStudents',
  async ({ replace = false } = {}, { rejectWithValue }) => {
    try {
      const res = await api.post('/admin/site/students/seed-defaults', { replace });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Seed failed');
    }
  }
);

const initialState = {
  public: null,
  admin: null,
  loading: false,
  uploading: false,
  error: null,
};

const siteSlice = createSlice({
  name: 'site',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicSiteContent.pending, (s) => { s.loading = true; })
      .addCase(fetchPublicSiteContent.fulfilled, (s, a) => {
        s.loading = false;
        s.public = a.payload;
      })
      .addCase(fetchPublicSiteContent.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      })
      .addCase(fetchAdminSiteContent.fulfilled, (s, a) => {
        s.admin = a.payload;
      })
      .addCase(updateSiteBanner.fulfilled, (s, a) => {
        s.admin = a.payload;
        if (s.public) s.public.homeBanner = a.payload.homeBanner;
      })
      .addCase(uploadBannerPoster.pending, (s) => { s.uploading = true; })
      .addCase(uploadBannerPoster.fulfilled, (s, a) => {
        s.uploading = false;
        if (s.admin) s.admin.homeBanner = a.payload.homeBanner;
        if (s.public?.homeBanner) s.public.homeBanner.posterUrl = a.payload.posterUrl;
      })
      .addCase(uploadBannerPoster.rejected, (s) => { s.uploading = false; })
      .addCase(deleteHomeBannerPoster.fulfilled, (s, a) => {
        if (s.admin) s.admin.homeBanner = a.payload.homeBanner;
        if (s.public) s.public.homeBanner = a.payload.homeBanner;
      })
      .addCase(uploadPromoPoster.fulfilled, (s, a) => {
        if (s.admin) s.admin.promoPosters.push(a.payload);
      })
      .addCase(uploadTeacherImage.fulfilled, (s, a) => {
        if (s.admin) s.admin.teacherGallery.push(a.payload);
      })
      .addCase(uploadStudentImage.fulfilled, (s, a) => {
        if (s.admin) s.admin.studentGallery.push(a.payload);
        if (s.public && a.payload.active !== false) {
          s.public.studentGallery = [...(s.public.studentGallery || []), a.payload];
        }
      })
      .addCase(deleteSiteGalleryItem.fulfilled, (s, a) => {
        const { type, id } = a.payload;
        const map = { poster: 'promoPosters', teacher: 'teacherGallery', student: 'studentGallery' };
        const field = map[type];
        if (s.admin && field) {
          s.admin[field] = s.admin[field].filter((i) => String(i._id) !== String(id));
        }
        if (s.public && field) {
          s.public[field] = (s.public[field] || []).filter((i) => String(i._id) !== String(id));
        }
      })
      .addCase(updateGalleryItem.fulfilled, (s, a) => {
        const { type, item } = a.payload;
        const map = { poster: 'promoPosters', teacher: 'teacherGallery', student: 'studentGallery' };
        const field = map[type];
        const patch = (list) => list.map((i) => (String(i._id) === String(item._id) ? { ...i, ...item } : i));
        if (s.admin && field) s.admin[field] = patch(s.admin[field]);
        if (s.public && field) {
          s.public[field] = patch(s.public[field] || []).filter((i) => i.active !== false);
        }
      })
      .addCase(replaceGalleryImage.fulfilled, (s, a) => {
        const { type, item } = a.payload;
        const map = { poster: 'promoPosters', teacher: 'teacherGallery', student: 'studentGallery' };
        const field = map[type];
        const patch = (list) => list.map((i) => (String(i._id) === String(item._id) ? { ...i, ...item } : i));
        if (s.admin && field) s.admin[field] = patch(s.admin[field]);
        if (s.public && field) s.public[field] = patch(s.public[field] || []);
      })
      .addCase(toggleGalleryItem.fulfilled, (s, a) => {
        const { type, item } = a.payload;
        const map = { poster: 'promoPosters', teacher: 'teacherGallery', student: 'studentGallery' };
        const field = map[type];
        const patch = (list) => list.map((i) => (String(i._id) === String(item._id) ? { ...i, ...item } : i));
        if (s.admin && field) s.admin[field] = patch(s.admin[field]);
        if (s.public && field) {
          s.public[field] = patch(s.public[field] || []).filter((i) => i.active !== false);
        }
      })
      .addCase(seedDefaultStudents.fulfilled, (s, a) => {
        if (s.admin) s.admin.studentGallery = a.payload;
        if (s.public) s.public.studentGallery = a.payload.filter((i) => i.active !== false);
      });
  },
});

export default siteSlice.reducer;
