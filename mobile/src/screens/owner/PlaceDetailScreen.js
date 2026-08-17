import React from 'react';
import { View, ScrollView, StyleSheet, Image, Alert } from 'react-native';
import { Text, Button, ActivityIndicator, Chip } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { placesAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.owner.accent;

export default function PlaceDetailScreen({ route, navigation }) {
  const { placeId } = route.params;
  const qc = useQueryClient();
  const snack = useSnackbar();

  const { data: place, isLoading } = useQuery({
    queryKey: ['place', placeId],
    queryFn: () => placesAPI.getOne(placeId).then((r) => r.data.place),
  });

  const submitMut = useMutation({
    mutationFn: () => placesAPI.submit(placeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-places'] });
      qc.invalidateQueries({ queryKey: ['place', placeId] });
      snack.showSuccess('Submitted for admin approval!');
    },
  });

  const removeMut = useMutation({
    mutationFn: () => placesAPI.remove(placeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-places'] });
      snack.showSuccess('Place removed');
      navigation.goBack();
    },
  });

  if (isLoading || !place) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const confirmDelete = () => Alert.alert('Remove Place', `Remove "${place.title}"? This cannot be undone.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => removeMut.mutate() },
  ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {place.images?.length > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
          {place.images.map((img) => (
            <Image key={img.id} source={{ uri: resolveMediaUrl(img.image_url) }} style={styles.galleryImage} />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.gallery, styles.noImage]}>
          <Text style={{ fontSize: 48 }}>{place.flexieType?.icon || '🪧'}</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{place.ownership_type === 'government' ? '🏛️ ' : ''}{place.title}</Text>
          <StatusChip status={place.status} />
        </View>
        <Text style={styles.location}>📍 {[place.area?.name, place.city?.name, place.state?.name].filter(Boolean).join(', ')}</Text>
        {!!place.description && <Text style={styles.description}>{place.description}</Text>}

        {place.status === 'rejected' && !!place.rejection_reason && (
          <View style={styles.rejectionBox}>
            <Text style={styles.rejectionTitle}>⚠️ Rejected by admin</Text>
            <Text style={styles.rejectionText}>{place.rejection_reason}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Specs</Text>
        <View style={styles.specGrid}>
          {(place.flexieType?.spec_template || []).map((f) => {
            const val = place.specs?.[f.key];
            if (val === undefined || val === '' || val === null) return null;
            return <Chip key={f.key} style={styles.specChip}>{f.label}: {f.type === 'boolean' ? (val ? 'Yes' : 'No') : val}</Chip>;
          })}
        </View>

        <Text style={styles.sectionTitle}>Pricing</Text>
        <View style={styles.priceRow}>
          <PriceBox label="Per day" value={place.price_per_day} />
          <PriceBox label="Per week" value={place.price_per_week} />
          <PriceBox label="Per month" value={place.price_per_month} />
        </View>

        <View style={styles.actions}>
          <Button mode="outlined" onPress={() => navigation.navigate('PlaceForm', { placeId })} style={styles.actionBtn}>
            Edit Listing
          </Button>
          {['draft', 'rejected'].includes(place.status) && (
            <Button mode="contained" buttonColor={accent} loading={submitMut.isPending} onPress={() => submitMut.mutate()} style={styles.actionBtn}>
              Submit for Approval
            </Button>
          )}
        </View>
        <Button mode="text" textColor={colors.error} onPress={confirmDelete} style={{ marginTop: 8 }}>
          Remove Place
        </Button>
      </View>
    </ScrollView>
  );
}

function PriceBox({ label, value }) {
  return (
    <View style={styles.priceBox}>
      <Text style={styles.priceValue}>{value ? `₹${Number(value).toLocaleString()}` : '—'}</Text>
      <Text style={styles.priceLabel}>{label}</Text>
    </View>
  );
}

const STATUS_STYLE = {
  draft: { bg: '#5F636820', fg: '#5F6368', label: 'Draft' },
  pending_approval: { bg: '#F9AB0020', fg: '#B26A00', label: 'Pending Approval' },
  approved: { bg: '#18803820', fg: '#188038', label: 'Approved' },
  rejected: { bg: '#D9302520', fg: '#D93025', label: 'Rejected' },
  inactive: { bg: '#5F636820', fg: '#5F6368', label: 'Inactive' },
  suspended: { bg: '#D9302520', fg: '#D93025', label: 'Suspended' },
};

function StatusChip({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.draft;
  return <Chip compact style={{ backgroundColor: s.bg }} textStyle={{ color: s.fg, fontWeight: '700', fontSize: 11 }}>{s.label}</Chip>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  gallery: { height: 220 },
  galleryImage: { width: 400, height: 220 },
  noImage: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border + '40' },
  content: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  location: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  description: { fontSize: 14, color: colors.textPrimary, marginTop: 12, lineHeight: 20 },
  rejectionBox: { backgroundColor: colors.error + '10', borderRadius: 10, padding: 12, marginTop: 14 },
  rejectionTitle: { fontWeight: '700', color: colors.error, fontSize: 13 },
  rejectionText: { color: colors.textPrimary, fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginTop: 20, marginBottom: 8, textTransform: 'uppercase' },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: { backgroundColor: accent + '10' },
  priceRow: { flexDirection: 'row', gap: 10 },
  priceBox: { flex: 1, backgroundColor: '#fff', borderRadius: 10, padding: 12, alignItems: 'center' },
  priceValue: { fontWeight: '800', fontSize: 15, color: colors.textPrimary },
  priceLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 24 },
  actionBtn: { flex: 1, borderRadius: 10 },
});
