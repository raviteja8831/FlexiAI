import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DateRangePicker from '../../components/DateRangePicker';
import { placesAPI, bookingsAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

function daysBetween(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
}

export default function BookingRequestScreen({ route, navigation }) {
  const { placeId } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const { data: place, isLoading: placeLoading } = useQuery({
    queryKey: ['browse-place', placeId],
    queryFn: () => placesAPI.getOne(placeId).then((r) => r.data.place),
  });

  const { data: calendar } = useQuery({
    queryKey: ['place-calendar', placeId],
    queryFn: () => bookingsAPI.getPlaceCalendar(placeId).then((r) => r.data.occupied),
  });

  const createMut = useMutation({
    mutationFn: () => bookingsAPI.create({ place_id: placeId, start_date: startDate, end_date: endDate }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      snack.showSuccess('Booking request sent! The owner has 48h to respond.');
      // BookingRequest lives in the Browse tab's stack — switch tabs to show the new request.
      navigation.getParent()?.navigate('Bookings');
    },
  });

  if (placeLoading || !place) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const totalDays = startDate && endDate ? daysBetween(startDate, endDate) : 0;
  const subtotal = totalDays * Number(place.price_per_day || 0);
  const belowMin = totalDays > 0 && totalDays < (place.min_booking_days || 1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.title}>{place.title}</Text>
      <Text style={styles.subtitle}>₹{Number(place.price_per_day).toLocaleString()} / day{place.min_booking_days > 1 ? ` · min ${place.min_booking_days} days` : ''}</Text>

      <Text style={styles.sectionLabel}>Select your dates</Text>
      <DateRangePicker
        startDate={startDate}
        endDate={endDate}
        onChange={(s, e) => { setStartDate(s); setEndDate(e); }}
        occupiedRanges={calendar || []}
      />

      {startDate && (
        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Dates</Text>
            <Text style={styles.summaryValue}>{startDate}{endDate ? ` → ${endDate}` : ' → (select end date)'}</Text>
          </View>
          {!!endDate && (
            <>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Duration</Text>
                <Text style={styles.summaryValue}>{totalDays} day{totalDays === 1 ? '' : 's'}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabelBold}>Total</Text>
                <Text style={styles.summaryValueBold}>₹{subtotal.toLocaleString()}</Text>
              </View>
              {belowMin && <Text style={styles.warnText}>⚠️ Below this place's minimum booking of {place.min_booking_days} days</Text>}
            </>
          )}
        </View>
      )}

      <Button
        mode="contained"
        buttonColor={accent}
        style={styles.submitBtn}
        contentStyle={{ paddingVertical: 6 }}
        disabled={!startDate || !endDate || belowMin || createMut.isPending}
        loading={createMut.isPending}
        onPress={() => createMut.mutate()}
      >
        Send Booking Request
      </Button>
      <Text style={styles.note}>The owner has {place.min_booking_days > 1 ? '' : ''}48 hours to approve or reject. Payment happens after approval.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 },
  summaryBox: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginTop: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  summaryLabel: { fontSize: 12, color: colors.textSecondary },
  summaryValue: { fontSize: 12, color: colors.textPrimary, fontWeight: '600' },
  summaryLabelBold: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  summaryValueBold: { fontSize: 16, fontWeight: '800', color: accent },
  warnText: { fontSize: 11, color: colors.warning, marginTop: 4 },
  submitBtn: { marginTop: 20, borderRadius: 10 },
  note: { fontSize: 11, color: colors.textSecondary, textAlign: 'center', marginTop: 10 },
});
