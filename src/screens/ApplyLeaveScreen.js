import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AppTextInput from '../components/AppTextInput';
import BottomNav from '../components/BottomNav';
import PrimaryButton from '../components/PrimaryButton';
import Screen from '../components/Screen';
import { useAppData } from '../context/AppDataContext';
import colors from '../theme/colors';

const leaveTypes = ['Casual', 'Sick', 'Earned'];

export default function ApplyLeaveScreen({ navigation }) {
  const { submitLeaveRequest, leaveRequests } = useAppData();
  const [leaveType, setLeaveType] = useState('Casual');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (!fromDate.trim()) nextErrors.fromDate = 'From date is required.';
    if (!toDate.trim()) nextErrors.toDate = 'To date is required.';
    if (!reason.trim()) nextErrors.reason = 'Reason is required.';
    if (reason.trim() && reason.trim().length < 10) nextErrors.reason = 'Reason must be at least 10 characters.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    submitLeaveRequest({ leaveType, fromDate, toDate, reason });
    setFromDate('');
    setToDate('');
    setReason('');
    setSubmitted(true);
  };

  return (
    <View style={styles.root}>
      <Screen>
        <Text style={styles.title}>Apply Leave</Text>
        <Text style={styles.subtitle}>Submit leave requests for manager approval.</Text>

        <View style={styles.panel}>
          <Text style={styles.label}>Leave type</Text>
          <View style={styles.typeRow}>
            {leaveTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.typeButton, leaveType === type && styles.typeButtonActive]}
                activeOpacity={0.82}
                onPress={() => setLeaveType(type)}
              >
                <Text style={[styles.typeText, leaveType === type && styles.typeTextActive]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <AppTextInput label="From date" placeholder="Jul 08, 2026" value={fromDate} onChangeText={setFromDate} error={errors.fromDate} />
          <AppTextInput label="To date" placeholder="Jul 10, 2026" value={toDate} onChangeText={setToDate} error={errors.toDate} />
          <AppTextInput
            label="Reason"
            placeholder="Write a short reason"
            value={reason}
            onChangeText={setReason}
            error={errors.reason}
            multiline
            inputStyle={styles.reasonInput}
          />
          <PrimaryButton title="Submit Request" onPress={handleSubmit} />
          {submitted ? <Text style={styles.successText}>Leave request submitted successfully.</Text> : null}
        </View>

        <Text style={styles.sectionTitle}>Recent Requests</Text>
        {leaveRequests.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No leave requests submitted yet.</Text>
          </View>
        ) : (
          leaveRequests.map((request) => (
            <View key={request.id} style={styles.requestCard}>
              <Text style={styles.requestTitle}>{request.leaveType} Leave</Text>
              <Text style={styles.requestMeta}>{request.fromDate} to {request.toDate}</Text>
              <Text style={styles.requestStatus}>{request.status}</Text>
            </View>
          ))
        )}
      </Screen>
      <BottomNav active="ApplyLeave" navigation={navigation} />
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
  panel: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 26,
    backgroundColor: colors.surface,
    padding: 18,
    marginBottom: 22,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 10,
  },
  typeRow: {
    flexDirection: 'row',
    marginHorizontal: -4,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.backgroundAlt,
    marginHorizontal: 4,
  },
  typeButtonActive: {
    backgroundColor: colors.primary,
  },
  typeText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '900',
  },
  typeTextActive: {
    color: colors.surface,
  },
  reasonInput: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 12,
    textAlign: 'center',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  emptyCard: {
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  emptyText: {
    color: colors.muted,
    fontWeight: '700',
  },
  requestCard: {
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 10,
  },
  requestTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  requestMeta: {
    color: colors.muted,
    fontWeight: '700',
    marginTop: 5,
  },
  requestStatus: {
    color: colors.success,
    fontWeight: '900',
    marginTop: 8,
  },
});
