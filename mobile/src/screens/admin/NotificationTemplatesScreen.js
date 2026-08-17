import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, Portal, Modal, TextInput, Button, Switch, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationTemplatesAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

export default function NotificationTemplatesScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [editing, setEditing] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['notification-templates'],
    queryFn: () => notificationTemplatesAPI.getAll().then((r) => r.data.templates),
  });

  const saveMut = useMutation({
    mutationFn: () => notificationTemplatesAPI.update(editing.id, {
      title_template: editing.title_template, body_template: editing.body_template, is_active: editing.is_active, channels: editing.channels,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notification-templates'] });
      snack.showSuccess('Template updated');
      setEditing(null);
    },
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        {(data || []).map((t) => (
          <Card key={t.id} style={styles.card} onPress={() => setEditing({ ...t })}>
            <Card.Content>
              <View style={styles.rowBetween}>
                <Text style={styles.eventKey}>{t.event_key}</Text>
                <Text style={[styles.status, { color: t.is_active ? colors.success : colors.error }]}>
                  {t.is_active ? 'Active' : 'Off'}
                </Text>
              </View>
              <Text style={styles.title}>{t.title_template}</Text>
              <Text style={styles.body} numberOfLines={2}>{t.body_template}</Text>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <Portal>
        <Modal visible={!!editing} onDismiss={() => setEditing(null)} contentContainerStyle={styles.modal}>
          {editing && (
            <ScrollView>
              <Text style={styles.modalTitle}>{editing.event_key}</Text>
              <TextInput label="Title template" value={editing.title_template} onChangeText={(v) => setEditing((e) => ({ ...e, title_template: v }))} mode="outlined" style={styles.input} />
              <TextInput label="Body template" value={editing.body_template} onChangeText={(v) => setEditing((e) => ({ ...e, body_template: v }))} mode="outlined" multiline numberOfLines={3} style={styles.input} />
              <Text style={styles.hint}>Use {'{{placeholder}}'} tokens — e.g. {'{{customer_name}}'}, {'{{place_title}}'}, {'{{start_date}}'}, {'{{amount}}'}</Text>
              <View style={styles.switchRow}>
                <Text>Active</Text>
                <Switch value={editing.is_active} onValueChange={(v) => setEditing((e) => ({ ...e, is_active: v }))} />
              </View>
              <Button mode="contained" loading={saveMut.isPending} onPress={() => saveMut.mutate()} style={styles.saveBtn}>Save</Button>
            </ScrollView>
          )}
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: 10, borderRadius: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  eventKey: { fontSize: 11, color: colors.textSecondary, fontWeight: '700', textTransform: 'uppercase' },
  status: { fontSize: 11, fontWeight: '700' },
  title: { fontWeight: '700', color: colors.textPrimary, marginTop: 4 },
  body: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20, maxHeight: '85%' },
  modalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: colors.textPrimary },
  input: { marginBottom: 10, backgroundColor: '#fff' },
  hint: { fontSize: 11, color: colors.textSecondary, marginBottom: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  saveBtn: { borderRadius: 10 },
});
