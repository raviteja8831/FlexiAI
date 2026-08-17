import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image } from 'react-native';
import { Text, Chip, ActivityIndicator, Button, Portal, Modal, TextInput } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

export default function DesignReviewDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [rejecting, setRejecting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const { data: dr, isLoading } = useQuery({
    queryKey: ['customer-design', id],
    queryFn: () => designRequestsAPI.getOne(id).then((r) => r.data.designRequest),
  });

  const approveMut = useMutation({
    mutationFn: () => designRequestsAPI.customerApprove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customer-designs'] });
      snack.showSuccess('Design approved! The owner will arrange printing & installation.');
      navigation.goBack();
    },
  });

  const rejectMut = useMutation({
    mutationFn: () => designRequestsAPI.customerReject(id, feedback),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customer-designs'] });
      snack.showSuccess('Feedback sent to the designer');
      setRejecting(false);
      navigation.goBack();
    },
  });

  if (isLoading || !dr) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const selectedSample = dr.assets?.find((a) => a.role === 'sample' && a.is_selected);
  const canReview = dr.status === 'sample_selected';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.place}>{dr.place?.title}</Text>
      <Chip compact style={styles.statusChip}>{dr.status.replace(/_/g, ' ')}</Chip>

      {selectedSample ? (
        <Image source={{ uri: resolveMediaUrl(selectedSample.image_url) }} style={styles.previewImage} resizeMode="contain" />
      ) : (
        <View style={styles.noImage}><Text style={{ fontSize: 40 }}>🎨</Text></View>
      )}

      <Text style={styles.sectionTitle}>What this design shows</Text>
      <Text style={styles.brief}>{dr.brief_content}</Text>

      {dr.status === 'customer_approved' && <Text style={styles.statusNote}>✅ You approved this design.</Text>}
      {dr.status === 'deployed' && <Text style={styles.statusNote}>✅ This design has been printed and installed on site.</Text>}

      {canReview && (
        <View style={styles.actionRow}>
          <Button mode="outlined" textColor={colors.error} style={styles.actionBtn} onPress={() => setRejecting(true)}>
            Request Changes
          </Button>
          <Button mode="contained" buttonColor={accent} style={styles.actionBtn} loading={approveMut.isPending} onPress={() => approveMut.mutate()}>
            Approve Design
          </Button>
        </View>
      )}

      <Portal>
        <Modal visible={rejecting} onDismiss={() => setRejecting(false)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>What would you like changed?</Text>
          <TextInput label="Feedback for the designer" value={feedback} onChangeText={setFeedback} mode="outlined" multiline numberOfLines={3} style={styles.input} />
          <Button mode="contained" buttonColor={colors.error} loading={rejectMut.isPending} onPress={() => rejectMut.mutate()} style={styles.saveBtn}>
            Send Feedback
          </Button>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  place: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  statusChip: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: accent + '15' },
  previewImage: { width: '100%', height: 260, borderRadius: 12, marginTop: 16, backgroundColor: '#fff' },
  noImage: { width: '100%', height: 200, borderRadius: 12, marginTop: 16, backgroundColor: colors.border + '40', alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  brief: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  statusNote: { marginTop: 20, fontWeight: '700', color: colors.success, textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 24 },
  actionBtn: { flex: 1, borderRadius: 10 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 },
  input: { marginBottom: 16, backgroundColor: '#fff' },
  saveBtn: { borderRadius: 10 },
});
