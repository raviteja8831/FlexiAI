import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import uiReducer from './uiSlice';
import bookingDraftReducer from './bookingDraftSlice';

export default configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    bookingDraft: bookingDraftReducer,
  },
});
