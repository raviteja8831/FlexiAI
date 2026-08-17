import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Chip, SegmentedButtons, Button, Portal, Modal, TextInput, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { payoutsAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

const FILTERS = [{ value: 'pending', label: 'Pending' }, { value: 'paid', label: 'Paid' }, { value: 'all', label: 'All' }];

export default function PayoutsScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [filter, setFilter] = useState('pending');
  const [paying, setPaying] = useState(null);
  const [reference, setReference] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payouts', filter],
    queryFn: () => payoutsAPI.adminGetAll(filter === 'all' ? undefined : filter).then((r) => r.data.payouts),
  });

  const markPaidMut = useMutation({
    mutationFn: () => payoutsAPI.markPaid(paying.id, reference),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payouts'] });
      snack.showSuccess('Payout marked as paid');
      setPaying(null); setReference('');
    },
  });

  const payouts = data || [];

  return (
    <View style={styles.container}>
      <View style={styles.filterWrap}>
        <SegmentedButtons value={filter} onValueChange={setFilter} buttons={FILTERS} />
      </View>
      {isLoading ? <ActivityIndicator style={{ marginTop: 60 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 12 }}>
          {payouts.length === 0 ? (
            <Text style={styles.empty}>No {filter === 'all' ? '' : filter} payouts.</Text>
          ) : (
            payouts.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.owner}>{p.owner?.name} · {p.owner?.phone}</Text>
                  <Chip compact style={{ backgroundColor: p.status === 'paid' ? colors.success + '20' : colors.warning + '20' }}
                    textStyle={{ fontSize: 10, fontWeight: '700', color: p.status === 'paid' ? colors.success : '#B26A00' }}>
                    {p.status}
                  </Chip>
                </View>
                <Text style={styles.place}>{p.booking?.place?.title}</Text>
                <Text style={styles.net}>Net payout: ₹{Number(p.net_payout_amount).toLocaleString()}</Text>
                {p.status === 'pending' && (
                  <Button compact mode="contained" style={styles.payBtn} onPress={() => setPaying(p)}>Mark Paid</Button>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Portal>
        <Modal visible={!!paying} onDismiss={() => setPaying(null)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>Mark payout as paid</Text>
          <Text style={styles.modalSub}>₹{paying ? Number(paying.net_payout_amount).toLocaleString() : ''} to {paying?.owner?.name}</Text>
          <TextInput label="Payout reference (e.g. NEFT UTR)" value={reference} onChangeText={setReference} mode="outlined" style={styles.input} />
          <Button mode="contained" loading={markPaidMut.isPending} onPress={() => markPaidMut.mutate()} style={styles.saveBtn}>Confirm</Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterWrap: { padding: 12, paddingBottom: 0 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  owner: { fontWeight: '700', color: colors.textPrimary, fontSize: 13 },
  place: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  net: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 6 },
  payBtn: { marginTop: 10, borderRadius: 8, alignSelf: 'flex-start' },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  modalSub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  input: { marginBottom: 16, backgroundColor: '#fff' },
  saveBtn: { borderRadius: 10 },
});
