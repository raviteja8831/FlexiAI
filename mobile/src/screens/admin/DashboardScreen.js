import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '../../api';
import { colors } from '../../utils/theme';

const TILES = [
  { key: 'totalUsers', label: 'Total Users', icon: '👥' },
  { key: 'totalCustomers', label: 'Customers', icon: '🔎' },
  { key: 'totalOwners', label: 'Owners', icon: '🪧' },
  { key: 'pendingApprovals', label: 'Pending Approvals', icon: '⏳' },
  { key: 'totalPlaces', label: 'Total Places', icon: '📍' },
  { key: 'totalBookings', label: 'Total Bookings', icon: '📅' },
  { key: 'totalRevenue', label: 'Platform Revenue', icon: '💰', prefix: '₹' },
];

export default function DashboardScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminAPI.getDashboard().then((r) => r.data.dashboard),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.grid}>
      {TILES.map((t) => (
        <Card key={t.key} style={styles.tile}>
          <Card.Content>
            <Text style={styles.tileIcon}>{t.icon}</Text>
            <Text style={styles.tileValue}>{t.prefix || ''}{(data?.[t.key] ?? 0).toLocaleString()}</Text>
            <Text style={styles.tileLabel}>{t.label}</Text>
          </Card.Content>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  tile: { width: '46%', margin: '2%', borderRadius: 14 },
  tileIcon: { fontSize: 24 },
  tileValue: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginTop: 6 },
  tileLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
