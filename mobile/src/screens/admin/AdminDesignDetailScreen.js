import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { Text, Chip, ActivityIndicator, Button } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.admin.accent;
const SLOTS = [
  { key: 'main_photo', label: 'Main Photo' },
  { key: 'sub_photo', label: 'Sub Photo' },
  { key: 'logo', label: 'Logo' },
];

export default function AdminDesignDetailScreen({ route }) {
  const { id } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [uploadingSlot, setUploadingSlot] = useState(null);

  const { data: dr, isLoading } = useQuery({
    queryKey: ['admin-design-request', id],
    queryFn: () => designRequestsAPI.getOne(id).then((r) => r.data.designRequest),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-design-request', id] });
    qc.invalidateQueries({ queryKey: ['admin-design-requests'] });
  };

  const uploadBriefPhotoMut = useMutation({
    mutationFn: async ({ asset, slot }) => {
      const blob = await (await fetch(asset.uri)).blob();
      const fd = new FormData();
      fd.append('image', blob, asset.fileName || `brief_${slot}_${Date.now()}.jpg`);
      fd.append('slot', slot);
      return designRequestsAPI.uploadAsset(id, fd);
    },
    onSuccess: () => { invalidate(); snack.showSuccess('Reference photo added'); },
    onSettled: () => setUploadingSlot(null),
  });

  const selectMut = useMutation({
    mutationFn: (assetId) => designRequestsAPI.selectSample(id, assetId),
    onSuccess: () => { invalidate(); snack.showSuccess('Sample sent to customer for approval'); },
  });

  const deployMut = useMutation({
    mutationFn: () => designRequestsAPI.deploy(id),
    onSuccess: () => { invalidate(); snack.showSuccess('Marked as deployed!'); },
  });

  const handlePickForSlot = async (slot) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { snack.showWarning('Photo library permission denied.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) {
      setUploadingSlot(slot);
      uploadBriefPhotoMut.mutate({ asset: result.assets[0], slot });
    }
  };

  const confirmDeploy = () => Alert.alert('Mark Deployed', 'Confirm the flex has been physically printed and installed?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', onPress: () => deployMut.mutate() },
  ]);

  if (isLoading || !dr) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const briefPhotosBySlot = Object.fromEntries((dr.assets || []).filter((a) => a.role === 'brief_photo' && a.slot).map((a) => [a.slot, a]));
  const samples = dr.assets?.filter((a) => a.role === 'sample') || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.place}>{dr.place?.title}</Text>
      <Chip compact style={styles.statusChip}>{dr.status.replace(/_/g, ' ')}</Chip>
      <Text style={styles.meta}>Booking {dr.booking?.start_date} → {dr.booking?.end_date}</Text>

      <Text style={styles.sectionTitle}>Ad Copy</Text>
      <Text style={styles.mainContent}>{dr.main_content}</Text>
      {!!dr.sub_content && <Text style={styles.subContent}>{dr.sub_content}</Text>}
      {!!dr.brief_content && <Text style={styles.brief}>Notes: {dr.brief_content}</Text>}

      <Text style={styles.sectionTitle}>Reference Photos — Main / Sub / Logo</Text>
      <View style={styles.photoGrid}>
        {SLOTS.map((s) => {
          const asset = briefPhotosBySlot[s.key];
          return (
            <TouchableOpacity key={s.key} style={styles.slotTile} onPress={() => handlePickForSlot(s.key)} disabled={uploadingSlot === s.key}>
              {uploadingSlot === s.key ? (
                <ActivityIndicator />
              ) : asset ? (
                <Image source={{ uri: resolveMediaUrl(asset.thumbnail_url || asset.image_url) }} style={styles.slotImage} />
              ) : (
                <Text style={styles.addIcon}>+</Text>
              )}
              <Text style={styles.slotLabel}>{s.label}</Text>
            </TouchableOpacity>
          );
        })}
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
  mainContent: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  subContent: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  brief: { fontSize: 12, color: colors.textSecondary, marginTop: 8, fontStyle: 'italic' },
  empty: { color: colors.textSecondary, fontStyle: 'italic', fontSize: 12 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotTile: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  slotImage: { width: '100%', height: '100%', position: 'absolute' },
  addIcon: { fontSize: 28, color: colors.textSecondary },
  slotLabel: { fontSize: 10, color: colors.textSecondary, position: 'absolute', bottom: 2, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 4, borderRadius: 4 },
  sampleCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 10, gap: 10 },
  sampleImage: { width: 90, height: 90, borderRadius: 8 },
  sampleActions: { flex: 1, justifyContent: 'space-between' },
  sampleNotes: { fontSize: 12, color: colors.textSecondary },
  deployBtn: { marginTop: 20, borderRadius: 10 },
  deployedBox: { marginTop: 20, backgroundColor: colors.success + '10', borderRadius: 10, padding: 14, alignItems: 'center' },
  deployedText: { color: colors.success, fontWeight: '700' },
});
