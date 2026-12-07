import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import testReducer from './slices/testSlice';
import uiReducer from './slices/uiSlice';
import blogReducer from './slices/blogSlice';
import courseReducer from './slices/courseSlice';
import lessonReducer from './slices/lessonSlice';
import liveClassReducer from './slices/liveClassSlice';
import purchaseReducer from './slices/purchaseSlice';
import noteReducer from './slices/noteSlice';
import commentReducer from './slices/commentSlice';
import supportReducer from './slices/supportSlice';
import libraryReducer from './slices/librarySlice';
import siteReducer from './slices/siteSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    test: testReducer,
    ui: uiReducer,
    blogs: blogReducer,
    courses: courseReducer,
    lessons: lessonReducer,
    liveClasses: liveClassReducer,
    purchases: purchaseReducer,
    notes: noteReducer,
    comments: commentReducer,
    support: supportReducer,
    library: libraryReducer,
    site: siteReducer,
  }
});

export default store;
