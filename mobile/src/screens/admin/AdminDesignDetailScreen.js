import React from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { Text, Chip, ActivityIndicator, Button } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.admin.accent;

export default function AdminDesignDetailScreen({ route }) {
  const { id } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();

  const { data: dr, isLoading } = useQuery({
    queryKey: ['admin-design-request', id],
    queryFn: () => designRequestsAPI.getOne(id).then((r) => r.data.designRequest),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-design-request', id] });
    qc.invalidateQueries({ queryKey: ['admin-design-requests'] });
  };

  const uploadBriefPhotoMut = useMutation({
    mutationFn: async (asset) => {
      const blob = await (await fetch(asset.uri)).blob();
      const fd = new FormData();
      fd.append('image', blob, asset.fileName || `brief_${Date.now()}.jpg`);
      return designRequestsAPI.uploadAsset(id, fd);
    },
    onSuccess: () => { invalidate(); snack.showSuccess('Reference photo added'); },
  });

  const selectMut = useMutation({
    mutationFn: (assetId) => designRequestsAPI.selectSample(id, assetId),
    onSuccess: () => { invalidate(); snack.showSuccess('Sample sent to customer for approval'); },
  });

  const deployMut = useMutation({
    mutationFn: () => designRequestsAPI.deploy(id),
    onSuccess: () => { invalidate(); snack.showSuccess('Marked as deployed!'); },
  });

  const handleAddPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { snack.showWarning('Photo library permission denied.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) uploadBriefPhotoMut.mutate(result.assets[0]);
  };

  const confirmDeploy = () => Alert.alert('Mark Deployed', 'Confirm the flex has been physically printed and installed?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', onPress: () => deployMut.mutate() },
  ]);

  if (isLoading || !dr) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const briefPhotos = dr.assets?.filter((a) => a.role === 'brief_photo') || [];
  const samples = dr.assets?.filter((a) => a.role === 'sample') || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.place}>{dr.place?.title}</Text>
      <Chip compact style={styles.statusChip}>{dr.status.replace(/_/g, ' ')}</Chip>
      <Text style={styles.meta}>Booking {dr.booking?.start_date} → {dr.booking?.end_date}</Text>

      <Text style={styles.sectionTitle}>Brief</Text>
      <Text style={styles.brief}>{dr.brief_content}</Text>

      <Text style={styles.sectionTitle}>Reference Photos</Text>
      <View style={styles.photoGrid}>
        {briefPhotos.map((p) => <Image key={p.id} source={{ uri: resolveMediaUrl(p.thumbnail_url || p.image_url) }} style={styles.photo} />)}
        <TouchableOpacity style={styles.addPhoto} onPress={handleAddPhoto} disabled={uploadBriefPhotoMut.isPending}>
          {uploadBriefPhotoMut.isPending ? <ActivityIndicator /> : <Text style={styles.addIcon}>+</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Designer Samples ({samples.length})</Text>
      {samples.length === 0 ? (
        <Text style={styles.empty}>Waiting on the designer to submit samples.</Text>
      ) : (
        samples.map((s) => (
          <View key={s.id} style={styles.sampleCard}>
            <Image source={{ uri: resolveMediaUrl(s.image_url) }} style={styles.sampleImage} />
            <View style={styles.sampleActions}>
              {!!s.notes && <Text style={styles.sampleNotes}>{s.notes}</Text>}
              {s.is_selected ? (
                <Chip compact style={{ backgroundColor: colors.success + '20' }} textStyle={{ color: colors.success, fontSize: 10, fontWeight: '700' }}>Selected</Chip>
              ) : (
                <Button compact mode="outlined" onPress={() => selectMut.mutate(s.id)} loading={selectMut.isPending && selectMut.variables === s.id}>
                  Select This
                </Button>
              )}
            </View>
          </View>
        ))
      )}

      {dr.status === 'customer_approved' && (
        <Button mode="contained" buttonColor={colors.success} style={styles.deployBtn} loading={deployMut.isPending} onPress={confirmDeploy}>
          Mark as Deployed
        </Button>
      )}
      {dr.status === 'deployed' && (
        <View style={styles.deployedBox}>
          <Text style={styles.deployedText}>✅ Deployed on {new Date(dr.deployed_at).toLocaleDateString()}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  place: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  statusChip: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: accent + '15' },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  brief: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  empty: { color: colors.textSecondary, fontStyle: 'italic', fontSize: 12 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 100, height: 100, borderRadius: 10 },
  addPhoto: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addIcon: { fontSize: 32, color: colors.textSecondary },
  sampleCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 10, gap: 10 },
  sampleImage: { width: 90, height: 90, borderRadius: 8 },
  sampleActions: { flex: 1, justifyContent: 'space-between' },
  sampleNotes: { fontSize: 12, color: colors.textSecondary },
  deployBtn: { marginTop: 20, borderRadius: 10 },
  deployedBox: { marginTop: 20, backgroundColor: colors.success + '10', borderRadius: 10, padding: 14, alignItems: 'center' },
  deployedText: { color: colors.success, fontWeight: '700' },
});
