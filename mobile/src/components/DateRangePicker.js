import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { colors } from '../utils/theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const toKey = (d) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  return cells;
}

function isOccupied(dateKey, occupiedRanges) {
  return occupiedRanges.some((r) => dateKey >= r.start_date && dateKey <= r.end_date);
}

function rangeHasOccupiedDay(startKey, endKey, occupiedRanges) {
  return occupiedRanges.some((r) => startKey <= r.end_date && endKey >= r.start_date);
}

// Lightweight two-tap calendar — no native calendar dependency, so it renders
// identically on web and native without extra platform-specific wiring.
export default function DateRangePicker({ startDate, endDate, onChange, occupiedRanges = [], minDate }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = minDate ? new Date(minDate) : today;
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const cells = useMemo(() => buildMonthGrid(viewDate.getFullYear(), viewDate.getMonth()), [viewDate]);
  const minKey = toKey(min);

  const handlePress = (date) => {
    const key = toKey(date);
    if (!startDate || (startDate && endDate)) {
      onChange(key, null);
      return;
    }
    // Selecting the end date
    if (key < startDate) { onChange(key, null); return; }
    if (rangeHasOccupiedDay(startDate, key, occupiedRanges)) return; // silently ignore — UI shows the range as blocked
    onChange(startDate, key);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="chevron-left" size={20} onPress={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))} />
        <Text style={styles.monthLabel}>{viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
        <IconButton icon="chevron-right" size={20} onPress={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))} />
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w, i) => <Text key={i} style={styles.weekday}>{w}</Text>)}
      </View>

      <View style={styles.grid}>
        {cells.map((date, idx) => {
          if (!date) return <View key={idx} style={styles.cell} />;
          const key = toKey(date);
          const disabled = key < minKey || isOccupied(key, occupiedRanges);
          const isStart = key === startDate;
          const isEnd = key === endDate;
          const inRange = startDate && endDate && key > startDate && key < endDate;
          return (
            <TouchableOpacity
              key={idx}
              disabled={disabled}
              onPress={() => handlePress(date)}
              style={[
                styles.cell, styles.dayCell,
                inRange && styles.inRange,
                (isStart || isEnd) && styles.selected,
                disabled && styles.disabledCell,
              ]}
            >
              <Text style={[styles.dayText, (isStart || isEnd) && styles.selectedText, disabled && styles.disabledText]}>
                {date.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.legendRow}>
        <LegendDot color={colors.border} label="Unavailable" />
        <LegendDot color={roleAccentFallback()} label="Selected" />
      </View>
    </View>
  );
}

function roleAccentFallback() { return colors.primary; }

function LegendDot({ color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const CELL_SIZE = 36;

const styles = StyleSheet.create({
  container: { backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthLabel: { fontWeight: '700', color: colors.textPrimary, fontSize: 14 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 4 },
  weekday: { width: CELL_SIZE, textAlign: 'center', fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: CELL_SIZE, alignItems: 'center', justifyContent: 'center' },
  dayCell: { borderRadius: 8 },
  dayText: { fontSize: 13, color: colors.textPrimary },
  inRange: { backgroundColor: colors.primary + '15' },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: '#fff', fontWeight: '700' },
  disabledCell: { opacity: 0.35 },
  disabledText: { textDecorationLine: 'line-through' },
  legendRow: { flexDirection: 'row', gap: 16, marginTop: 10, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: colors.textSecondary },
});
