import React from 'react';
import { View, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Chip } from 'react-native-paper';
import { resolveMediaUrl } from '../utils/api';
import { colors } from '../utils/theme';

const STATUS_STYLE = {
  pending:          { bg: '#F9AB0020', fg: '#B26A00', label: 'Pending' },
  approved:         { bg: '#18803820', fg: '#188038', label: 'Approved' },
  rejected:         { bg: '#D9302520', fg: '#D93025', label: 'Rejected' },
  payment_pending:  { bg: '#F9AB0020', fg: '#B26A00', label: 'Payment Pending' },
  paid:             { bg: '#18803820', fg: '#188038', label: 'Paid' },
  active:           { bg: '#1967D220', fg: '#1967D2', label: 'Active' },
  completed:        { bg: '#5F636820', fg: '#5F6368', label: 'Completed' },
  cancelled:        { bg: '#5F636820', fg: '#5F6368', label: 'Cancelled' },
  expired:          { bg: '#5F636820', fg: '#5F6368', label: 'Expired' },
};

// Shared booking row — used by customer's My Bookings and owner's Requests screens.
export default function BookingCard({ booking, onPress, footer, subtitle }) {
  const place = booking.place;
  const primaryImage = place?.images?.[0];
  const thumbUrl = resolveMediaUrl(primaryImage?.thumbnail_url || primaryImage?.image_url);
  const statusStyle = STATUS_STYLE[booking.status] || STATUS_STYLE.pending;

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper style={styles.card} onPress={onPress} activeOpacity={0.8}>
      {thumbUrl ? (
        <Image source={{ uri: thumbUrl }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={{ fontSize: 24 }}>{place?.flexieType?.icon || '🪧'}</Text>
        </View>
      )}
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>{place?.title}</Text>
          <Chip compact style={{ backgroundColor: statusStyle.bg }} textStyle={{ color: statusStyle.fg, fontSize: 10, fontWeight: '700' }}>
            {statusStyle.label}
          </Chip>
        </View>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        <Text style={styles.dates}>📅 {booking.start_date} → {booking.end_date} ({booking.total_days}d)</Text>
        <Text style={styles.amount}>₹{Number(booking.total_amount).toLocaleString()}</Text>
        {booking.status === 'rejected' && !!booking.owner_response_reason && (
          <Text style={styles.reason}>⚠️ {booking.owner_response_reason}</Text>
        )}
        {footer}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, overflow: 'hidden', elevation: 1 },
  image: { width: 90, height: 100 },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  body: { flex: 1, padding: 10 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 },
  title: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  subtitle: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  dates: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  amount: { fontSize: 13, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  reason: { fontSize: 11, color: colors.error, marginTop: 4, fontStyle: 'italic' },
});
