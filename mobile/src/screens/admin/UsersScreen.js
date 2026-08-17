import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, Chip, Switch, SegmentedButtons, ActivityIndicator, Menu, FAB, Portal, Modal, TextInput, Button } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

const ROLES = ['customer', 'owner', 'admin', 'designer'];
const EMPTY_DESIGNER = { name: '', phone: '', password: '' };

export default function UsersScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [roleFilter, setRoleFilter] = useState('all');
  const [menuUserId, setMenuUserId] = useState(null);
  const [addDesignerVisible, setAddDesignerVisible] = useState(false);
  const [designerForm, setDesignerForm] = useState(EMPTY_DESIGNER);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', roleFilter],
    queryFn: () => adminAPI.getUsers(roleFilter === 'all' ? undefined : roleFilter).then((r) => r.data.users),
  });

  const activeMut = useMutation({
    mutationFn: ({ id, is_active }) => adminAPI.setUserActive(id, is_active),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); },
  });

  const roleMut = useMutation({
    mutationFn: ({ id, role }) => adminAPI.setUserRole(id, role),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); snack.showSuccess('Role updated'); },
  });

  const createDesignerMut = useMutation({
    mutationFn: () => adminAPI.createDesigner(designerForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      snack.showSuccess('Designer account created');
      setAddDesignerVisible(false);
      setDesignerForm(EMPTY_DESIGNER);
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.filterWrap}>
        <SegmentedButtons
          value={roleFilter}
          onValueChange={setRoleFilter}
          buttons={[{ value: 'all', label: 'All' }, { value: 'customer', label: 'Customers' }, { value: 'owner', label: 'Owners' }, { value: 'designer', label: 'Designers' }]}
        />
      </View>

      {isLoading ? <ActivityIndicator style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 80 }}>
          {(data || []).map((u) => (
            <Card key={u.id} style={styles.card}>
              <Card.Content>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.name}>{u.name}</Text>
                    <Text style={styles.phone}>{u.phone}</Text>
                  </View>
                  <Menu
                    visible={menuUserId === u.id}
                    onDismiss={() => setMenuUserId(null)}
                    anchor={<Chip compact onPress={() => setMenuUserId(u.id)}>{u.role}</Chip>}
                  >
                    {ROLES.map((r) => (
                      <Menu.Item key={r} title={r} onPress={() => { roleMut.mutate({ id: u.id, role: r }); setMenuUserId(null); }} />
                    ))}
                  </Menu>
                </View>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={styles.metaText}>Joined {new Date(u.created_at).toLocaleDateString()}</Text>
                  <View style={styles.rowStart}>
                    <Text style={styles.metaText}>{u.is_active ? 'Active' : 'Deactivated'}</Text>
                    <Switch value={u.is_active} onValueChange={(v) => activeMut.mutate({ id: u.id, is_active: v })} />
                  </View>
                </View>
              </Card.Content>
            </Card>
          ))}
          {data?.length === 0 && <Text style={styles.empty}>No users found.</Text>}
        </ScrollView>
      )}

      <FAB icon="palette" label="Add Designer" style={styles.fab} onPress={() => setAddDesignerVisible(true)} />

      <Portal>
        <Modal visible={addDesignerVisible} onDismiss={() => setAddDesignerVisible(false)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>New Designer Account</Text>
          <Text style={styles.modalSub}>Designers are provisioned by admin only — they'll log in with OTP like everyone else.</Text>
          <TextInput label="Full Name" value={designerForm.name} onChangeText={(v) => setDesignerForm((f) => ({ ...f, name: v }))} mode="outlined" style={styles.input} />
          <TextInput label="Phone" value={designerForm.phone} onChangeText={(v) => setDesignerForm((f) => ({ ...f, phone: v.replace(/[^0-9]/g, '') }))} keyboardType="phone-pad" mode="outlined" style={styles.input} />
          <TextInput label="Initial Password" value={designerForm.password} onChangeText={(v) => setDesignerForm((f) => ({ ...f, password: v }))} secureTextEntry mode="outlined" style={styles.input} />
          <Button
            mode="contained" loading={createDesignerMut.isPending} style={styles.saveBtn}
            disabled={!designerForm.name || designerForm.phone.length < 10 || designerForm.password.length < 6}
            onPress={() => createDesignerMut.mutate()}
          >
            Create Account
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterWrap: { padding: 12, paddingBottom: 0 },
  card: { marginBottom: 10, borderRadius: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontWeight: '700', color: colors.textPrimary },
  phone: { fontSize: 12, color: colors.textSecondary },
  metaText: { fontSize: 11, color: colors.textSecondary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  modalSub: { fontSize: 12, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  input: { marginBottom: 12, backgroundColor: '#fff' },
  saveBtn: { marginTop: 4, borderRadius: 10 },
});
