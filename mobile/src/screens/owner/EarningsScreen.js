import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Chip, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { payoutsAPI } from '../../api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.owner.accent;

const STATUS_STYLE = {
  pending: { bg: '#F9AB0020', fg: '#B26A00', label: 'Pending' },
  processing: { bg: '#1967D220', fg: '#1967D2', label: 'Processing' },
  paid: { bg: '#18803820', fg: '#188038', label: 'Paid' },
  failed: { bg: '#D9302520', fg: '#D93025', label: 'Failed' },
};

export default function EarningsScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-payouts'],
    queryFn: () => payoutsAPI.getMine().then((r) => r.data),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const payouts = data?.payouts || [];
  const summary = data?.summary || { totalEarned: 0, totalPending: 0 };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.success + '15' }]}>
          <Text style={[styles.summaryValue, { color: colors.success }]}>₹{summary.totalEarned.toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Total Earned</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: accent + '15' }]}>
          <Text style={[styles.summaryValue, { color: accent }]}>₹{summary.totalPending.toLocaleString()}</Text>
          <Text style={styles.summaryLabel}>Pending Payout</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Payout History</Text>
      {payouts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyEmoji}>💰</Text>
          <Text style={styles.emptyTitle}>No payouts yet</Text>
          <Text style={styles.emptySub}>Payouts are created once a booking completes.</Text>
        </View>
      ) : (
        payouts.map((p) => {
          const s = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
          return (
            <View key={p.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.place}>{p.booking?.place?.title}</Text>
                <Chip compact style={{ backgroundColor: s.bg }} textStyle={{ color: s.fg, fontSize: 10, fontWeight: '700' }}>{s.label}</Chip>
              </View>
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Gross ₹{Number(p.gross_amount).toLocaleString()}</Text>
                <Text style={styles.amountLabel}>− Commission ₹{Number(p.commission_deducted).toLocaleString()}</Text>
              </View>
              <Text style={styles.netAmount}>Net: ₹{Number(p.net_payout_amount).toLocaleString()}</Text>
              {p.status === 'paid' && !!p.payout_reference && <Text style={styles.reference}>Ref: {p.payout_reference}</Text>}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  summaryCard: { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center' },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  summaryLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 10, textTransform: 'uppercase' },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 10 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary },
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontWeight: '700', color: colors.textPrimary, flex: 1 },
  amountRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  amountLabel: { fontSize: 11, color: colors.textSecondary },
  netAmount: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  reference: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
});
