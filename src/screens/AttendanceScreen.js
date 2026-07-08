import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/BottomNav';
import PrimaryButton from '../components/PrimaryButton';
import Screen from '../components/Screen';
import { useAppData } from '../context/AppDataContext';
import colors from '../theme/colors';

export default function AttendanceScreen({ navigation }) {
  const { attendance, checkIn, checkOut } = useAppData();
  const now = new Date();

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.title}>Attendance</Text>
        <Text style={styles.subtitle}>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</Text>

        <View style={styles.clockCard}>
          <Text style={styles.clock}>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          <Text style={styles.status}>{attendance.status}</Text>
          <Text style={styles.location}>{attendance.location}</Text>
        </View>

        <View style={styles.row}>
          <View style={styles.timeCard}>
            <Text style={styles.timeLabel}>Check In</Text>
            <Text style={styles.timeValue}>{attendance.checkIn || '--:--'}</Text>
          </View>
          <View style={styles.timeCard}>
            <Text style={styles.timeLabel}>Check Out</Text>
            <Text style={styles.timeValue}>{attendance.checkOut || '--:--'}</Text>
          </View>
        </View>

        <PrimaryButton title="Check In" onPress={checkIn} style={styles.button} />
        <PrimaryButton title="Check Out" onPress={checkOut} style={styles.checkoutButton} />

        <View style={styles.note}>
          <Text style={styles.noteTitle}>Shared attendance data</Text>
          <Text style={styles.noteText}>Check-in, check-out, and location values are loaded from the same saved PeopleFlow records.</Text>
        </View>
      </Screen>
      <BottomNav active="Attendance" navigation={navigation} />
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
    marginBottom: 20,
  },
  clockCard: {
    alignItems: 'center',
    borderRadius: 30,
    backgroundColor: colors.primary,
    padding: 28,
    marginBottom: 16,
  },
  clock: {
    color: colors.surface,
    fontSize: 42,
    fontWeight: '900',
  },
  status: {
    color: '#eaf2ff',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 8,
  },
  location: {
    color: '#cfe0ff',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -6,
    marginBottom: 16,
  },
  timeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    backgroundColor: colors.surface,
    padding: 18,
    marginHorizontal: 6,
  },
  timeLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  timeValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
  },
  button: {
    marginBottom: 12,
  },
  checkoutButton: {
    backgroundColor: colors.text,
    shadowColor: colors.text,
  },
  note: {
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    padding: 16,
    marginTop: 16,
  },
  noteTitle: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },
  noteText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
});
