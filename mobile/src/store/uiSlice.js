import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    browseViewMode: 'list', // 'list' | 'map'
    satelliteView: false,
  },
  reducers: {
    setBrowseViewMode(state, { payload }) {
      state.browseViewMode = payload;
    },
    toggleSatelliteView(state) {
      state.satelliteView = !state.satelliteView;
    },
  },
});

export const { setBrowseViewMode, toggleSatelliteView } = uiSlice.actions;
export default uiSlice.reducer;
