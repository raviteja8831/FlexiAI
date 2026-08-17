import React from 'react';
import { View, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Chip } from 'react-native-paper';
import { resolveMediaUrl } from '../utils/api';
import { colors } from '../utils/theme';

const STATUS_STYLE = {
  draft:            { bg: '#5F636820', fg: '#5F6368', label: 'Draft' },
  pending_approval: { bg: '#F9AB0020', fg: '#B26A00', label: 'Pending Approval' },
  approved:         { bg: '#18803820', fg: '#188038', label: 'Approved' },
  rejected:         { bg: '#D9302520', fg: '#D93025', label: 'Rejected' },
  inactive:         { bg: '#5F636820', fg: '#5F6368', label: 'Inactive' },
  suspended:        { bg: '#D9302520', fg: '#D93025', label: 'Suspended' },
};

function formatSpecs(place) {
  const template = place.flexieType?.spec_template || [];
  const specs = place.specs || {};
  return template
    .filter((f) => specs[f.key] !== undefined && specs[f.key] !== '' && specs[f.key] !== null)
    .slice(0, 4)
    .map((f) => {
      const val = specs[f.key];
      if (f.type === 'boolean') return val ? f.label : null;
      return `${f.label}: ${val}`;
    })
    .filter(Boolean);
}

function locationLine(place) {
  return [place.area?.name, place.city?.name, place.state?.name].filter(Boolean).join(', ') || 'Location not set';
}

// Shared listing card — used by owner's My Places, admin's Approvals/all-places,
// and (Phase 4) customer Browse. Always shows photo, location, type+specs,
// price and a live availability line so every screen renders it consistently.
export default function PlaceCard({ place, onPress, footer }) {
  const primaryImage = place.images?.find((i) => i.is_primary) || place.images?.[0];
  const thumbUrl = resolveMediaUrl(primaryImage?.thumbnail_url || primaryImage?.image_url);
  const statusStyle = STATUS_STYLE[place.status] || STATUS_STYLE.draft;
  const specs = formatSpecs(place);
  const available = place.availability?.status !== 'booked';

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.imageWrap}>
        {thumbUrl ? (
          <Image source={{ uri: thumbUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.imagePlaceholderIcon}>{place.flexieType?.icon || '🪧'}</Text>
          </View>
        )}
        <Chip compact style={[styles.statusChip, { backgroundColor: statusStyle.bg }]} textStyle={{ color: statusStyle.fg, fontSize: 11, fontWeight: '700' }}>
          {statusStyle.label}
        </Chip>
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.typeIcon}>{place.flexieType?.icon || '🪧'}</Text>
          <Text style={styles.title} numberOfLines={1}>{place.title}</Text>
          {place.ownership_type === 'government' && <Text style={styles.govBadge}>🏛️</Text>}
        </View>
        <Text style={styles.location} numberOfLines={1}>📍 {locationLine(place)}</Text>

        {specs.length > 0 && (
          <View style={styles.specRow}>
            {specs.map((s) => (
              <Chip key={s} compact style={styles.specChip} textStyle={styles.specChipText}>{s}</Chip>
            ))}
          </View>
        )}

        <View style={styles.bottomRow}>
          <Text style={styles.price}>
            {place.price_per_day ? `₹${Number(place.price_per_day).toLocaleString()}` : '—'}
            <Text style={styles.priceUnit}> / day</Text>
          </Text>
          <Text style={[styles.availability, { color: available ? colors.success : colors.error }]}>
            {available ? '● Available' : `● Booked until ${place.availability?.booked_until ? new Date(place.availability.booked_until).toLocaleDateString() : ''}`}
          </Text>
        </View>

        {place.status === 'rejected' && !!place.rejection_reason && (
          <Text style={styles.rejectionReason}>⚠️ {place.rejection_reason}</Text>
        )}

        {footer}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, marginBottom: 12, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 150 },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  imagePlaceholderIcon: { fontSize: 40 },
  statusChip: { position: 'absolute', top: 10, right: 10 },
  body: { padding: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typeIcon: { fontSize: 16 },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  govBadge: { fontSize: 14 },
  location: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  specRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  specChip: { backgroundColor: colors.primary + '10', height: 26 },
  specChipText: { fontSize: 10 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  price: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  priceUnit: { fontSize: 11, fontWeight: '400', color: colors.textSecondary },
  availability: { fontSize: 11, fontWeight: '600' },
  rejectionReason: { fontSize: 11, color: colors.error, marginTop: 8, fontStyle: 'italic' },
});
