import React, { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, IconButton, Portal, Modal, Button, TextInput, ActivityIndicator } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import PlaceCard from '../../components/PlaceCard';
import { MapView, Marker, DEFAULT_REGION } from '../../components/PlatformMap';
import { placesAPI, flexieTypesAPI, locationsAPI } from '../../api';
import { setBrowseViewMode, toggleSatelliteView } from '../../store/uiSlice';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.customer.accent;

export default function BrowseScreen({ navigation }) {
  const dispatch = useDispatch();
  const { browseViewMode, satelliteView } = useSelector((s) => s.ui);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [flexieTypeId, setFlexieTypeId] = useState(null);
  const [stateId, setStateId] = useState(null);
  const [cityId, setCityId] = useState(null);
  const [areaId, setAreaId] = useState(null);
  const [ownershipType, setOwnershipType] = useState(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [query, setQuery] = useState('');

  const { data: flexieTypes } = useQuery({ queryKey: ['flexie-types'], queryFn: () => flexieTypesAPI.getAll().then((r) => r.data.flexieTypes) });
  const { data: countries } = useQuery({ queryKey: ['countries'], queryFn: () => locationsAPI.getCountries().then((r) => r.data.countries) });
  const { data: states } = useQuery({
    queryKey: ['states', countries?.[0]?.id],
    queryFn: () => locationsAPI.getStates(countries[0].id).then((r) => r.data.states),
    enabled: !!countries?.length,
  });
  const { data: cities } = useQuery({
    queryKey: ['cities', stateId],
    queryFn: () => locationsAPI.getCities(stateId).then((r) => r.data.cities),
    enabled: !!stateId,
  });
  const { data: areas } = useQuery({
    queryKey: ['areas', cityId],
    queryFn: () => locationsAPI.getAreas(cityId).then((r) => r.data.areas),
    enabled: !!cityId,
  });

  const searchParams = useMemo(() => ({
    flexie_type_id: flexieTypeId || undefined,
    state_id: stateId || undefined,
    city_id: cityId || undefined,
    area_id: areaId || undefined,
    ownership_type: ownershipType || undefined,
    min_price: minPrice || undefined,
    max_price: maxPrice || undefined,
    q: query.trim() || undefined,
  }), [flexieTypeId, stateId, cityId, areaId, ownershipType, minPrice, maxPrice, query]);

  const { data: places, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['browse-places', searchParams],
    queryFn: () => placesAPI.search(searchParams).then((r) => r.data.places),
  });

  const activeFilterCount = [flexieTypeId, stateId, cityId, areaId, ownershipType, minPrice, maxPrice].filter(Boolean).length;
  const results = places || [];
  const mapCenter = results.find((p) => p.latitude && p.longitude) || null;

  const clearFilters = () => { setFlexieTypeId(null); setStateId(null); setCityId(null); setAreaId(null); setOwnershipType(null); setMinPrice(''); setMaxPrice(''); };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          mode="outlined" dense placeholder="Search by name, e.g. 'Flyover Hoarding'"
          value={query} onChangeText={setQuery}
          left={<TextInput.Icon icon="magnify" />}
          right={query ? <TextInput.Icon icon="close" onPress={() => setQuery('')} /> : undefined}
          style={styles.searchInput}
        />
      </View>
      <View style={styles.topBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
          <TouchableOpacity onPress={() => setFlexieTypeId(null)} style={[styles.typeChip, !flexieTypeId && { backgroundColor: accent, borderColor: accent }]}>
            <Text style={{ color: !flexieTypeId ? '#fff' : colors.textPrimary, fontSize: 12 }}>All</Text>
          </TouchableOpacity>
          {(flexieTypes || []).map((t) => (
            <TouchableOpacity key={t.id} onPress={() => setFlexieTypeId(t.id)} style={[styles.typeChip, flexieTypeId === t.id && { backgroundColor: accent, borderColor: accent }]}>
              <Text style={{ color: flexieTypeId === t.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{t.icon} {t.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <IconButton icon="tune-variant" size={20} onPress={() => setFiltersVisible(true)} />
        {activeFilterCount > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{activeFilterCount}</Text></View>}
      </View>

      <View style={styles.viewToggleRow}>
        <Text style={styles.resultCount}>{results.length} place{results.length === 1 ? '' : 's'} found</Text>
        <View style={styles.toggleBtns}>
          {browseViewMode === 'map' && (
            <IconButton icon="satellite-variant" size={18} iconColor={satelliteView ? accent : colors.textSecondary} onPress={() => dispatch(toggleSatelliteView())} />
          )}
          <IconButton icon="view-list" size={18} iconColor={browseViewMode === 'list' ? accent : colors.textSecondary} onPress={() => dispatch(setBrowseViewMode('list'))} />
          <IconButton icon="map" size={18} iconColor={browseViewMode === 'map' ? accent : colors.textSecondary} onPress={() => dispatch(setBrowseViewMode('map'))} />
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 60 }} />
      ) : browseViewMode === 'list' ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[accent]} />}
        >
          {results.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>🔎</Text>
              <Text style={styles.emptyTitle}>No places match your filters</Text>
              <Button mode="text" onPress={clearFilters}>Clear filters</Button>
            </View>
          ) : (
            results.map((place) => (
              <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetail', { placeId: place.id })} />
            ))
          )}
        </ScrollView>
      ) : (
        <MapView
          style={{ flex: 1 }}
          mapType={satelliteView ? 'hybrid' : 'standard'}
          initialRegion={DEFAULT_REGION(mapCenter ? Number(mapCenter.latitude) : 17.385, mapCenter ? Number(mapCenter.longitude) : 78.487, mapCenter ? 0.1 : 8)}
        >
          {results.filter((p) => p.latitude && p.longitude).map((p) => (
            <Marker
              key={p.id}
              coordinate={{ latitude: Number(p.latitude), longitude: Number(p.longitude) }}
              title={p.title}
              onPress={() => navigation.navigate('PlaceDetail', { placeId: p.id })}
            />
          ))}
        </MapView>
      )}

      <Portal>
        <Modal visible={filtersVisible} onDismiss={() => setFiltersVisible(false)} contentContainerStyle={styles.modal}>
          <ScrollView>
            <Text style={styles.modalTitle}>Filters</Text>

            <Text style={styles.sectionLabel}>State</Text>
            <View style={styles.chipRow}>
              {(states || []).map((s) => (
                <TouchableOpacity key={s.id} onPress={() => { setStateId(s.id === stateId ? null : s.id); setCityId(null); }} style={[styles.chip, stateId === s.id && { backgroundColor: accent, borderColor: accent }]}>
                  <Text style={{ color: stateId === s.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {!!stateId && (
              <>
                <Text style={styles.sectionLabel}>City</Text>
                <View style={styles.chipRow}>
                  {(cities || []).map((c) => (
                    <TouchableOpacity key={c.id} onPress={() => { setCityId(c.id === cityId ? null : c.id); setAreaId(null); }} style={[styles.chip, cityId === c.id && { backgroundColor: accent, borderColor: accent }]}>
                      <Text style={{ color: cityId === c.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {!!cityId && (areas || []).length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Area</Text>
                <View style={styles.chipRow}>
                  {areas.map((a) => (
                    <TouchableOpacity key={a.id} onPress={() => setAreaId(a.id === areaId ? null : a.id)} style={[styles.chip, areaId === a.id && { backgroundColor: accent, borderColor: accent }]}>
                      <Text style={{ color: areaId === a.id ? '#fff' : colors.textPrimary, fontSize: 12 }}>{a.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.sectionLabel}>Ownership</Text>
            <View style={styles.chipRow}>
              {[{ v: null, l: 'All' }, { v: 'private', l: '🏢 Private' }, { v: 'government', l: '🏛️ Government' }].map((o) => (
                <TouchableOpacity key={o.l} onPress={() => setOwnershipType(o.v)} style={[styles.chip, ownershipType === o.v && { backgroundColor: accent, borderColor: accent }]}>
                  <Text style={{ color: ownershipType === o.v ? '#fff' : colors.textPrimary, fontSize: 12 }}>{o.l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Price per day (₹)</Text>
            <View style={styles.priceRow}>
              <TextInput label="Min" value={minPrice} onChangeText={(v) => setMinPrice(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" mode="outlined" dense style={styles.priceInput} />
              <TextInput label="Max" value={maxPrice} onChangeText={(v) => setMaxPrice(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" mode="outlined" dense style={styles.priceInput} />
            </View>

            <View style={styles.modalBtnRow}>
              <Button mode="outlined" onPress={clearFilters} style={{ flex: 1 }}>Clear All</Button>
              <Button mode="contained" buttonColor={accent} onPress={() => setFiltersVisible(false)} style={{ flex: 1 }}>Apply</Button>
            </View>
          </ScrollView>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchBar: { backgroundColor: '#fff', paddingHorizontal: 12, paddingTop: 8 },
  searchInput: { backgroundColor: '#fff' },
  topBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingLeft: 8 },
  typeScroll: { flex: 1 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginVertical: 8, marginRight: 8, backgroundColor: '#fff' },
  filterBadge: { position: 'absolute', top: 4, right: 4, backgroundColor: accent, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  filterBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  viewToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, backgroundColor: '#fff' },
  resultCount: { fontSize: 12, color: colors.textSecondary },
  toggleBtns: { flexDirection: 'row' },
  scroll: { padding: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  modal: { backgroundColor: '#fff', margin: 20, borderRadius: 16, padding: 20, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.textPrimary },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginTop: 12, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  priceRow: { flexDirection: 'row', gap: 10 },
  priceInput: { flex: 1, backgroundColor: '#fff' },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
});
