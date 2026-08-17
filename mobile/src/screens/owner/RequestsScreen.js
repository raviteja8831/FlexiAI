import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, SegmentedButtons, Button, Portal, Modal, TextInput, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import BookingCard from '../../components/BookingCard';
import { bookingsAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.owner.accent;
const FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'all', label: 'All' },
];

export default function RequestsScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [filter, setFilter] = useState('pending');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['owner-booking-requests', filter],
    queryFn: () => bookingsAPI.getRequests(filter === 'all' ? undefined : filter).then((r) => r.data.bookings),
  });

  const approveMut = useMutation({
    mutationFn: (id) => bookingsAPI.approve(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['owner-booking-requests'] }); snack.showSuccess('Booking approved'); },
  });

  const rejectMut = useMutation({
    mutationFn: () => bookingsAPI.reject(rejecting.id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['owner-booking-requests'] });
      snack.showSuccess('Booking rejected');
      setRejecting(null); setReason('');
    },
  });

  const bookings = data || [];

  return (
    <View style={styles.container}>
      <View style={styles.filterWrap}>
        <SegmentedButtons value={filter} onValueChange={setFilter} buttons={FILTERS} />
      </View>

      {isLoading ? <ActivityIndicator style={{ marginTop: 60 }} /> : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[accent]} />}
        >
          {bookings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>📥</Text>
              <Text style={styles.emptyTitle}>No {filter === 'all' ? '' : filter} requests</Text>
            </View>
          ) : (
            bookings.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                subtitle={`From ${b.customer?.name} · ${b.customer?.phone}`}
                footer={
                  b.status === 'pending' && (
                    <View style={styles.actionRow}>
                      <Button compact mode="outlined" textColor={colors.error} onPress={() => setRejecting(b)} style={styles.actionBtn}>
                        Reject
                      </Button>
                      <Button compact mode="contained" buttonColor={colors.success}
                        loading={approveMut.isPending && approveMut.variables === b.id}
                        onPress={() => approveMut.mutate(b.id)} style={styles.actionBtn}>
                        Approve
                      </Button>
                    </View>
                  )
                }
              />
            ))
          )}
        </ScrollView>
      )}

      <Portal>
        <Modal visible={!!rejecting} onDismiss={() => setRejecting(null)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>Reject booking request</Text>
          <TextInput label="Reason (shown to the customer)" value={reason} onChangeText={setReason} mode="outlined" multiline numberOfLines={3} style={styles.input} />
          <Button mode="contained" buttonColor={colors.error} loading={rejectMut.isPending} onPress={() => rejectMut.mutate()} style={styles.saveBtn}>
            Confirm Rejection
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterWrap: { padding: 12, paddingBottom: 0 },
  scroll: { padding: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  actionBtn: { flex: 1, borderRadius: 8 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: colors.textPrimary },
  input: { marginBottom: 16, backgroundColor: '#fff' },
  saveBtn: { borderRadius: 10 },
});
