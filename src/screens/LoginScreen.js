import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AppTextInput from '../components/AppTextInput';
import PrimaryButton from '../components/PrimaryButton';
import colors from '../theme/colors';

const quickStats = [
  { label: 'Attendance', value: 'Live' },
  { label: 'Leave', value: '24 days' },
  { label: 'Policy', value: 'Synced' },
];

export default function LoginScreen({ navigation }) {
  const [rememberDevice, setRememberDevice] = useState(true);
  const [companyCode, setCompanyCode] = useState('');
  const [employeeLogin, setEmployeeLogin] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!companyCode.trim()) nextErrors.companyCode = 'Company code is required.';
    if (!employeeLogin.trim()) nextErrors.employeeLogin = 'Employee ID or email is required.';
    if (!password) nextErrors.password = 'Password is required.';
    if (password && password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = () => {
    if (validate()) {
      navigation.replace('Dashboard');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.logoMark}>
                <Text style={styles.logoText}>AM</Text>
              </View>
              <View>
                <Text style={styles.appName}>Attendance Manager</Text>
                <Text style={styles.appMeta}>Employee self service</Text>
              </View>
            </View>
            <Text style={styles.title}>Sign in to manage your workday</Text>
            <Text style={styles.subtitle}>
              Access attendance, leave balances, approvals, and employee details from one secure
              mobile workspace.
            </Text>
          </View>

          <View style={styles.statsRow}>
            {quickStats.map((item) => (
              <View key={item.label} style={styles.statCard}>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <Text style={styles.panelTitle}>Employee Login</Text>
              <Text style={styles.panelSubtitle}>Use your company credentials</Text>
            </View>

            <AppTextInput
              label="Company code"
              placeholder="ACME001"
              value={companyCode}
              onChangeText={setCompanyCode}
              autoCapitalize="characters"
              helper="Your HR team provides this code."
              error={errors.companyCode}
            />

            <AppTextInput
              label="Employee ID or email"
              placeholder="EMP1024"
              value={employeeLogin}
              onChangeText={setEmployeeLogin}
              autoCapitalize="none"
              keyboardType="email-address"
              error={errors.employeeLogin}
            />

            <AppTextInput
              label="Password"
              placeholder="Enter password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              error={errors.password}
            />

            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberRow}
                activeOpacity={0.75}
                onPress={() => setRememberDevice((current) => !current)}
              >
                <View style={[styles.checkbox, rememberDevice && styles.checkboxActive]}>
                  {rememberDevice ? <View style={styles.checkmark} /> : null}
                </View>
                <Text style={styles.helperText}>Remember device</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.75}>
                <Text style={styles.linkText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            <PrimaryButton title="Sign In" onPress={handleLogin} />

            <View style={styles.secureNote}>
              <Text style={styles.secureNoteTitle}>Secure HRMS access</Text>
              <Text style={styles.secureNoteText}>
                Your attendance, leave, payroll, and profile data stay protected.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingBottom: 34,
  },
  header: {
    marginBottom: 22,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 26,
  },
  logoMark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginRight: 13,
  },
  logoText: {
    color: colors.surface,
    fontSize: 17,
    fontWeight: '800',
  },
  appName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  appMeta: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
  },
  title: {
    color: colors.text,
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 38,
    marginBottom: 10,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 24,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: -5,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    minHeight: 72,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    marginHorizontal: 5,
  },
  statValue: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 5,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: 22,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.09,
    shadowRadius: 20,
    elevation: 4,
  },
  panelHeader: {
    marginBottom: 20,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  panelSubtitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 5,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.surface,
    marginRight: 8,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.surface,
  },
  helperText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  linkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  secureNote: {
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    padding: 14,
    marginTop: 18,
  },
  secureNoteTitle: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  secureNoteText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
});
