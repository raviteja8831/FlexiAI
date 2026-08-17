import React from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Text, Chip, ActivityIndicator, Button } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.designer.accent;

export default function DesignDetailScreen({ route }) {
  const { id } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();

  const { data: dr, isLoading } = useQuery({
    queryKey: ['design-request', id],
    queryFn: () => designRequestsAPI.getOne(id).then((r) => r.data.designRequest),
  });

  const uploadMut = useMutation({
    mutationFn: async (asset) => {
      const blob = await (await fetch(asset.uri)).blob();
      const fd = new FormData();
      fd.append('image', blob, asset.fileName || `sample_${Date.now()}.jpg`);
      return designRequestsAPI.uploadAsset(id, fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['design-request', id] });
      qc.invalidateQueries({ queryKey: ['designer-queue'] });
      snack.showSuccess('Sample uploaded!');
    },
  });

  const handlePick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { snack.showWarning('Photo library permission denied.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) uploadMut.mutate(result.assets[0]);
  };

  if (isLoading || !dr) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const briefPhotos = dr.assets?.filter((a) => a.role === 'brief_photo') || [];
  const samples = dr.assets?.filter((a) => a.role === 'sample') || [];
  const canUpload = !['customer_approved', 'deployed'].includes(dr.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.place}>{dr.place?.title}</Text>
      <Chip compact style={styles.statusChip}>{dr.status.replace(/_/g, ' ')}</Chip>

      <Text style={styles.sectionTitle}>Brief</Text>
      <Text style={styles.brief}>{dr.brief_content}</Text>
      {dr.brief_colors?.length > 0 && (
        <View style={styles.colorRow}>
          {dr.brief_colors.map((c) => (
            <View key={c} style={styles.colorItem}>
              <View style={[styles.colorSwatch, { backgroundColor: c }]} />
              <Text style={styles.colorLabel}>{c}</Text>
            </View>
          ))}
        </View>
      )}

      {briefPhotos.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Reference Photos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoScroll}>
            {briefPhotos.map((p) => <Image key={p.id} source={{ uri: resolveMediaUrl(p.thumbnail_url || p.image_url) }} style={styles.photo} />)}
          </ScrollView>
        </>
      )}

      {dr.status === 'customer_rejected' && !!dr.customer_feedback && (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackTitle}>💬 Customer requested changes</Text>
          <Text style={styles.feedbackText}>{dr.customer_feedback}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Your Samples ({samples.length})</Text>
      <View style={styles.photoGrid}>
        {samples.map((s) => (
          <View key={s.id} style={styles.sampleWrap}>
            <Image source={{ uri: resolveMediaUrl(s.thumbnail_url || s.image_url) }} style={styles.sample} />
            {s.is_selected && <View style={styles.selectedBadge}><Text style={styles.selectedBadgeText}>✓ Selected</Text></View>}
          </View>
        ))}
        {canUpload && (
          <TouchableOpacity style={styles.addSample} onPress={handlePick} disabled={uploadMut.isPending}>
            {uploadMut.isPending ? <ActivityIndicator /> : <Text style={styles.addIcon}>+</Text>}
          </TouchableOpacity>
        )}
      </View>

      {canUpload && (
        <Button mode="contained" buttonColor={accent} style={styles.uploadBtn} onPress={handlePick} loading={uploadMut.isPending}>
          Upload New Sample
        </Button>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  place: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  statusChip: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: accent + '15' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  brief: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  colorRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  colorItem: { alignItems: 'center' },
  colorSwatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  colorLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 4 },
  photoScroll: { marginTop: 4 },
  photo: { width: 120, height: 90, borderRadius: 8, marginRight: 8 },
  feedbackBox: { backgroundColor: colors.error + '10', borderRadius: 10, padding: 12, marginTop: 16 },
  feedbackTitle: { fontWeight: '700', color: colors.error, fontSize: 13 },
  feedbackText: { color: colors.textPrimary, fontSize: 12, marginTop: 4 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sampleWrap: { width: 100, height: 100, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  sample: { width: '100%', height: '100%' },
  selectedBadge: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.success, paddingVertical: 2 },
  selectedBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  addSample: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addIcon: { fontSize: 32, color: colors.textSecondary },
  uploadBtn: { marginTop: 20, borderRadius: 10 },
});
