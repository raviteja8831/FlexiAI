import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Chip, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.designer.accent;

const STATUS_STYLE = {
  assigned: { bg: '#F9AB0020', fg: '#B26A00', label: 'New Brief' },
  samples_submitted: { bg: '#1967D220', fg: '#1967D2', label: 'Awaiting Review' },
  sample_selected: { bg: '#8430CE20', fg: '#8430CE', label: 'With Customer' },
  customer_approved: { bg: '#18803820', fg: '#188038', label: 'Approved' },
  customer_rejected: { bg: '#D9302520', fg: '#D93025', label: 'Changes Requested' },
  deployed: { bg: '#5F636820', fg: '#5F6368', label: 'Deployed' },
};

export default function QueueScreen({ navigation }) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['designer-queue'],
    queryFn: () => designRequestsAPI.getMine().then((r) => r.data.designRequests),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const requests = data || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }} onScrollEndDrag={refetch}>
      {requests.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyEmoji}>🎨</Text>
          <Text style={styles.emptyTitle}>No design briefs yet</Text>
          <Text style={styles.emptySub}>Admin-assigned design work will show up here.</Text>
        </View>
      ) : (
        requests.map((dr) => {
          const s = STATUS_STYLE[dr.status] || STATUS_STYLE.assigned;
          return (
            <View key={dr.id} style={styles.card} onTouchEnd={() => navigation.navigate('DesignDetail', { id: dr.id })}>
              <View style={styles.row}>
                <Text style={styles.place}>{dr.place?.title}</Text>
                <Chip compact style={{ backgroundColor: s.bg }} textStyle={{ color: s.fg, fontSize: 10, fontWeight: '700' }}>{s.label}</Chip>
              </View>
              <Text style={styles.brief} numberOfLines={2}>{dr.brief_content}</Text>
              {dr.status === 'customer_rejected' && !!dr.customer_feedback && (
                <Text style={styles.feedback}>💬 {dr.customer_feedback}</Text>
              )}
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
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontWeight: '700', color: colors.textPrimary, flex: 1 },
  brief: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  feedback: { fontSize: 12, color: colors.error, marginTop: 8, fontStyle: 'italic' },
});
