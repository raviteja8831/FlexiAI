import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

const FIELDS = [
  { key: 'commission_percent', label: 'Platform commission (%)', hint: 'Cut taken from each booking before owner payout' },
  { key: 'booking_hold_hours', label: 'Owner response hold (hours)', hint: 'Booking auto-expires if owner doesn’t respond in time' },
  { key: 'booking_expiring_soon_days', label: 'Expiry reminder window (days)', hint: 'Days before end_date to send an "expiring soon" notification' },
  { key: 'payment_reconciliation_timeout_minutes', label: 'Payment reconciliation timeout (min)', hint: 'How long before a stuck payment is re-checked/marked failed' },
];

export default function SettingsScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [form, setForm] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminAPI.getSettings().then((r) => r.data.settings),
  });

  useEffect(() => { if (data) setForm(data); }, [data]);

  const saveMut = useMutation({
    mutationFn: (key_name) => adminAPI.updateSetting(key_name, form[key_name]),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-settings'] }); snack.showSuccess('Setting saved'); },
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      {FIELDS.map((f) => (
        <Card key={f.key} style={styles.card}>
          <Card.Content>
            <Text style={styles.label}>{f.label}</Text>
            <Text style={styles.hint}>{f.hint}</Text>
            <View style={styles.row}>
              <TextInput
                value={String(form[f.key] ?? '')}
                onChangeText={(v) => setForm((s) => ({ ...s, [f.key]: v }))}
                keyboardType="numeric"
                mode="outlined"
                dense
                style={styles.input}
              />
              <Button mode="contained" onPress={() => saveMut.mutate(f.key)} loading={saveMut.isPending}>Save</Button>
            </View>
          </Card.Content>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: 12, borderRadius: 12 },
  label: { fontWeight: '700', color: colors.textPrimary },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 2, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#fff' },
});
