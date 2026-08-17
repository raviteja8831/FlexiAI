import React from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, FAB, ActivityIndicator, Button } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import PlaceCard from '../../components/PlaceCard';
import { placesAPI } from '../../api';
import { roleColors, colors } from '../../utils/theme';

const accent = roleColors.owner.accent;

export default function PlacesScreen({ navigation }) {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['my-places'],
    queryFn: () => placesAPI.getMine().then((r) => r.data.places),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: 60 }} />;

  const places = data || [];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[accent]} />}
      >
        {places.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>🪧</Text>
            <Text style={styles.emptyTitle}>No places listed yet</Text>
            <Text style={styles.emptySub}>List your advertising space to start earning from bookings</Text>
            <Button mode="contained" buttonColor={accent} style={styles.emptyBtn} onPress={() => navigation.navigate('PlaceForm')}>
              List My First Place
            </Button>
          </View>
        ) : (
          places.map((place) => (
            <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetail', { placeId: place.id })} />
          ))
        )}
        <View style={{ height: 90 }} />
      </ScrollView>

      {places.length > 0 && (
        <FAB icon="plus" label="Add Place" style={[styles.fab, { backgroundColor: accent }]} onPress={() => navigation.navigate('PlaceForm')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 12 },
  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 64, marginBottom: 12 },
  emptyTitle: { fontWeight: '700', fontSize: 17, color: colors.textPrimary },
  emptySub: { color: colors.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: 20 },
  emptyBtn: { borderRadius: 10, paddingHorizontal: 16 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
