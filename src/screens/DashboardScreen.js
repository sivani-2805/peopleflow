import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BottomNav from '../components/BottomNav';
import InfoCard from '../components/InfoCard';
import Screen from '../components/Screen';
import { useAppData } from '../context/AppDataContext';
import { getCurrentUserProfile, getDashboardStats, getUserProfileImage } from '../sharedUserData';
import colors from '../theme/colors';

const actions = [
  { title: 'Check In', route: 'Attendance', detail: 'Mark today attendance' },
  { title: 'Apply Leave', route: 'ApplyLeave', detail: 'Submit a leave request' },
  { title: 'History', route: 'History', detail: 'Review attendance logs' },
  { title: 'Profile', route: 'Profile', detail: 'Update employee details' },
];

export default function DashboardScreen({ navigation }) {
  const { employee: contextEmployee, attendance } = useAppData();
  const employee = getCurrentUserProfile(contextEmployee?.id) || contextEmployee;
  const dashboardStats = getDashboardStats(employee?.id);
  const savedProfileImage = getUserProfileImage(employee?.id) || employee.profilePicture || '';
  const avatarInitials = employee.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (employee?.id) {
      console.log("Dashboard user", employee.id, employee, dashboardStats);
    }
  }, [employee?.id, dashboardStats]);

  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.hero}>
          <View>
            <Text style={styles.greeting}>Good afternoon</Text>
            <Text style={styles.name}>{employee.name}</Text>
            <Text style={styles.meta}>{employee.id} - {employee.department}</Text>
          </View>
          {savedProfileImage ? (
            <Image source={{ uri: savedProfileImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{avatarInitials}</Text>
            </View>
          )}
        </View>

        <View style={styles.statusCard}>
          <View>
            <Text style={styles.statusLabel}>Today's Attendance</Text>
            <Text style={styles.statusValue}>{attendance.status}</Text>
          </View>
          <TouchableOpacity
            style={styles.statusButton}
            activeOpacity={0.84}
            onPress={() => navigation.navigate('Attendance')}
          >
            <Text style={styles.statusButtonText}>Open</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cardGrid}>
          <InfoCard label="Employee ID" value={employee.id} detail={employee.role} style={styles.gridCard} />
          <InfoCard
            label="Leave Balance"
            value={`${dashboardStats.leaveBalance} days`}
            detail="Across all leave types"
            tone="success"
            style={styles.gridCard}
          />
          <InfoCard
            label="Pending Requests"
            value={`${dashboardStats.pendingRequests}`}
            detail="From saved leave requests"
            style={styles.gridCard}
          />
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.route}
              style={styles.actionCard}
              activeOpacity={0.84}
              onPress={() => navigation.navigate(action.route)}
            >
              <View style={styles.actionDot} />
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionDetail}>{action.detail}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Screen>
      <BottomNav active="Dashboard" navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 28,
    backgroundColor: colors.primary,
    padding: 22,
    marginBottom: 18,
  },
  greeting: {
    color: '#dbe9ff',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  name: {
    color: colors.surface,
    fontSize: 27,
    fontWeight: '900',
  },
  meta: {
    color: '#dbe9ff',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff26',
  },
  avatarText: {
    color: colors.surface,
    fontWeight: '900',
    fontSize: 18,
  },
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    backgroundColor: colors.surface,
    padding: 18,
    marginBottom: 16,
  },
  statusLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  statusValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 5,
  },
  statusButton: {
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  statusButtonText: {
    color: colors.primary,
    fontWeight: '900',
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 22,
  },
  gridCard: {
    marginHorizontal: 6,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  actionCard: {
    width: '48%',
    minHeight: 142,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    backgroundColor: colors.surface,
    padding: 16,
    marginHorizontal: '1%',
    marginBottom: 12,
  },
  actionDot: {
    width: 34,
    height: 34,
    borderRadius: 13,
    backgroundColor: colors.primaryLight,
    marginBottom: 14,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  actionDetail: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    marginTop: 5,
    marginBottom: 18,
  },
});
