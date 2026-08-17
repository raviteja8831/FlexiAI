// Web — uses the real Google Maps JavaScript API (@react-google-maps/api), not raw
// tile scraping, so satellite view here is ToS-compliant. Needs GOOGLE_MAPS_API_KEY
// (app.json `extra.googleMapsApiKey`, reused from AgriAI's existing key).
import React, { useCallback } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { GoogleMap, Marker as GMarker, Circle as GCircle, useJsApiLoader } from '@react-google-maps/api';

const API_KEY = Constants.expoConfig?.extra?.googleMapsApiKey;
const LIBRARIES = []; // module-level constant — must stay referentially stable across renders

const MAP_TYPE = { standard: 'roadmap', satellite: 'satellite', hybrid: 'hybrid', terrain: 'terrain' };

function zoomFromDelta(delta) {
  if (delta == null) return 12;
  if (delta < 0.01) return 16;
  if (delta < 0.05) return 14;
  if (delta < 0.5) return 10;
  return 6;
}

export function MapView({ style, initialRegion, onPress, mapType, children, scrollEnabled, zoomEnabled }) {
  const { isLoaded } = useJsApiLoader({ id: 'flexieai-google-map', googleMapsApiKey: API_KEY || '', libraries: LIBRARIES });

  const lat = initialRegion?.latitude ?? 17.385;
  const lng = initialRegion?.longitude ?? 78.487;
  const zoom = zoomFromDelta(initialRegion?.latitudeDelta);

  const handleClick = useCallback((e) => {
    onPress?.({ nativeEvent: { coordinate: { latitude: e.latLng.lat(), longitude: e.latLng.lng() } } });
  }, [onPress]);

  if (!API_KEY) {
    return (
      <View style={[{ alignItems: 'center', justifyContent: 'center', backgroundColor: '#eee', borderRadius: 12 }, style]}>
        <span style={{ color: '#666', fontSize: 13, padding: 12, textAlign: 'center' }}>
          Google Maps API key missing — set extra.googleMapsApiKey in app.json
        </span>
      </View>
    );
  }
  if (!isLoaded) {
    return <View style={[{ backgroundColor: '#eee', borderRadius: 12 }, style]} />;
  }

  return (
    <View style={[{ overflow: 'hidden', borderRadius: 12 }, style]}>
      <GoogleMap
        center={{ lat, lng }}
        zoom={zoom}
        mapContainerStyle={{ width: '100%', height: '100%' }}
        mapTypeId={MAP_TYPE[mapType] || 'roadmap'}
        onClick={onPress ? handleClick : undefined}
        options={{
          draggable: scrollEnabled !== false,
          zoomControl: zoomEnabled !== false,
          streetViewControl: false,
          fullscreenControl: false,
          mapTypeControl: false,
        }}
      >
        {children}
      </GoogleMap>
    </View>
  );
}

// Marker — adapts react-native-maps API { coordinate } → @react-google-maps/api { position }
export function Marker({ coordinate }) {
  if (!coordinate?.latitude) return null;
  return <GMarker position={{ lat: coordinate.latitude, lng: coordinate.longitude }} />;
}

// Circle — matches react-native-maps Circle props
export function Circle({ center, radius, strokeColor, fillColor, strokeWidth }) {
  if (!center?.latitude) return null;
  return (
    <GCircle
      center={{ lat: center.latitude, lng: center.longitude }}
      radius={radius}
      options={{
        strokeColor: strokeColor || '#1967D2',
        fillColor: fillColor || '#1967D250',
        strokeWeight: strokeWidth || 2,
        fillOpacity: 0.2,
        clickable: false,
      }}
    />
  );
}

export const DEFAULT_REGION = (lat, lng, delta = 0.05) => ({
  latitude: lat,
  longitude: lng,
  latitudeDelta: delta,
  longitudeDelta: delta,
});
