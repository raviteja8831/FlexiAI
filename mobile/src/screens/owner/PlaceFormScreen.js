import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, TextInput, Button, Switch, ActivityIndicator, IconButton } from 'react-native-paper';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapView, Marker, DEFAULT_REGION } from '../../components/PlatformMap';
import { flexieTypesAPI, locationsAPI, placesAPI, placeImagesAPI } from '../../api';
import { resolveMediaUrl } from '../../utils/api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.owner.accent;
const STEPS = ['Type & Details', 'Specs', 'Location', 'Pricing', 'Photos'];

const EMPTY = {
  id: null, flexie_type_id: null, title: '', description: '', specs: {},
  address_line: '', pincode: '', country_id: null, state_id: null, city_id: null, area_id: null,
  latitude: null, longitude: null, ownership_type: 'private',
  price_per_day: '', price_per_week: '', price_per_month: '', min_booking_days: '1',
};

export default function PlaceFormScreen({ route, navigation }) {
  const placeId = route.params?.placeId;
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [satellite, setSatellite] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newAreaName, setNewAreaName] = useState('');

  const { data: flexieTypes } = useQuery({ queryKey: ['flexie-types'], queryFn: () => flexieTypesAPI.getAll().then((r) => r.data.flexieTypes) });
  const { data: countries } = useQuery({ queryKey: ['countries'], queryFn: () => locationsAPI.getCountries().then((r) => r.data.countries) });
  const { data: states } = useQuery({
    queryKey: ['states', form.country_id],
    queryFn: () => locationsAPI.getStates(form.country_id).then((r) => r.data.states),
    enabled: !!form.country_id,
  });
  const { data: cities, refetch: refetchCities } = useQuery({
    queryKey: ['cities', form.state_id],
    queryFn: () => locationsAPI.getCities(form.state_id).then((r) => r.data.cities),
    enabled: !!form.state_id,
  });
  const { data: areas, refetch: refetchAreas } = useQuery({
    queryKey: ['areas', form.city_id],
    queryFn: () => locationsAPI.getAreas(form.city_id).then((r) => r.data.areas),
    enabled: !!form.city_id,
  });

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ['place', placeId],
    queryFn: () => placesAPI.getOne(placeId).then((r) => r.data.place),
    enabled: !!placeId,
  });

  // Default to the first (only, for now) seeded country so owners aren't forced to pick India explicitly
  useEffect(() => { if (countries?.length && !form.country_id && !placeId) setForm((f) => ({ ...f, country_id: countries[0].id })); }, [countries]);

  useEffect(() => {
    if (existing) {
      setForm({
        id: existing.id, flexie_type_id: existing.flexie_type_id, title: existing.title || '', description: existing.description || '',
        specs: existing.specs || {}, address_line: existing.address_line || '', pincode: existing.pincode || '',
        country_id: existing.country_id, state_id: existing.state_id, city_id: existing.city_id, area_id: existing.area_id,
        latitude: existing.latitude ? Number(existing.latitude) : null, longitude: existing.longitude ? Number(existing.longitude) : null,
        ownership_type: existing.ownership_type || 'private',
        price_per_day: existing.price_per_day ? String(existing.price_per_day) : '',
        price_per_week: existing.price_per_week ? String(existing.price_per_week) : '',
        price_per_month: existing.price_per_month ? String(existing.price_per_month) : '',
        min_booking_days: String(existing.min_booking_days || 1),
      });
      setImages(existing.images || []);
    }
  }, [existing]);

  const selectedType = flexieTypes?.find((t) => t.id === form.flexie_type_id);
  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));
  const setSpec = (key, val) => setForm((f) => ({ ...f, specs: { ...f.specs, [key]: val } }));

  const saveMut = useMutation({
    mutationFn: () => {
      const payload = {
        flexie_type_id: form.flexie_type_id, title: form.title, description: form.description, specs: form.specs,
        address_line: form.address_line, pincode: form.pincode,
        country_id: form.country_id, state_id: form.state_id, city_id: form.city_id, area_id: form.area_id,
        latitude: form.latitude, longitude: form.longitude, ownership_type: form.ownership_type,
        price_per_day: form.price_per_day || null, price_per_week: form.price_per_week || null,
        price_per_month: form.price_per_month || null, min_booking_days: Number(form.min_booking_days) || 1,
      };
      return form.id ? placesAPI.update(form.id, payload) : placesAPI.create(payload);
    },
    onSuccess: ({ data }) => {
      setForm((f) => ({ ...f, id: data.place.id }));
      qc.invalidateQueries({ queryKey: ['my-places'] });
      setStep(4);
    },
  });

  const uploadMut = useMutation({
    mutationFn: async (asset) => {
      const blob = await (await fetch(asset.uri)).blob();
      const fd = new FormData();
      fd.append('image', blob, asset.fileName || `photo_${Date.now()}.jpg`);
      return placeImagesAPI.upload(form.id, fd);
    },
    onSuccess: ({ data }) => setImages((imgs) => [...imgs, data.image]),
  });

  const removeImageMut = useMutation({
    mutationFn: (imageId) => placeImagesAPI.remove(imageId),
    onSuccess: (_d, imageId) => setImages((imgs) => imgs.filter((i) => i.id !== imageId)),
  });

  const setPrimaryMut = useMutation({
    mutationFn: (imageId) => placeImagesAPI.setPrimary(imageId),
    onSuccess: (_d, imageId) => setImages((imgs) => imgs.map((i) => ({ ...i, is_primary: i.id === imageId }))),
  });

  const submitMut = useMutation({
    mutationFn: () => placesAPI.submit(form.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-places'] });
      snack.showSuccess('Submitted for admin approval!');
      navigation.goBack();
    },
  });

  const handleGPS = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { snack.showWarning('Location permission denied — tap the map instead.'); return; }
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    setForm((f) => ({ ...f, latitude: loc.coords.latitude, longitude: loc.coords.longitude }));
    snack.showSuccess('GPS location captured!');
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { snack.showWarning('Photo library permission denied.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled && result.assets?.[0]) uploadMut.mutate(result.assets[0]);
  };

  const handleAddCity = async () => {
    if (!newCityName.trim() || !form.state_id) return;
    const { data } = await locationsAPI.createCity(form.state_id, newCityName.trim());
    await refetchCities();
    setForm((f) => ({ ...f, city_id: data.city.id, area_id: null }));
    setNewCityName('');
  };

  const handleAddArea = async () => {
    if (!newAreaName.trim() || !form.city_id) return;
    const { data } = await locationsAPI.createArea(form.city_id, newAreaName.trim());
    await refetchAreas();
    setForm((f) => ({ ...f, area_id: data.area.id }));
    setNewAreaName('');
  };

  const canNextFromDetails = form.flexie_type_id && form.title.trim();
  const canNextFromLocation = form.city_id && form.latitude && form.longitude;
  const canSavePricing = form.price_per_day && Number(form.price_per_day) > 0;

  if (placeId && loadingExisting) return <ActivityIndicator style={{ marginTop: 60 }} />;

  return (
    <View style={styles.container}>
      <View style={styles.progressRow}>
        {STEPS.map((s, idx) => (
          <View key={s} style={styles.progressStep}>
            <View style={[styles.progressDot, idx <= step && { backgroundColor: accent }]} />
            {idx < STEPS.length - 1 && <View style={[styles.progressLine, idx < step && { backgroundColor: accent }]} />}
          </View>
        ))}
      </View>
      <Text style={[styles.stepLabel, { color: accent }]}>{STEPS[step]}</Text>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <>
            <Text style={styles.sectionLabel}>Choose a type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {(flexieTypes || []).map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.typeCard, form.flexie_type_id === t.id && { borderColor: accent, backgroundColor: accent + '10' }]}
                  onPress={() => setForm((f) => ({ ...f, flexie_type_id: t.id, specs: {} }))}
                >
                  <Text style={styles.typeIcon}>{t.icon}</Text>
                  <Text style={styles.typeName}>{t.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput label="Listing Title *" value={form.title} onChangeText={set('title')} mode="outlined" style={styles.input} />
            <TextInput label="Description" value={form.description} onChangeText={set('description')} mode="outlined" multiline numberOfLines={3} style={styles.input} />

            <Text style={styles.sectionLabel}>Ownership</Text>
            <View style={styles.chipRow}>
              {[{ v: 'private', l: '🏢 Private' }, { v: 'government', l: '🏛️ Government / Municipal' }].map((o) => (
                <TouchableOpacity key={o.v} onPress={() => setForm((f) => ({ ...f, ownership_type: o.v }))} style={[styles.chip, form.ownership_type === o.v && { backgroundColor: accent, borderColor: accent }]}>
                  <Text style={{ color: form.ownership_type === o.v ? '#fff' : colors.textPrimary, fontSize: 12 }}>{o.l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button mode="contained" buttonColor={accent} disabled={!canNextFromDetails} onPress={() => setStep(1)} style={styles.nextBtn}>Next: Specs →</Button>
          </>
        )}

        {step === 1 && (
          <>
            {!selectedType?.spec_template?.length && <Text style={styles.emptyHint}>This type has no extra spec fields — tap Next.</Text>}
            {(selectedType?.spec_template || []).map((f) => (
              <View key={f.key} style={styles.specField}>
                {f.type === 'boolean' ? (
                  <View style={styles.switchRow}>
                    <Text>{f.label}</Text>
                    <Switch value={!!form.specs[f.key]} onValueChange={(v) => setSpec(f.key, v)} color={accent} />
                  </View>
                ) : f.type === 'select' ? (
                  <>
                    <Text style={styles.sectionLabel}>{f.label}{f.required ? ' *' : ''}</Text>
                    <View style={styles.chipRow}>
                      {(f.options || []).map((opt) => (
                        <TouchableOpacity key={opt} onPress={() => setSpec(f.key, opt)} style={[styles.chip, form.specs[f.key] === opt && { backgroundColor: accent, borderColor: accent }]}>
                          <Text style={{ color: form.specs[f.key] === opt ? '#fff' : colors.textPrimary, fontSize: 12 }}>{opt}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                ) : (
                  <TextInput
                    label={f.label + (f.required ? ' *' : '')}
                    value={form.specs[f.key] != null ? String(form.specs[f.key]) : ''}
                    onChangeText={(v) => setSpec(f.key, f.type === 'number' ? v.replace(/[^0-9.]/g, '') : v)}
                    keyboardType={f.type === 'number' ? 'decimal-pad' : 'default'}
                    mode="outlined" style={styles.input}
                  />
                )}
              </View>
            ))}
            <View style={styles.btnRow}>
              <Button mode="outlined" onPress={() => setStep(0)} style={styles.backBtn}>← Back</Button>
              <Button mode="contained" buttonColor={accent} onPress={() => setStep(2)} style={styles.nextBtnHalf}>Next: Location →</Button>
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.sectionLabel}>State</Text>
            <View style={styles.chipRow}>
              {(states || []).map((s) => (
                <TouchableOpacity key={s.id} onPress={() => setForm((f) => ({ ...f, state_id: s.id, city_id: null, area_id: null }))} style={[styles.chip, form.state_id === s.id && { backgroundColor: accent, borderColor: accent }]}>
                  <Text style={{ color: form.state_id === s.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {!!form.state_id && (
              <>
                <Text style={styles.sectionLabel}>City</Text>
                <View style={styles.chipRow}>
                  {(cities || []).map((c) => (
                    <TouchableOpacity key={c.id} onPress={() => setForm((f) => ({ ...f, city_id: c.id, area_id: null }))} style={[styles.chip, form.city_id === c.id && { backgroundColor: accent, borderColor: accent }]}>
                      <Text style={{ color: form.city_id === c.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.addRow}>
                  <TextInput dense mode="outlined" placeholder="City not listed? Add it" value={newCityName} onChangeText={setNewCityName} style={styles.addInput} />
                  <Button compact onPress={handleAddCity}>Add</Button>
                </View>
              </>
            )}

            {!!form.city_id && (
              <>
                <Text style={styles.sectionLabel}>Area (optional)</Text>
                <View style={styles.chipRow}>
                  {(areas || []).map((a) => (
                    <TouchableOpacity key={a.id} onPress={() => setForm((f) => ({ ...f, area_id: a.id }))} style={[styles.chip, form.area_id === a.id && { backgroundColor: accent, borderColor: accent }]}>
                      <Text style={{ color: form.area_id === a.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{a.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.addRow}>
                  <TextInput dense mode="outlined" placeholder="Area not listed? Add it" value={newAreaName} onChangeText={setNewAreaName} style={styles.addInput} />
                  <Button compact onPress={handleAddArea}>Add</Button>
                </View>
              </>
            )}

            <TextInput label="Address" value={form.address_line} onChangeText={set('address_line')} mode="outlined" style={styles.input} />
            <TextInput label="Pincode" value={form.pincode} onChangeText={set('pincode')} keyboardType="number-pad" mode="outlined" style={styles.input} />

            <View style={styles.mapHeaderRow}>
              <Text style={styles.mapHint}>📍 Tap the map or use GPS to pin your exact spot</Text>
              <IconButton icon="satellite-variant" size={20} iconColor={satellite ? accent : colors.textSecondary} onPress={() => setSatellite((s) => !s)} />
            </View>
            <MapView
              style={styles.map}
              mapType={satellite ? 'hybrid' : 'standard'}
              initialRegion={DEFAULT_REGION(form.latitude || 17.385, form.longitude || 78.487, form.latitude ? 0.02 : 8)}
              onPress={(e) => setForm((f) => ({ ...f, latitude: e.nativeEvent.coordinate.latitude, longitude: e.nativeEvent.coordinate.longitude }))}
            >
              {form.latitude && form.longitude && <Marker coordinate={{ latitude: form.latitude, longitude: form.longitude }} title={form.title} />}
            </MapView>
            <Button mode="outlined" icon="crosshairs-gps" onPress={handleGPS} style={styles.gpsBtn}>Use My GPS Location</Button>

            <View style={styles.btnRow}>
              <Button mode="outlined" onPress={() => setStep(1)} style={styles.backBtn}>← Back</Button>
              <Button mode="contained" buttonColor={accent} disabled={!canNextFromLocation} onPress={() => setStep(3)} style={styles.nextBtnHalf}>Next: Pricing →</Button>
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <TextInput label="Price per day (₹) *" value={form.price_per_day} onChangeText={(v) => set('price_per_day')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
            <TextInput label="Price per week (₹)" value={form.price_per_week} onChangeText={(v) => set('price_per_week')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
            <TextInput label="Price per month (₹)" value={form.price_per_month} onChangeText={(v) => set('price_per_month')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
            <TextInput label="Minimum booking (days)" value={form.min_booking_days} onChangeText={(v) => set('min_booking_days')(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" mode="outlined" style={styles.input} />
            <View style={styles.btnRow}>
              <Button mode="outlined" onPress={() => setStep(2)} style={styles.backBtn}>← Back</Button>
              <Button mode="contained" buttonColor={accent} loading={saveMut.isPending} disabled={!canSavePricing || saveMut.isPending} onPress={() => saveMut.mutate()} style={styles.nextBtnHalf}>
                Save & Continue →
              </Button>
            </View>
          </>
        )}

        {step === 4 && (
          <>
            <Text style={styles.sectionLabel}>Photos ({images.length})</Text>
            <View style={styles.photoGrid}>
              {images.map((img) => (
                <View key={img.id} style={styles.photoWrap}>
                  <Image source={{ uri: resolveMediaUrl(img.thumbnail_url || img.image_url) }} style={styles.photo} />
                  {img.is_primary && <View style={styles.primaryBadge}><Text style={styles.primaryBadgeText}>Primary</Text></View>}
                  <View style={styles.photoActions}>
                    {!img.is_primary && <IconButton icon="star-outline" size={16} onPress={() => setPrimaryMut.mutate(img.id)} style={styles.photoActionBtn} />}
                    <IconButton icon="delete-outline" size={16} onPress={() => removeImageMut.mutate(img.id)} style={styles.photoActionBtn} />
                  </View>
                </View>
              ))}
              <TouchableOpacity style={styles.addPhoto} onPress={handlePickImage} disabled={uploadMut.isPending}>
                {uploadMut.isPending ? <ActivityIndicator /> : <Text style={styles.addPhotoIcon}>+</Text>}
              </TouchableOpacity>
            </View>

            <View style={styles.btnRow}>
              <Button mode="outlined" onPress={() => setStep(3)} style={styles.backBtn}>← Back</Button>
              <Button mode="contained" buttonColor={accent} loading={submitMut.isPending} disabled={images.length === 0 || submitMut.isPending} onPress={() => submitMut.mutate()} style={styles.nextBtnHalf}>
                Submit for Approval
              </Button>
            </View>
            <Button mode="text" onPress={() => navigation.goBack()} style={{ marginTop: 4 }}>Save as draft & exit</Button>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  progressRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16 },
  progressStep: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  progressDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  progressLine: { flex: 1, height: 2, backgroundColor: colors.border, marginHorizontal: 2 },
  stepLabel: { textAlign: 'center', fontWeight: '700', marginTop: 8, marginBottom: 4 },
  scroll: { padding: 16, paddingBottom: 60 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  emptyHint: { color: colors.textSecondary, fontStyle: 'italic', marginBottom: 12 },
  typeCard: { alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, marginRight: 10, minWidth: 90 },
  typeIcon: { fontSize: 28 },
  typeName: { fontSize: 11, marginTop: 4, textAlign: 'center', color: colors.textPrimary },
  input: { marginBottom: 12, backgroundColor: '#fff' },
  specField: { marginBottom: 8 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  addInput: { flex: 1, backgroundColor: '#fff' },
  mapHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mapHint: { flex: 1, color: colors.textSecondary, fontSize: 12 },
  map: { height: 220, borderRadius: 12, marginBottom: 10 },
  gpsBtn: { marginBottom: 10, borderRadius: 8 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  backBtn: { flex: 1 },
  nextBtn: { marginTop: 8, borderRadius: 10 },
  nextBtnHalf: { flex: 1, borderRadius: 10 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoWrap: { width: 100, height: 100, borderRadius: 10, overflow: 'hidden', position: 'relative' },
  photo: { width: '100%', height: '100%' },
  primaryBadge: { position: 'absolute', top: 4, left: 4, backgroundColor: colors.success, borderRadius: 4, paddingHorizontal: 4 },
  primaryBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  photoActions: { position: 'absolute', bottom: 0, right: 0, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.4)', borderTopLeftRadius: 8 },
  photoActionBtn: { margin: 0 },
  addPhoto: { width: 100, height: 100, borderRadius: 10, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addPhotoIcon: { fontSize: 32, color: colors.textSecondary },
});
