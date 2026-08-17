import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from 'react-native-paper';
import { colors, typeAccentPalette } from '../../utils/theme';

const SECTIONS = [
  { key: 'FlexieTypes', icon: '🪧', title: 'Flexie Types', subtitle: 'Banner, hoarding, gantry... and their spec forms' },
  { key: 'Locations', icon: '📍', title: 'Locations', subtitle: 'Countries, states, cities & areas — verify grow-on-write entries' },
  { key: 'NotificationTemplates', icon: '🔔', title: 'Notification Templates', subtitle: 'Edit the wording sent for each platform event' },
  { key: 'Settings', icon: '⚙️', title: 'Platform Settings', subtitle: 'Commission rate, booking hold & reminder windows' },
  { key: 'Users', icon: '👥', title: 'Users', subtitle: 'Activate, deactivate or change roles' },
  { key: 'Reports', icon: '📈', title: 'Reports', subtitle: 'Revenue, bookings trend, top places & owners, occupancy' },
  { key: 'Payouts', icon: '💸', title: 'Owner Payouts', subtitle: 'Review and mark owner payouts as paid' },
  { key: 'DesignRequests', icon: '🎨', title: 'Design Requests', subtitle: 'Assign designers, review samples, deploy final designs' },
];

export default function MasterDataHubScreen({ navigation }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      {SECTIONS.map((s, idx) => (
        <TouchableOpacity key={s.key} style={styles.row} onPress={() => navigation.navigate(s.key)}>
          <View style={[styles.iconBadge, { backgroundColor: typeAccentPalette[idx % typeAccentPalette.length] + '22' }]}>
            <Text style={styles.icon}>{s.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.subtitle}>{s.subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10 },
  iconBadge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 22 },
  title: { fontWeight: '700', color: colors.textPrimary, fontSize: 15 },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  chevron: { fontSize: 24, color: colors.textSecondary },
});
