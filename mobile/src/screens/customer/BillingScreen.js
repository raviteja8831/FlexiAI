import React from 'react';
import { View, ScrollView, StyleSheet, Linking, Platform } from 'react-native';
import { Text, Button, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { billingAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

export default function BillingScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-invoices'],
    queryFn: () => billingAPI.getMine().then((r) => r.data.invoices),
  });

  const openPdf = (url) => {
    const fullUrl = resolveMediaUrl(url);
    if (Platform.OS === 'web') Linking.openURL(fullUrl);
    else WebBrowser.openBrowserAsync(fullUrl);
  };

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const invoices = data || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      {invoices.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyEmoji}>🧾</Text>
          <Text style={styles.emptyTitle}>No invoices yet</Text>
          <Text style={styles.emptySub}>Invoices appear here once a booking payment succeeds.</Text>
        </View>
      ) : (
        invoices.map((inv) => (
          <View key={inv.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.invNumber}>{inv.invoice_number}</Text>
              <Text style={styles.amount}>₹{Number(inv.total_amount).toLocaleString()}</Text>
            </View>
            <Text style={styles.place}>{inv.booking?.place?.title}</Text>
            <Text style={styles.date}>{inv.invoice_date}</Text>
            {!!inv.pdf_url && (
              <Button compact mode="outlined" style={styles.downloadBtn} onPress={() => openPdf(inv.pdf_url)}>
                View / Download PDF
              </Button>
            )}
          </View>
        ))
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
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  invNumber: { fontWeight: '700', color: colors.textPrimary },
  amount: { fontWeight: '800', color: accent },
  place: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  date: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  downloadBtn: { marginTop: 10, borderRadius: 8, alignSelf: 'flex-start' },
});
