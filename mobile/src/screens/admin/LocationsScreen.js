import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, List, Chip, ActivityIndicator, Button, SegmentedButtons } from 'react-native-paper';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { locationsAPI } from '../../api';
import { useSnackbar } from '../../components/SnackbarProvider';
import { colors } from '../../utils/theme';

export default function LocationsScreen() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [countryId, setCountryId] = useState(null);
  const [stateId, setStateId] = useState(null);
  const [cityId, setCityId] = useState(null);

  const { data: countries } = useQuery({
    queryKey: ['countries'],
    queryFn: () => locationsAPI.getCountries().then((r) => { const c = r.data.countries; if (c[0]) setCountryId((cur) => cur ?? c[0].id); return c; }),
  });

  const { data: states, isLoading: statesLoading } = useQuery({
    queryKey: ['states', countryId],
    queryFn: () => locationsAPI.getStates(countryId).then((r) => r.data.states),
    enabled: !!countryId,
  });

  const { data: cities, isLoading: citiesLoading } = useQuery({
    queryKey: ['cities', stateId],
    queryFn: () => locationsAPI.getCities(stateId).then((r) => r.data.cities),
    enabled: !!stateId,
  });

  const { data: areas, isLoading: areasLoading } = useQuery({
    queryKey: ['areas', cityId],
    queryFn: () => locationsAPI.getAreas(cityId).then((r) => r.data.areas),
    enabled: !!cityId,
  });

  const verifyCityMut = useMutation({
    mutationFn: (id) => locationsAPI.verifyCity(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cities', stateId] }); snack.showSuccess('City verified'); },
  });
  const verifyAreaMut = useMutation({
    mutationFn: (id) => locationsAPI.verifyArea(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['areas', cityId] }); snack.showSuccess('Area verified'); },
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      <Text style={styles.sectionLabel}>Country</Text>
      <View style={styles.chipRow}>
        {(countries || []).map((c) => (
          <Chip key={c.id} selected={countryId === c.id} onPress={() => { setCountryId(c.id); setStateId(null); setCityId(null); }} style={styles.chip}>
            {c.name}
          </Chip>
        ))}
      </View>

      <Text style={styles.sectionLabel}>State</Text>
      {statesLoading ? <ActivityIndicator /> : (
        <View style={styles.chipRow}>
          {(states || []).map((s) => (
            <Chip key={s.id} selected={stateId === s.id} onPress={() => { setStateId(s.id); setCityId(null); }} style={styles.chip}>
              {s.name}
            </Chip>
          ))}
        </View>
      )}

      {!!stateId && (
        <>
          <Text style={styles.sectionLabel}>Cities — tap ⚠️ unverified to approve</Text>
          {citiesLoading ? <ActivityIndicator /> : (
            <View>
              {(cities || []).map((c) => (
                <List.Item
                  key={c.id}
                  title={c.name}
                  onPress={() => setCityId(c.id)}
                  style={[styles.listItem, cityId === c.id && styles.listItemActive]}
                  right={() => !c.is_verified && (
                    <Button compact mode="text" onPress={() => verifyCityMut.mutate(c.id)}>⚠️ Verify</Button>
                  )}
                />
              ))}
              {cities?.length === 0 && <Text style={styles.empty}>No cities yet for this state.</Text>}
            </View>
          )}
        </>
      )}

      {!!cityId && (
        <>
          <Text style={styles.sectionLabel}>Areas — tap ⚠️ unverified to approve</Text>
          {areasLoading ? <ActivityIndicator /> : (
            <View>
              {(areas || []).map((a) => (
                <List.Item
                  key={a.id}
                  title={a.name}
                  style={styles.listItem}
                  right={() => !a.is_verified && (
                    <Button compact mode="text" onPress={() => verifyAreaMut.mutate(a.id)}>⚠️ Verify</Button>
                  )}
                />
              ))}
              {areas?.length === 0 && <Text style={styles.empty}>No areas yet for this city — owners add these when listing a place.</Text>}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  sectionLabel: { fontWeight: '700', color: colors.textSecondary, fontSize: 12, textTransform: 'uppercase', marginTop: 16, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { marginBottom: 4 },
  listItem: { backgroundColor: '#fff', borderRadius: 10, marginBottom: 6 },
  listItemActive: { borderWidth: 1.5, borderColor: colors.primary },
  empty: { color: colors.textSecondary, fontSize: 13, fontStyle: 'italic' },
});
