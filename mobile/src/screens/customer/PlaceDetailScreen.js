import React from 'react';
import { View, ScrollView, StyleSheet, Image } from 'react-native';
import { Text, Button, ActivityIndicator, Chip } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { placesAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { MapView, Marker, DEFAULT_REGION } from '../../components/PlatformMap';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

export default function PlaceDetailScreen({ route, navigation }) {
  const { placeId } = route.params;

  const { data: place, isLoading } = useQuery({
    queryKey: ['browse-place', placeId],
    queryFn: () => placesAPI.getOne(placeId).then((r) => r.data.place),
  });

  if (isLoading || !place) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const available = place.availability?.status !== 'booked';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {place.images?.length > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
          {place.images.map((img) => (
            <Image key={img.id} source={{ uri: resolveMediaUrl(img.image_url) }} style={styles.galleryImage} />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.gallery, styles.noImage]}>
          <Text style={{ fontSize: 48 }}>{place.flexieType?.icon || '🪧'}</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{place.ownership_type === 'government' ? '🏛️ ' : ''}{place.title}</Text>
          <Text style={[styles.availability, { color: available ? colors.success : colors.error }]}>
            {available ? '● Available' : `● Booked until ${place.availability?.booked_until ? new Date(place.availability.booked_until).toLocaleDateString() : ''}`}
          </Text>
        </View>
        <Text style={styles.typeLine}>{place.flexieType?.icon} {place.flexieType?.name}</Text>
        <Text style={styles.location}>📍 {[place.area?.name, place.city?.name, place.state?.name].filter(Boolean).join(', ')}</Text>
        {!!place.description && <Text style={styles.description}>{place.description}</Text>}

        <Text style={styles.sectionTitle}>Specs</Text>
        <View style={styles.specGrid}>
          {(place.flexieType?.spec_template || []).map((f) => {
            const val = place.specs?.[f.key];
            if (val === undefined || val === '' || val === null) return null;
            return <Chip key={f.key} style={styles.specChip}>{f.label}: {f.type === 'boolean' ? (val ? 'Yes' : 'No') : val}</Chip>;
          })}
        </View>

        <Text style={styles.sectionTitle}>Pricing</Text>
        <View style={styles.priceRow}>
          <PriceBox label="Per day" value={place.price_per_day} />
          <PriceBox label="Per week" value={place.price_per_week} />
          <PriceBox label="Per month" value={place.price_per_month} />
        </View>
        {place.min_booking_days > 1 && <Text style={styles.minDays}>Minimum booking: {place.min_booking_days} days</Text>}

        {place.latitude && place.longitude && (
          <>
            <Text style={styles.sectionTitle}>Location Preview</Text>
            <MapView
              style={styles.map}
              mapType="hybrid"
              initialRegion={DEFAULT_REGION(Number(place.latitude), Number(place.longitude), 0.02)}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker coordinate={{ latitude: Number(place.latitude), longitude: Number(place.longitude) }} title={place.title} />
            </MapView>
          </>
        )}

        <Button
          mode="contained"
          buttonColor={accent}
          disabled={!available}
          style={styles.bookBtn}
          contentStyle={{ paddingVertical: 6 }}
          onPress={() => navigation.navigate('BookingRequest', { placeId })}
        >
          {available ? 'Book This Place' : 'Currently Booked'}
        </Button>
      </View>
    </ScrollView>
  );
}

function PriceBox({ label, value }) {
  return (
    <View style={styles.priceBox}>
      <Text style={styles.priceValue}>{value ? `₹${Number(value).toLocaleString()}` : '—'}</Text>
      <Text style={styles.priceLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  gallery: { height: 240 },
  galleryImage: { width: 400, height: 240 },
  noImage: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border + '40' },
  content: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  availability: { fontSize: 11, fontWeight: '700' },
  typeLine: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  location: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  description: { fontSize: 14, color: colors.textPrimary, marginTop: 12, lineHeight: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: { backgroundColor: accent + '10' },
  priceRow: { flexDirection: 'row', gap: 10 },
  priceBox: { flex: 1, backgroundColor: '#fff', borderRadius: 10, padding: 12, alignItems: 'center' },
  priceValue: { fontWeight: '800', fontSize: 15, color: colors.textPrimary },
  priceLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  minDays: { fontSize: 12, color: colors.textSecondary, marginTop: 8 },
  map: { height: 180, borderRadius: 12 },
  bookBtn: { marginTop: 24, borderRadius: 10 },
});
