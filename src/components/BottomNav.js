import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import colors from '../theme/colors';

const tabs = [
  { route: 'Dashboard', label: 'Home', icon: 'H' },
  { route: 'Attendance', label: 'Attend', icon: 'A' },
  { route: 'ApplyLeave', label: 'Leave', icon: 'L' },
  { route: 'History', label: 'History', icon: 'R' },
  { route: 'Profile', label: 'Profile', icon: 'P' },
];

export default function BottomNav({ active, navigation }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.nav}>
        {tabs.map((tab) => {
          const isActive = active === tab.route;
          return (
            <TouchableOpacity
              key={tab.route}
              style={styles.item}
              activeOpacity={0.82}
              onPress={() => navigation.navigate(tab.route)}
            >
              <View style={[styles.icon, isActive && styles.iconActive]}>
                <Text style={[styles.iconText, isActive && styles.iconTextActive]}>{tab.icon}</Text>
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: 'transparent',
  },
  nav: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 26,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.backgroundAlt,
    marginBottom: 5,
  },
  iconActive: {
    backgroundColor: colors.primary,
  },
  iconText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  iconTextActive: {
    color: colors.surface,
  },
  label: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  labelActive: {
    color: colors.primary,
  },
});
