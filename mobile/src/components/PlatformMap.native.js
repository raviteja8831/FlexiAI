// Native (iOS / Android) — uses react-native-maps. mapType="satellite"/"hybrid" is
// built into the OS map SDK here, no API key needed on this side.
export { default as MapView, Marker, Circle } from 'react-native-maps';

export const DEFAULT_REGION = (lat, lng, delta = 0.05) => ({
  latitude: lat,
  longitude: lng,
  latitudeDelta: delta,
  longitudeDelta: delta,
});
