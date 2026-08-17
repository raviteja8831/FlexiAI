import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  placeId: null,
  place: null,
  startDate: null,
  endDate: null,
  totalDays: 0,
  subtotalAmount: 0,
  totalAmount: 0,
};

const bookingDraftSlice = createSlice({
  name: 'bookingDraft',
  initialState,
  reducers: {
    startDraft(state, { payload }) {
      state.placeId = payload.place.id;
      state.place = payload.place;
      state.startDate = null;
      state.endDate = null;
      state.totalDays = 0;
      state.subtotalAmount = 0;
      state.totalAmount = 0;
    },
    setDraftDates(state, { payload }) {
      state.startDate = payload.startDate;
      state.endDate = payload.endDate;
      state.totalDays = payload.totalDays;
      state.subtotalAmount = payload.subtotalAmount;
      state.totalAmount = payload.totalAmount;
    },
    clearDraft() {
      return initialState;
    },
  },
});

export const { startDraft, setDraftDates, clearDraft } = bookingDraftSlice.actions;
export default bookingDraftSlice.reducer;
