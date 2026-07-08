import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BottomNav from '../components/BottomNav';
import Screen from '../components/Screen';
import { useAppData } from '../context/AppDataContext';
import colors from '../theme/colors';

export default function AttendanceHistoryScreen({ navigation }) {
  const { historyRecords } = useAppData();
  const [range, setRange] = useState(7);
  const records = historyRecords.slice(0, range === 7 ? 7 : 30);

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.title}>Attendance History</Text>
        <Text style={styles.subtitle}>Review recent workday attendance logs.</Text>

        <View style={styles.filters}>
          {[7, 30].map((days) => (
            <TouchableOpacity
              key={days}
              style={[styles.filterButton, range === days && styles.filterActive]}
              activeOpacity={0.82}
              onPress={() => setRange(days)}
            >
              <Text style={[styles.filterText, range === days && styles.filterTextActive]}>
                Last {days} days
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {records.map((record) => (
          <View key={`${record.date}-${record.status}`} style={styles.recordCard}>
            <View>
              <Text style={styles.recordDate}>{record.date}</Text>
              <Text style={styles.recordDay}>{record.day}</Text>
            </View>
            <View style={styles.timeBlock}>
              <Text style={styles.timeText}>{record.checkIn}</Text>
              <Text style={styles.timeLabel}>In</Text>
            </View>
            <View style={styles.timeBlock}>
              <Text style={styles.timeText}>{record.checkOut}</Text>
              <Text style={styles.timeLabel}>Out</Text>
            </View>
            <View style={[styles.badge, record.status === 'Present' && styles.badgeSuccess]}>
              <Text style={[styles.badgeText, record.status === 'Present' && styles.badgeTextSuccess]}>
                {record.status}
              </Text>
            </View>
          </View>
        ))}
      </Screen>
      <BottomNav active="History" navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 8,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 18,
  },
  filters: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 5,
    marginBottom: 16,
  },
  filterButton: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  filterActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '900',
  },
  filterTextActive: {
    color: colors.surface,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 10,
  },
  recordDate: {
    width: 86,
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  recordDay: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  timeBlock: {
    flex: 1,
    alignItems: 'center',
  },
  timeText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  timeLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  badge: {
    minWidth: 70,
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: colors.warningLight,
    paddingVertical: 7,
    paddingHorizontal: 9,
  },
  badgeSuccess: {
    backgroundColor: colors.successLight,
  },
  badgeText: {
    color: colors.warning,
    fontSize: 11,
    fontWeight: '900',
  },
  badgeTextSuccess: {
    color: colors.success,
  },
});
