import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, Image, TouchableOpacity, Platform } from 'react-native';
import { Text, Chip, ActivityIndicator, Button, SegmentedButtons, Portal, Modal, IconButton } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { designRequestsAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { buildVariationSpecs, DEFAULT_LAYOUT } from '../../utils/designComposer';
import DesignComposerEngine from '../../components/DesignComposerEngine';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.designer.accent;

async function downloadVariation(variation) {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = variation.dataUrl;
    a.download = `design-${variation.id}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) await Sharing.shareAsync(variation.uri);
}

export default function DesignDetailScreen({ route }) {
  const { id } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();
  const engineRef = useRef(null);
  const [layout, setLayout] = useState(DEFAULT_LAYOUT);
  const [variations, setVariations] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [previewVariation, setPreviewVariation] = useState(null);

  const { data: dr, isLoading } = useQuery({
    queryKey: ['design-request', id],
    queryFn: () => designRequestsAPI.getOne(id).then((r) => r.data.designRequest),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['design-request', id] });
    qc.invalidateQueries({ queryKey: ['designer-queue'] });
  };

  const uploadMut = useMutation({
    mutationFn: async ({ blob, uri, filename }) => {
      const fileBlob = blob || (await (await fetch(uri)).blob());
      const fd = new FormData();
      fd.append('image', fileBlob, filename);
      return designRequestsAPI.uploadAsset(id, fd);
    },
    onSuccess: () => { invalidate(); snack.showSuccess('Sample submitted!'); },
  });

  const handlePick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { snack.showWarning('Photo library permission denied.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) uploadMut.mutate({ uri: result.assets[0].uri, filename: result.assets[0].fileName || `sample_${Date.now()}.jpg` });
  };

  const handleGenerate = async () => {
    if (!dr) return;
    setGenerating(true);
    setVariations([]);
    try {
      const specs = buildVariationSpecs(dr, layout);
      const results = await engineRef.current.generateAll(dr, specs);
      setVariations(results);
    } catch (err) {
      snack.showError('Could not generate designs — try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitVariation = (variation) => {
    uploadMut.mutate({ blob: variation.blob, uri: variation.uri, filename: `design-${variation.id}.jpg` });
  };

  if (isLoading || !dr) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const briefPhotosBySlot = Object.fromEntries((dr.assets || []).filter((a) => a.role === 'brief_photo' && a.slot).map((a) => [a.slot, a]));
  const samples = dr.assets?.filter((a) => a.role === 'sample') || [];
  const canUpload = !['customer_approved', 'deployed'].includes(dr.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <DesignComposerEngine ref={engineRef} />

      <Text style={styles.place}>{dr.place?.title}</Text>
      <Chip compact style={styles.statusChip}>{dr.status.replace(/_/g, ' ')}</Chip>

      <Text style={styles.sectionTitle}>Ad Copy</Text>
      <Text style={styles.mainContent}>{dr.main_content}</Text>
      {!!dr.sub_content && <Text style={styles.subContent}>{dr.sub_content}</Text>}
      {!!dr.brief_content && <Text style={styles.brief}>Notes: {dr.brief_content}</Text>}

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

      {Object.keys(briefPhotosBySlot).length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Reference Photos</Text>
          <View style={styles.photoRow}>
            {['main_photo', 'sub_photo', 'logo'].filter((k) => briefPhotosBySlot[k]).map((k) => (
              <View key={k} style={styles.refPhotoWrap}>
                <Image source={{ uri: resolveMediaUrl(briefPhotosBySlot[k].thumbnail_url || briefPhotosBySlot[k].image_url) }} style={styles.refPhoto} />
                <Text style={styles.refPhotoLabel}>{k.replace('_', ' ')}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {dr.status === 'customer_rejected' && !!dr.customer_feedback && (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackTitle}>💬 Customer requested changes</Text>
          <Text style={styles.feedbackText}>{dr.customer_feedback}</Text>
        </View>
      )}

      {canUpload && (
        <>
          <Text style={styles.sectionTitle}>🎨 Canvas — Generate Design Variations</Text>
          <Text style={styles.canvasHint}>Sized to this board's actual dimensions. Adjust layout, then generate 4 color variations to preview, download, or submit.</Text>

          <Text style={styles.controlLabel}>Photo position</Text>
          <SegmentedButtons value={layout.photoAlign} onValueChange={(v) => setLayout((l) => ({ ...l, photoAlign: v }))}
            buttons={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }]} style={styles.segmented} />

          <Text style={styles.controlLabel}>Photo size</Text>
          <SegmentedButtons value={layout.photoSize} onValueChange={(v) => setLayout((l) => ({ ...l, photoSize: v }))}
            buttons={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} style={styles.segmented} />

          <Text style={styles.controlLabel}>Headline font size</Text>
          <SegmentedButtons value={layout.fontSize} onValueChange={(v) => setLayout((l) => ({ ...l, fontSize: v }))}
            buttons={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} style={styles.segmented} />

          <Button mode="contained" buttonColor={accent} style={styles.generateBtn} loading={generating} onPress={handleGenerate}>
            Generate 4 Variations
          </Button>

          {variations.length > 0 && (
            <View style={styles.variationGrid}>
              {variations.map((v) => (
                <View key={v.id} style={styles.variationCard}>
                  <TouchableOpacity onPress={() => setPreviewVariation(v)}>
                    <Image source={{ uri: v.dataUrl || v.uri }} style={styles.variationImage} resizeMode="cover" />
                  </TouchableOpacity>
                  <View style={styles.variationActions}>
                    <IconButton icon="eye" size={18} onPress={() => setPreviewVariation(v)} />
                    <IconButton icon="download" size={18} onPress={() => downloadVariation(v)} />
                    <Button compact mode="contained" buttonColor={accent} onPress={() => handleSubmitVariation(v)}
                      loading={uploadMut.isPending && uploadMut.variables?.filename === `design-${v.id}.jpg`}>
                      Submit
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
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
        <Button mode="outlined" style={styles.uploadBtn} onPress={handlePick} loading={uploadMut.isPending}>
          Or Upload an Externally-Made File
        </Button>
      )}

      <Portal>
        <Modal visible={!!previewVariation} onDismiss={() => setPreviewVariation(null)} contentContainerStyle={styles.previewModal}>
          <Text style={styles.previewTitle}>Print Preview</Text>
          {!!previewVariation && (
            <Image source={{ uri: previewVariation.dataUrl || previewVariation.uri }} style={styles.previewImage} resizeMode="contain" />
          )}
          <Text style={styles.previewMeta}>
            {previewVariation?.widthPx}×{previewVariation?.heightPx}px — matches this board's aspect ratio
          </Text>
          <View style={styles.previewActions}>
            <Button mode="outlined" onPress={() => downloadVariation(previewVariation)} style={{ flex: 1 }}>Download</Button>
            <Button mode="contained" buttonColor={accent} style={{ flex: 1 }} onPress={() => { handleSubmitVariation(previewVariation); setPreviewVariation(null); }}>
              Submit as Sample
            </Button>
          </View>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  place: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  statusChip: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: accent + '15' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  mainContent: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  subContent: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  brief: { fontSize: 12, color: colors.textSecondary, marginTop: 8, fontStyle: 'italic' },
  colorRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  colorItem: { alignItems: 'center' },
  colorSwatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  colorLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 4 },
  photoRow: { flexDirection: 'row', gap: 10 },
  refPhotoWrap: { alignItems: 'center' },
  refPhoto: { width: 90, height: 70, borderRadius: 8 },
  refPhotoLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 4, textTransform: 'capitalize' },
  feedbackBox: { backgroundColor: colors.error + '10', borderRadius: 10, padding: 12, marginTop: 16 },
  feedbackTitle: { fontWeight: '700', color: colors.error, fontSize: 13 },
  feedbackText: { color: colors.textPrimary, fontSize: 12, marginTop: 4 },
  canvasHint: { fontSize: 12, color: colors.textSecondary, marginBottom: 12 },
  controlLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 10, marginBottom: 6 },
  segmented: { marginBottom: 4 },
  generateBtn: { marginTop: 16, borderRadius: 10 },
  variationGrid: { marginTop: 16, gap: 12 },
  variationCard: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden' },
  variationImage: { width: '100%', height: 160 },
  variationActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', padding: 8, gap: 4 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sampleWrap: { width: 100, height: 100, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  sample: { width: '100%', height: '100%' },
  selectedBadge: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.success, paddingVertical: 2 },
  selectedBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  addSample: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addIcon: { fontSize: 32, color: colors.textSecondary },
  uploadBtn: { marginTop: 20, borderRadius: 10 },
  previewModal: { backgroundColor: '#fff', margin: 16, borderRadius: 16, padding: 16, maxHeight: '90%' },
  previewTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 },
  previewImage: { width: '100%', height: 400, backgroundColor: colors.background, borderRadius: 8 },
  previewMeta: { fontSize: 11, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  previewActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
