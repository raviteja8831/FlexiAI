import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Chip, ActivityIndicator, FAB } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.admin.accent;

const STATUS_STYLE = {
  assigned: { bg: '#F9AB0020', fg: '#B26A00', label: 'Briefed' },
  samples_submitted: { bg: '#1967D220', fg: '#1967D2', label: 'Samples In' },
  sample_selected: { bg: '#8430CE20', fg: '#8430CE', label: 'With Customer' },
  customer_approved: { bg: '#18803820', fg: '#188038', label: 'Approved' },
  customer_rejected: { bg: '#D9302520', fg: '#D93025', label: 'Rejected' },
  deployed: { bg: '#5F636820', fg: '#5F6368', label: 'Deployed' },
};

export default function DesignRequestsScreen({ navigation }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-design-requests'],
    queryFn: () => designRequestsAPI.adminGetAll().then((r) => r.data.designRequests),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;
  const requests = data || [];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 80 }}>
        {requests.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>🎨</Text>
            <Text style={styles.emptyTitle}>No design requests yet</Text>
            <Text style={styles.emptySub}>Start one from an approved booking.</Text>
          </View>
        ) : (
          requests.map((dr) => {
            const s = STATUS_STYLE[dr.status] || STATUS_STYLE.assigned;
            return (
              <View key={dr.id} style={styles.card} onTouchEnd={() => navigation.navigate('AdminDesignDetail', { id: dr.id })}>
                <View style={styles.row}>
                  <Text style={styles.place}>{dr.place?.title}</Text>
                  <Chip compact style={{ backgroundColor: s.bg }} textStyle={{ color: s.fg, fontSize: 10, fontWeight: '700' }}>{s.label}</Chip>
                </View>
                <Text style={styles.designer}>Designer: {dr.designer?.name || 'Unassigned'}</Text>
              </View>
            );
          })
        )}
      </ScrollView>
      <FAB icon="plus" label="New Brief" style={styles.fab} onPress={() => navigation.navigate('CreateDesignRequest')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary },
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontWeight: '700', color: colors.textPrimary, flex: 1 },
  designer: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  fab: { position: 'absolute', right: 16, bottom: 16, backgroundColor: accent },
});
