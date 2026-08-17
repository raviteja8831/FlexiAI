import React from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsAPI } from '../../api';
import { colors } from '../../utils/theme';

const TYPE_ICON = {
  booking: '📅', payment: '💳', listing: '🪧', system: '🔔',
};

export default function NotificationsScreen() {
  const qc = useQueryClient();
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsAPI.getAll().then((r) => r.data),
  });

  const markAllMut = useMutation({
    mutationFn: notificationsAPI.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markOneMut = useMutation({
    mutationFn: notificationsAPI.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const notifications = data?.notifications || [];

  return (
    <View style={styles.container}>
      {data?.unread > 0 && (
        <Button compact onPress={() => markAllMut.mutate()} style={styles.markAllBtn}>
          Mark all as read ({data.unread})
        </Button>
      )}
      <FlatList
        data={notifications}
        keyExtractor={(n) => String(n.id)}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        contentContainerStyle={{ padding: 12 }}
        ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
        renderItem={({ item }) => (
          <View style={[styles.row, !item.is_read && styles.rowUnread]} onTouchEnd={() => !item.is_read && markOneMut.mutate(item.id)}>
            <Text style={styles.icon}>{TYPE_ICON[item.type] || '🔔'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
            </View>
            {!item.is_read && <View style={styles.dot} />}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  markAllBtn: { alignSelf: 'flex-end', marginRight: 8, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  row: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, alignItems: 'flex-start' },
  rowUnread: { backgroundColor: colors.primary + '0a' },
  icon: { fontSize: 22 },
  title: { fontWeight: '700', color: colors.textPrimary },
  message: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  time: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },
});
