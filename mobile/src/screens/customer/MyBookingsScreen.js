import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, Alert, Platform, Linking } from 'react-native';
import { Text, SegmentedButtons, ActivityIndicator, Button } from 'react-native-paper';
import * as WebBrowser from 'expo-web-browser';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import BookingCard from '../../components/BookingCard';
import { bookingsAPI, paymentsAPI, designRequestsAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'completed', label: 'Past' },
];

export default function MyBookingsScreen({ navigation }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [filter, setFilter] = useState('all');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => bookingsAPI.getMine().then((r) => r.data.bookings),
  });

  const { data: designs } = useQuery({
    queryKey: ['customer-designs'],
    queryFn: () => designRequestsAPI.getForCustomer().then((r) => r.data.designRequests),
  });
  const pendingDesignReviews = (designs || []).filter((d) => d.status === 'sample_selected').length;

  const cancelMut = useMutation({
    mutationFn: (id) => bookingsAPI.cancel(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-bookings'] }); snack.showSuccess('Booking cancelled'); },
  });

  const payMut = useMutation({
    mutationFn: (id) => paymentsAPI.initiate(id),
    onSuccess: async ({ data }) => {
      // Opens PhonePe's hosted checkout page; resolves once the browser is dismissed
      // (user completed or cancelled), at which point we re-check status from our backend.
      if (Platform.OS === 'web') {
        Linking.openURL(data.redirectUrl);
      } else {
        await WebBrowser.openBrowserAsync(data.redirectUrl);
      }
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: () => {
      snack.showError('Payment gateway unavailable — PhonePe sandbox credentials may not be configured yet.');
    },
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const bookings = data || [];
  const filtered = bookings.filter((b) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return ['completed', 'cancelled', 'rejected', 'expired'].includes(b.status);
    return b.status === filter;
  });

  const confirmCancel = (booking) => Alert.alert('Cancel Booking', `Cancel your request for "${booking.place?.title}"?`, [
    { text: 'No', style: 'cancel' },
    { text: 'Yes, cancel', style: 'destructive', onPress: () => cancelMut.mutate(booking.id) },
  ]);

  return (
    <View style={styles.container}>
      {pendingDesignReviews > 0 && (
        <View style={styles.designBanner} onTouchEnd={() => navigation.navigate('DesignReview')}>
          <Text style={styles.designBannerText}>🎨 {pendingDesignReviews} design{pendingDesignReviews === 1 ? '' : 's'} need your review</Text>
          <Text style={styles.designBannerArrow}>→</Text>
        </View>
      )}
      <View style={styles.filterWrap}>
        <SegmentedButtons value={filter} onValueChange={setFilter} buttons={FILTERS} />
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[accent]} />}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>📅</Text>
            <Text style={styles.emptyTitle}>No bookings here</Text>
            <Button mode="text" onPress={() => navigation.getParent()?.navigate('Browse')}>Browse places</Button>
          </View>
        ) : (
          filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              footer={
                <View style={styles.footerRow}>
                  {b.status === 'approved' && (
                    <Button compact mode="contained" buttonColor={accent}
                      loading={payMut.isPending && payMut.variables === b.id}
                      onPress={() => payMut.mutate(b.id)} style={{ borderRadius: 8 }}>
                      Pay Now
                    </Button>
                  )}
                  {['pending', 'approved', 'payment_pending'].includes(b.status) && (
                    <Button compact mode="text" textColor={colors.error} onPress={() => confirmCancel(b)}>
                      Cancel
                    </Button>
                  )}
                </View>
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  designBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#12A4AF15', marginHorizontal: 12, marginTop: 12, padding: 14, borderRadius: 12 },
  designBannerText: { color: '#12A4AF', fontWeight: '700', fontSize: 13 },
  designBannerArrow: { color: '#12A4AF', fontWeight: '700', fontSize: 16 },
  filterWrap: { padding: 12, paddingBottom: 0 },
  scroll: { padding: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
