import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, Button, Portal, Modal, TextInput, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import PlaceCard from '../../components/PlaceCard';
import { placesAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.admin.accent;

export default function ApprovalsScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin-pending-places'],
    queryFn: () => placesAPI.adminGetPending().then((r) => r.data.places),
  });

  const approveMut = useMutation({
    mutationFn: (id) => placesAPI.adminApprove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pending-places'] }); snack.showSuccess('Place approved'); },
  });

  const rejectMut = useMutation({
    mutationFn: () => placesAPI.adminReject(rejecting.id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-pending-places'] });
      snack.showSuccess('Place rejected');
      setRejecting(null); setReason('');
    },
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const places = data || [];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[accent]} />}
      >
        {places.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>✅</Text>
            <Text style={styles.emptyTitle}>No pending approvals</Text>
            <Text style={styles.emptySub}>New owner listings will show up here for review.</Text>
          </View>
        ) : (
          places.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              footer={
                <View style={styles.actionRow}>
                  <Button mode="outlined" textColor={colors.error} style={styles.actionBtn} onPress={() => setRejecting(place)}>
                    Reject
                  </Button>
                  <Button mode="contained" buttonColor={colors.success} style={styles.actionBtn}
                    loading={approveMut.isPending && approveMut.variables === place.id}
                    onPress={() => approveMut.mutate(place.id)}>
                    Approve
                  </Button>
                </View>
              }
            />
          ))
        )}
      </ScrollView>

      <Portal>
        <Modal visible={!!rejecting} onDismiss={() => setRejecting(null)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>Reject "{rejecting?.title}"</Text>
          <TextInput label="Reason (shown to the owner)" value={reason} onChangeText={setReason} mode="outlined" multiline numberOfLines={3} style={styles.input} />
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
  scroll: { padding: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 64, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', fontSize: 17, color: colors.textPrimary },
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, borderRadius: 8 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: colors.textPrimary },
  input: { marginBottom: 16, backgroundColor: '#fff' },
  saveBtn: { borderRadius: 10 },
});
