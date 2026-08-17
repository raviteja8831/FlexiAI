import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, FAB, Portal, Modal, TextInput, Button, Switch, IconButton, Chip, ActivityIndicator, Menu } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { flexieTypesAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors, typeAccentPalette } from '../../utils/theme';

const SPEC_TYPES = ['number', 'text', 'boolean', 'select'];
const emptySpecField = () => ({ key: '', label: '', type: 'text', required: false });
const emptyForm = () => ({ id: null, name: '', description: '', icon: '', is_active: true, spec_template: [emptySpecField()] });

export default function FlexieTypesScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [typeMenuIdx, setTypeMenuIdx] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-flexie-types'],
    queryFn: () => flexieTypesAPI.getAll().then((r) => r.data.flexieTypes),
  });

  const saveMut = useMutation({
    mutationFn: () => {
      const payload = { name: form.name, description: form.description, icon: form.icon, is_active: form.is_active, spec_template: form.spec_template.filter((f) => f.key.trim()) };
      return form.id ? flexieTypesAPI.update(form.id, payload) : flexieTypesAPI.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-flexie-types'] });
      snack.showSuccess(form.id ? 'Flexie type updated' : 'Flexie type created');
      setVisible(false);
    },
  });

  const deactivateMut = useMutation({
    mutationFn: (id) => flexieTypesAPI.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-flexie-types'] }); snack.showSuccess('Flexie type deactivated'); },
  });

  const openCreate = () => { setForm(emptyForm()); setVisible(true); };
  const openEdit = (ft) => {
    setForm({
      id: ft.id, name: ft.name, description: ft.description || '', icon: ft.icon || '',
      is_active: ft.is_active, spec_template: ft.spec_template?.length ? ft.spec_template.map((f) => ({ ...f, required: !!f.required })) : [emptySpecField()],
    });
    setVisible(true);
  };

  const updateSpecField = (idx, patch) => {
    setForm((f) => ({ ...f, spec_template: f.spec_template.map((s, i) => (i === idx ? { ...s, ...patch } : s)) }));
  };
  const addSpecField = () => setForm((f) => ({ ...f, spec_template: [...f.spec_template, emptySpecField()] }));
  const removeSpecField = (idx) => setForm((f) => ({ ...f, spec_template: f.spec_template.filter((_, i) => i !== idx) }));

  if (isLoading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 80 }}>
        {(data || []).map((ft, idx) => (
          <Card key={ft.id} style={styles.card}>
            <Card.Content>
              <View style={styles.rowBetween}>
                <View style={styles.rowStart}>
                  <View style={[styles.iconBadge, { backgroundColor: typeAccentPalette[idx % typeAccentPalette.length] + '22' }]}>
                    <Text style={styles.icon}>{ft.icon || '🪧'}</Text>
                  </View>
                  <View>
                    <Text style={[styles.name, { color: typeAccentPalette[idx % typeAccentPalette.length] }]}>{ft.name}</Text>
                    <Text style={styles.slug}>{ft.slug}</Text>
                  </View>
                </View>
                <View style={styles.rowStart}>
                  <Chip compact style={{ backgroundColor: ft.is_active ? colors.success + '20' : colors.error + '20' }}>
                    {ft.is_active ? 'Active' : 'Inactive'}
                  </Chip>
                  <IconButton icon="pencil" size={18} onPress={() => openEdit(ft)} />
                  {ft.is_active && <IconButton icon="close-circle-outline" size={18} onPress={() => deactivateMut.mutate(ft.id)} />}
                </View>
              </View>
              {!!ft.description && <Text style={styles.desc}>{ft.description}</Text>}
              <View style={styles.specRow}>
                {(ft.spec_template || []).map((s) => <Chip key={s.key} compact style={styles.specChip}>{s.label || s.key}</Chip>)}
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <FAB icon="plus" style={styles.fab} onPress={openCreate} label="New Type" />

      <Portal>
        <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={styles.modal}>
          <ScrollView>
            <Text style={styles.modalTitle}>{form.id ? 'Edit Flexie Type' : 'New Flexie Type'}</Text>
            <TextInput label="Name" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} mode="outlined" style={styles.input} />
            <TextInput label="Icon (emoji)" value={form.icon} onChangeText={(v) => setForm((f) => ({ ...f, icon: v }))} mode="outlined" style={styles.input} />
            <TextInput label="Description" value={form.description} onChangeText={(v) => setForm((f) => ({ ...f, description: v }))} mode="outlined" multiline style={styles.input} />
            <View style={styles.switchRow}>
              <Text>Active</Text>
              <Switch value={form.is_active} onValueChange={(v) => setForm((f) => ({ ...f, is_active: v }))} />
            </View>

            <Text style={styles.label}>Spec fields (drives the owner's listing form)</Text>
            {form.spec_template.map((s, idx) => (
              <View key={idx} style={styles.specFieldRow}>
                <TextInput
                  label="Key" value={s.key} onChangeText={(v) => updateSpecField(idx, { key: v })}
                  mode="outlined" dense style={styles.specInput}
                />
                <TextInput
                  label="Label" value={s.label} onChangeText={(v) => updateSpecField(idx, { label: v })}
                  mode="outlined" dense style={styles.specInput}
                />
                <Menu
                  visible={typeMenuIdx === idx}
                  onDismiss={() => setTypeMenuIdx(null)}
                  anchor={<Button mode="outlined" compact onPress={() => setTypeMenuIdx(idx)}>{s.type}</Button>}
                >
                  {SPEC_TYPES.map((t) => (
                    <Menu.Item key={t} title={t} onPress={() => { updateSpecField(idx, { type: t }); setTypeMenuIdx(null); }} />
                  ))}
                </Menu>
                <IconButton icon="delete-outline" size={18} onPress={() => removeSpecField(idx)} />
              </View>
            ))}
            <Button compact onPress={addSpecField} style={{ alignSelf: 'flex-start', marginBottom: 12 }}>+ Add spec field</Button>

            <Button mode="contained" loading={saveMut.isPending} onPress={() => saveMut.mutate()} style={styles.saveBtn}>
              Save
            </Button>
          </ScrollView>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: 10, borderRadius: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBadge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 22 },
  name: { fontWeight: '700', fontSize: 15, color: colors.textPrimary },
  slug: { fontSize: 11, color: colors.textSecondary },
  desc: { fontSize: 12, color: colors.textSecondary, marginTop: 8 },
  specRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  specChip: { backgroundColor: colors.primary + '10' },
  fab: { position: 'absolute', right: 16, bottom: 16, backgroundColor: colors.primary },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.textPrimary },
  input: { marginBottom: 12, backgroundColor: '#fff' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  label: { fontWeight: '600', color: colors.textSecondary, marginBottom: 8, fontSize: 13 },
  specFieldRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  specInput: { flex: 1, backgroundColor: '#fff' },
  saveBtn: { marginTop: 8, borderRadius: 10 },
});
