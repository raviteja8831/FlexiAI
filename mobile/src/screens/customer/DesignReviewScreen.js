import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Chip, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

const STATUS_STYLE = {
  sample_selected: { bg: '#8430CE20', fg: '#8430CE', label: 'Needs Your Review' },
  customer_approved: { bg: '#18803820', fg: '#188038', label: 'Approved' },
  customer_rejected: { bg: '#D9302520', fg: '#D93025', label: 'Changes Requested' },
  deployed: { bg: '#5F636820', fg: '#5F6368', label: 'Deployed' },
};

export default function DesignReviewScreen({ navigation }) {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-designs'],
    queryFn: () => designRequestsAPI.getForCustomer().then((r) => r.data.designRequests),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;
  const requests = data || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      {requests.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyEmoji}>🎨</Text>
          <Text style={styles.emptyTitle}>No designs to review</Text>
          <Text style={styles.emptySub}>Once the owner's design is ready, it'll show up here for your approval.</Text>
        </View>
      ) : (
        requests.map((dr) => {
          const s = STATUS_STYLE[dr.status] || STATUS_STYLE.sample_selected;
          return (
            <View key={dr.id} style={styles.card} onTouchEnd={() => navigation.navigate('DesignReviewDetail', { id: dr.id })}>
              <View style={styles.row}>
                <Text style={styles.place}>{dr.place?.title}</Text>
                <Chip compact style={{ backgroundColor: s.bg }} textStyle={{ color: s.fg, fontSize: 10, fontWeight: '700' }}>{s.label}</Chip>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary },
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 6, paddingHorizontal: 20 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontWeight: '700', color: colors.textPrimary, flex: 1 },
});
