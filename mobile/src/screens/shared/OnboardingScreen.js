import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Button, TextInput } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../../api';
import { updateUser } from '../../store/authSlice';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

const ROLES = [
  { value: 'customer', icon: '🔎', title: 'Book advertising space', sub: 'Search and book banners, flexes, hoardings and more' },
  { value: 'owner', icon: '🪧', title: 'List my advertising space', sub: 'Register your site and earn from bookings' },
];

export default function OnboardingScreen() {
  const dispatch = useDispatch();
  const snack = useSnackbar();
  const { user } = useSelector((s) => s.auth);
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');

  const setupMut = useMutation({
    mutationFn: (data) => authAPI.setupProfile(data),
    onSuccess: ({ data }) => {
      dispatch(updateUser({ name: data.user.name, role: data.user.role }));
      snack.showSuccess(`Welcome to FlexieAI, ${data.user.name}!`);
    },
  });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.headerLogo}>🪧</Text>
        <Text style={styles.headerTitle}>Welcome to FlexieAI</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.emoji}>👋</Text>
        <Text style={styles.stepTitle}>What's your name?</Text>
        <TextInput
          label="Your full name"
          value={name}
          onChangeText={setName}
          mode="outlined"
          style={styles.input}
          autoFocus
        />

        <Text style={styles.label}>What brings you here?</Text>
        {ROLES.map((r) => (
          <TouchableOpacity
            key={r.value}
            style={[styles.roleCard, role === r.value && styles.roleCardActive]}
            onPress={() => setRole(r.value)}
          >
            <Text style={styles.roleIcon}>{r.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.roleTitle, role === r.value && styles.roleTitleActive]}>{r.title}</Text>
              <Text style={styles.roleSub}>{r.sub}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <Button
          mode="contained"
          style={styles.btn}
          contentStyle={styles.btnContent}
          disabled={!name.trim() || setupMut.isPending}
          loading={setupMut.isPending}
          onPress={() => setupMut.mutate({ name: name.trim(), role })}
        >
          Get Started
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  header: { alignItems: 'center', paddingTop: 64, paddingBottom: 24 },
  headerLogo: { fontSize: 44 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', marginTop: 8 },
  content: { flex: 1, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  emoji: { fontSize: 40, marginBottom: 8 },
  stepTitle: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 16 },
  input: { marginBottom: 24, backgroundColor: '#fff' },
  label: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 },
  roleCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, marginBottom: 12 },
  roleCardActive: { borderColor: colors.primary, backgroundColor: colors.primary + '0d' },
  roleIcon: { fontSize: 30 },
  roleTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  roleTitleActive: { color: colors.primary },
  roleSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  btn: { borderRadius: 12, marginTop: 16 },
  btnContent: { paddingVertical: 8 },
});
