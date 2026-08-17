import React from 'react';
import { View, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { reportsAPI } from '../../api';
import { roleColors, colors, typeAccentPalette } from '../../utils/theme';

const accent = roleColors.admin.accent;
const screenWidth = Math.min(Dimensions.get('window').width - 24, 500);

const chartConfig = {
  backgroundGradientFrom: '#fff',
  backgroundGradientTo: '#fff',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(132, 48, 206, ${opacity})`,
  labelColor: () => colors.textSecondary,
  barPercentage: 0.6,
};

export default function ReportsScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => reportsAPI.getOverview().then((r) => r.data.report),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;
  if (!data) return null;

  const revenueData = {
    labels: data.revenueByMonth.map((r) => r.month.slice(5)),
    datasets: [{ data: data.revenueByMonth.map((r) => r.commission) }],
  };

  const statusColors = { pending: '#F9AB00', approved: '#188038', rejected: '#D93025', payment_pending: '#F9AB00', paid: '#188038', active: '#1967D2', completed: '#5F6368', cancelled: '#9AA0A6', expired: '#9AA0A6' };
  const pieData = data.bookingsByStatus.map((s, idx) => ({
    name: s.status, population: s.count,
    color: statusColors[s.status] || typeAccentPalette[idx % typeAccentPalette.length],
    legendFontColor: colors.textSecondary, legendFontSize: 11,
  }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      <View style={styles.occupancyRow}>
        <StatBox label="Occupancy Rate" value={`${data.occupancy.occupancyRate}%`} />
        <StatBox label="Occupied Now" value={data.occupancy.occupiedNow} />
        <StatBox label="Approved Places" value={data.occupancy.approvedPlaces} />
      </View>

      {data.revenueByMonth.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Platform Commission by Month</Text>
          <BarChart
            data={revenueData}
            width={screenWidth}
            height={200}
            chartConfig={chartConfig}
            yAxisLabel="₹"
            yAxisSuffix=""
            fromZero
            style={styles.chart}
          />
        </>
      )}

      {pieData.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Bookings by Status</Text>
          <PieChart
            data={pieData}
            width={screenWidth}
            height={180}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="8"
            style={styles.chart}
          />
        </>
      )}

      <Text style={styles.sectionTitle}>Top Places</Text>
      {data.topPlaces.length === 0 ? <Text style={styles.empty}>No booking revenue yet.</Text> : data.topPlaces.map((p, idx) => (
        <View key={p.id} style={styles.rankRow}>
          <Text style={[styles.rankNum, { color: typeAccentPalette[idx % typeAccentPalette.length] }]}>#{idx + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rankTitle}>{p.title}</Text>
            <Text style={styles.rankSub}>{p.bookingCount} booking{p.bookingCount === 1 ? '' : 's'}</Text>
          </View>
          <Text style={styles.rankValue}>₹{p.revenue.toLocaleString()}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Top Owners</Text>
      {data.topOwners.length === 0 ? <Text style={styles.empty}>No payouts yet.</Text> : data.topOwners.map((o, idx) => (
        <View key={o.id} style={styles.rankRow}>
          <Text style={[styles.rankNum, { color: typeAccentPalette[idx % typeAccentPalette.length] }]}>#{idx + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rankTitle}>{o.name}</Text>
            <Text style={styles.rankSub}>{o.payoutCount} payout{o.payoutCount === 1 ? '' : 's'}</Text>
          </View>
          <Text style={styles.rankValue}>₹{o.totalEarnings.toLocaleString()}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

function StatBox({ label, value }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  occupancyRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  statLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 4, textAlign: 'center' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 16, marginBottom: 8, textTransform: 'uppercase' },
  chart: { borderRadius: 12 },
  empty: { color: colors.textSecondary, fontStyle: 'italic', fontSize: 12 },
  rankRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8, gap: 10 },
  rankNum: { fontWeight: '800', fontSize: 14, width: 28 },
  rankTitle: { fontWeight: '700', color: colors.textPrimary, fontSize: 13 },
  rankSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  rankValue: { fontWeight: '800', color: colors.textPrimary },
});
