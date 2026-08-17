import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI, adminAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.admin.accent;
const SUGGESTED_COLORS = ['#D93025', '#1967D2', '#188038', '#F9AB00', '#000000', '#FFFFFF'];

export default function CreateDesignRequestScreen({ navigation }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [bookingId, setBookingId] = useState(null);
  const [designerId, setDesignerId] = useState(null);
  const [briefContent, setBriefContent] = useState('');
  const [mainContent, setMainContent] = useState('');
  const [subContent, setSubContent] = useState('');
  const [colors_, setColors] = useState([]);

  const { data: bookings, isLoading: bookingsLoading } = useQuery({
    queryKey: ['eligible-bookings'],
    queryFn: () => designRequestsAPI.getEligibleBookings().then((r) => r.data.bookings),
  });
  const { data: designers } = useQuery({
    queryKey: ['designers'],
    queryFn: () => adminAPI.getUsers('designer').then((r) => r.data.users),
  });

  const createMut = useMutation({
    mutationFn: () => designRequestsAPI.create({
      booking_id: bookingId, designer_id: designerId, brief_content: briefContent, brief_colors: colors_,
      main_content: mainContent, sub_content: subContent,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-design-requests'] });
      qc.invalidateQueries({ queryKey: ['eligible-bookings'] });
      snack.showSuccess('Design brief sent!');
      navigation.goBack();
    },
  });

  const toggleColor = (c) => setColors((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  if (bookingsLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.sectionLabel}>Select an approved booking</Text>
      {(bookings || []).length === 0 ? (
        <Text style={styles.empty}>No approved bookings without a design yet.</Text>
      ) : (
        bookings.map((b) => (
          <TouchableOpacity key={b.id} style={[styles.optionCard, bookingId === b.id && styles.optionCardActive]} onPress={() => setBookingId(b.id)}>
            <Text style={styles.optionTitle}>{b.place?.title}</Text>
            <Text style={styles.optionSub}>{b.customer?.name} · {b.start_date} → {b.end_date}</Text>
          </TouchableOpacity>
        ))
      )}

      <Text style={styles.sectionLabel}>Assign a designer (optional for now)</Text>
      {(designers || []).length === 0 ? (
        <Text style={styles.empty}>No designer accounts yet — add one from Users.</Text>
      ) : (
        <View style={styles.chipRow}>
          {designers.map((d) => (
            <TouchableOpacity key={d.id} style={[styles.chip, designerId === d.id && { backgroundColor: accent, borderColor: accent }]} onPress={() => setDesignerId(d.id === designerId ? null : d.id)}>
              <Text style={{ color: designerId === d.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{d.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>Brief colors</Text>
      <View style={styles.colorRow}>
        {SUGGESTED_COLORS.map((c) => (
          <TouchableOpacity key={c} onPress={() => toggleColor(c)} style={[styles.colorSwatch, { backgroundColor: c }, colors_.includes(c) && styles.colorSwatchSelected]} />
        ))}
      </View>

      <Text style={styles.sectionLabel}>Ad copy — rendered directly on the design</Text>
      <TextInput
        label="Main headline"
        value={mainContent} onChangeText={setMainContent}
        mode="outlined" style={styles.input}
      />
      <TextInput
        label="Sub text (tagline / details)"
        value={subContent} onChangeText={setSubContent}
        mode="outlined" style={styles.input}
      />

      <TextInput
        label="Notes for the designer (not rendered, just guidance)"
        value={briefContent} onChangeText={setBriefContent}
        mode="outlined" multiline numberOfLines={3} style={styles.input}
      />

      <Button
        mode="contained" buttonColor={accent} style={styles.submitBtn}
        disabled={!bookingId || !mainContent.trim() || createMut.isPending}
        loading={createMut.isPending}
        onPress={() => createMut.mutate()}
      >
        Send Brief
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 16, marginBottom: 8, textTransform: 'uppercase' },
  empty: { color: colors.textSecondary, fontStyle: 'italic', fontSize: 12 },
  optionCard: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1.5, borderColor: 'transparent' },
  optionCardActive: { borderColor: accent },
  optionTitle: { fontWeight: '700', color: colors.textPrimary, fontSize: 13 },
  optionSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorSwatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: colors.border },
  colorSwatchSelected: { borderColor: accent, borderWidth: 3 },
  input: { marginTop: 16, backgroundColor: '#fff' },
  submitBtn: { marginTop: 20, borderRadius: 10 },
});
