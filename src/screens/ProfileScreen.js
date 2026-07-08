import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import AppTextInput from '../components/AppTextInput';
import BottomNav from '../components/BottomNav';
import PrimaryButton from '../components/PrimaryButton';
import Screen from '../components/Screen';
import { useAppData } from '../context/AppDataContext';
import { getUserProfileImage } from '../sharedUserData';
import colors from '../theme/colors';

export default function ProfileScreen({ navigation }) {
  const { employee, updatePhone } = useAppData();
  const [phone, setPhone] = useState(employee.phone);
  const [message, setMessage] = useState('');
  const savedProfileImage = getUserProfileImage(employee.id) || employee.profilePicture || '';
  const initials = employee.name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setPhone(employee.phone || '');
  }, [employee.phone]);

  const handleSave = () => {
    if (!phone.trim() || phone.trim().length < 8) {
      setMessage('Enter a valid phone number.');
      return;
    }
    updatePhone(phone.trim());
    setMessage('Phone number updated.');
  };

  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.profileHero}>
          {savedProfileImage ? (
            <Image source={{ uri: savedProfileImage }} style={styles.photo} />
          ) : (
            <View style={styles.photo}>
              <Text style={styles.photoText}>{initials}</Text>
            </View>
          )}
          <Text style={styles.name}>{employee.name}</Text>
          <Text style={styles.role}>{employee.role}</Text>
          <Text style={styles.employeeId}>{employee.id}</Text>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Employee Details</Text>
          <Detail label="Email" value={employee.email} />
          <Detail label="Department" value={employee.department} />
          <Detail label="Manager" value={employee.manager} />
          <Detail label="Location" value={employee.location} />
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <AppTextInput
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+1 555 010 0000"
          />
          <PrimaryButton title="Save Phone Number" onPress={handleSave} />
          {message ? <Text style={[styles.message, message.includes('valid') && styles.error]}>{message}</Text> : null}
        </View>
      </Screen>
      <BottomNav active="Profile" navigation={navigation} />
    </View>
  );
}

function Detail({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  profileHero: {
    alignItems: 'center',
    borderRadius: 30,
    backgroundColor: colors.primary,
    padding: 26,
    marginTop: 8,
    marginBottom: 18,
  },
  photo: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff55',
    borderRadius: 34,
    backgroundColor: '#ffffff22',
    marginBottom: 14,
  },
  photoText: {
    color: colors.surface,
    fontSize: 27,
    fontWeight: '900',
  },
  name: {
    color: colors.surface,
    fontSize: 26,
    fontWeight: '900',
  },
  role: {
    color: '#dbe9ff',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  employeeId: {
    overflow: 'hidden',
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '900',
    borderRadius: 999,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 14,
  },
  detailCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    backgroundColor: colors.surface,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  detailRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  detailValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  message: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
  },
  error: {
    color: colors.danger,
  },
});
