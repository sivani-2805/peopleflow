import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CURRENT_USER_STORAGE_KEY,
  LEAVES_STORAGE_KEY,
  NOTIFICATIONS_STORAGE_KEY,
  PROFILE_PICTURES_STORAGE_KEY,
  PROFILES_STORAGE_KEY,
  STORAGE_KEY,
  attendanceStorageKey,
  defaultEmployees,
  getCurrentUserProfile,
  getDashboardStats,
  getEmployeeAttendanceRecords,
  getEmployeeLeaveRequests,
  getUserProfileImage,
  mergeById,
  readEmployeeAttendance,
  readLocalStorageJson,
  saveUserProfileImage,
  setSharedUserDataState,
  writeEmployeeAttendance,
  writeLocalStorageJson,
} from '../sharedUserData';

const fallbackEmployees = defaultEmployees;

const fallbackState = {
  employees: fallbackEmployees,
  attendance: [],
  leaves: [],
  notifications: [],
};

const AppDataContext = createContext(null);

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function calculateHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return '';
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const minutes = Math.max(0, outH * 60 + outM - (inH * 60 + inM));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(`${value}T12:00:00`).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function formatTime(value) {
  if (!value) return '-';
  const [hours, minutes] = value.split(':').map(Number);
  return new Date(2026, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function readSharedState() {
  const savedState = readLocalStorageJson(STORAGE_KEY, fallbackState);
  const leaves = readLocalStorageJson(LEAVES_STORAGE_KEY, savedState.leaves || []);
  const notifications = readLocalStorageJson(NOTIFICATIONS_STORAGE_KEY, savedState.notifications || []);
  const profiles = readLocalStorageJson(PROFILES_STORAGE_KEY, savedState.employees || fallbackEmployees);
  const employees = (savedState.employees?.length ? savedState.employees : fallbackEmployees).map((employee) => {
    const profile = profiles.find((item) => item.employeeId === employee.id || item.id === employee.id || item.email === employee.email);
    const name = profile?.fullName || profile?.name || employee.name;
    const savedPicture = getUserProfileImage(employee.id);
    return {
      ...employee,
      ...profile,
      id: employee.id,
      employeeId: employee.id,
      name,
      fullName: name,
      profilePicture: savedPicture || profile?.profilePicture || employee.profilePicture || '',
    };
  });
  const attendance = mergeById(
    savedState.attendance || [],
    ...employees.map((employee) => readEmployeeAttendance(employee.id, []))
  );
  return {
    ...fallbackState,
    ...savedState,
    employees,
    attendance,
    leaves,
    notifications,
  };
}

function saveSharedState(state) {
  writeLocalStorageJson(STORAGE_KEY, state);
  writeLocalStorageJson(LEAVES_STORAGE_KEY, state.leaves || []);
  writeLocalStorageJson(NOTIFICATIONS_STORAGE_KEY, state.notifications || []);
  writeLocalStorageJson(PROFILES_STORAGE_KEY, state.employees || []);
  (state.employees || []).forEach((employee) => {
    if (employee?.id && employee.profilePicture) saveUserProfileImage(employee.id, employee.profilePicture);
  });
  (state.employees || []).forEach((employee) => {
    const records = (state.attendance || []).filter((record) => record.employeeId === employee.id || record.employeeEmail === employee.email);
    writeEmployeeAttendance(employee.id, records);
    AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify(records)).catch(() => {});
  });
  setSharedUserDataState(state);
}

function getCurrentEmployee(state, currentUser) {
  return state.employees.find((employee) => employee.email === currentUser?.email) || state.employees[0] || fallbackEmployees[0];
}

export function AppDataProvider({ children }) {
  const [state, setState] = useState(fallbackState);
  const [currentUser, setCurrentUser] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      const localPictures = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, null);
      const asyncPictures = localPictures ? null : await AsyncStorage.getItem(PROFILE_PICTURES_STORAGE_KEY);
      if (asyncPictures) {
        writeLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, JSON.parse(asyncPictures));
      }
      const sharedState = readSharedState();
      const sessionValue = await AsyncStorage.getItem(CURRENT_USER_STORAGE_KEY);
      setCurrentUser(sessionValue ? JSON.parse(sessionValue) : null);
      setLoaded(true);
      setSharedUserDataState(sharedState);
      setState(sharedState);
    }
    load();
  }, []);

  setSharedUserDataState(state);

  const savedEmployee = getCurrentEmployee(state, currentUser);
  const employee = getCurrentUserProfile(savedEmployee?.id) || savedEmployee;
  const employeeAttendance = getEmployeeAttendanceRecords(employee?.id);
  const employeeLeaves = getEmployeeLeaveRequests(employee?.id);
  const todayRecord = employeeAttendance.find((record) => record.date === todayKey());
  const leaveBalance = Object.entries(employee.leaveBalance || {}).map(([type, days]) => ({ type, days }));
  const dashboardStats = getDashboardStats(employee?.id);

  useEffect(() => {
    if (employee?.id) {
      console.log("Dashboard user", employee.id, employee, dashboardStats);
    }
  }, [employee?.id, dashboardStats]);

  useEffect(() => {
    if (employee?.id) {
      console.log("Loaded attendance for", employee.id, todayRecord);
    }
  }, [employee?.id, todayRecord]);

  const attendance = {
    status: dashboardStats.todayStatus,
    checkIn: formatTime(todayRecord?.checkIn),
    checkOut: formatTime(todayRecord?.checkOut),
    date: formatDate(todayKey()),
    location: todayRecord?.checkInLocation ? `${todayRecord.checkInLocation.latitude}, ${todayRecord.checkInLocation.longitude}` : 'Location not captured',
  };

  const historyRecords = employeeAttendance.map((record) => ({
    date: formatDate(record.date),
    day: new Date(`${record.date}T12:00:00`).toLocaleDateString([], { weekday: 'long' }),
    status: record.checkOut ? 'Present' : record.checkIn ? 'Checked in' : 'Pending',
    checkIn: formatTime(record.checkIn),
    checkOut: formatTime(record.checkOut),
  }));

  const refresh = () => {
    const sharedState = readSharedState();
    setSharedUserDataState(sharedState);
    setState(sharedState);
  };

  const checkIn = () => {
    if (todayRecord?.checkIn) {
      console.log('You are already checked in today.');
      return;
    }
    const record = {
      id: `${employee.id}-${todayKey()}`,
      employeeId: employee.id,
      employeeEmail: employee.email,
      date: todayKey(),
      checkIn: nowTime(),
      checkOut: '',
      totalHours: '',
      status: 'Checked in',
    };
    setState((current) => {
      const next = { ...current, attendance: [record, ...(current.attendance || []).filter((item) => item.id !== record.id)] };
      saveSharedState(next);
      return next;
    });
    writeEmployeeAttendance(employee.id, [record, ...employeeAttendance.filter((item) => item.id !== record.id)]);
    AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify([record, ...employeeAttendance.filter((item) => item.id !== record.id)])).catch(() => {});
    console.log("Saved attendance", record);
  };

  const checkOut = () => {
    if (!todayRecord?.checkIn || todayRecord?.checkOut) return;
    const checkOutTime = nowTime();
    const savedRecord = { ...todayRecord, checkOut: checkOutTime, totalHours: calculateHours(todayRecord.checkIn, checkOutTime), status: 'Completed' };
    setState((current) => {
      const next = {
        ...current,
        attendance: (current.attendance || []).map((record) => (record.id === todayRecord.id ? savedRecord : record)),
      };
      saveSharedState(next);
      return next;
    });
    writeEmployeeAttendance(employee.id, employeeAttendance.map((item) => (item.id === todayRecord.id ? savedRecord : item)));
    AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify(employeeAttendance.map((item) => (item.id === todayRecord.id ? savedRecord : item)))).catch(() => {});
    console.log("Saved attendance", savedRecord);
  };

  const updatePhone = (phone) => {
    const savedEmployee = { ...employee, phone };
    setState((current) => ({
      ...current,
      employees: current.employees.map((item) => (item.id === employee.id ? savedEmployee : item)),
    }));
    saveSharedState({
      ...state,
      employees: state.employees.map((item) => (item.id === employee.id ? savedEmployee : item)),
    });
  };

  const submitLeaveRequest = (request) => {
    const leave = {
      id: `${employee.id}-${Date.now()}`,
      employeeId: employee.id,
      employeeEmail: employee.email,
      employeeName: employee.name,
      status: 'Pending',
      appliedAt: new Date().toISOString(),
      ...request,
    };
    setState((current) => {
      const next = { ...current, leaves: [leave, ...(current.leaves || [])] };
      saveSharedState(next);
      return next;
    });
  };

  const value = useMemo(
    () => ({
      employee,
      attendance,
      dashboardStats,
      leaveBalance,
      leaveRequests: employeeLeaves,
      historyRecords,
      checkIn,
      checkOut,
      updatePhone,
      submitLeaveRequest,
    }),
    [attendance, dashboardStats, employee, employeeLeaves, historyRecords, leaveBalance]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  return useContext(AppDataContext);
}
