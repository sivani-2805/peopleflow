import AsyncStorage from '@react-native-async-storage/async-storage';

export const CURRENT_USER_STORAGE_KEY = 'peopleflow_current_user_v1';
export const STORAGE_KEY = 'peopleflow_expo_state_v1';
export const LEAVES_STORAGE_KEY = 'peopleflow_leave_requests_v1';
export const NOTIFICATIONS_STORAGE_KEY = 'peopleflow_notifications_v1';
export const PROFILES_STORAGE_KEY = 'peopleflow_employee_profiles_v1';
export const PROFILE_PICTURES_STORAGE_KEY = 'peopleflow_profile_pictures_by_employee_v1';
export const ATTENDANCE_STORAGE_PREFIX = 'peopleflow_attendance_by_employee_v1';

const baseLeaveBalance = { Casual: 8, Sick: 6, Earned: 10 };

export const defaultEmployees = [
  {
    id: 'EMP-1024',
    name: 'Ananya Rao',
    email: 'ananya.rao@company.com',
    password: 'Password123',
    phone: '+1 555 014 7742',
    department: 'People Operations',
    role: 'Employee',
    companyCode: 'PFLOW',
    profilePicture: '',
    leaveBalance: { Casual: 8, Sick: 6, Earned: 10 },
  },
  {
    id: 'EMP-1025',
    name: 'Rahul Mehta',
    email: 'rahul.mehta@company.com',
    password: 'Password123',
    phone: '+1 555 014 8821',
    department: 'Human Resources',
    role: 'Employee',
    companyCode: 'PFLOW',
    profilePicture: '',
    leaveBalance: { Casual: 6, Sick: 5, Earned: 9 },
  },
];

let sharedState = {
  employees: [],
  attendance: [],
  leaves: [],
  notifications: [],
};

export function setSharedUserDataState(state) {
  sharedState = {
    ...sharedState,
    ...(state || {}),
    employees: state?.employees || [],
    attendance: state?.attendance || [],
    leaves: state?.leaves || [],
    notifications: state?.notifications || [],
  };
}

export function readLocalStorageJson(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocalStorageJson(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private or restricted browsers.
  }
}

export function getUserProfileImage(employeeId) {
  if (!employeeId) return '';
  const picturesByEmployeeId = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, {});
  return picturesByEmployeeId[employeeId] || '';
}

export function saveUserProfileImage(employeeId, imageBase64) {
  if (!employeeId || !imageBase64) return '';
  const picturesByEmployeeId = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, {});
  const nextPictures = { ...picturesByEmployeeId, [employeeId]: imageBase64 };
  writeLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, nextPictures);
  AsyncStorage.setItem(PROFILE_PICTURES_STORAGE_KEY, JSON.stringify(nextPictures)).catch(() => {});
  return imageBase64;
}

export function deleteUserProfileImage(employeeId) {
  if (!employeeId) return;
  const picturesByEmployeeId = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, {});
  const nextPictures = { ...picturesByEmployeeId };
  delete nextPictures[employeeId];
  writeLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, nextPictures);
  AsyncStorage.setItem(PROFILE_PICTURES_STORAGE_KEY, JSON.stringify(nextPictures)).catch(() => {});
}

export function attendanceStorageKey(employeeId) {
  return `${ATTENDANCE_STORAGE_PREFIX}:${employeeId}`;
}

export function readEmployeeAttendance(employeeId, fallback = []) {
  if (!employeeId) return fallback;
  return readLocalStorageJson(attendanceStorageKey(employeeId), fallback);
}

export function writeEmployeeAttendance(employeeId, records = []) {
  if (!employeeId) return records;
  writeLocalStorageJson(attendanceStorageKey(employeeId), records);
  return records;
}

export function normalizeLeave(leave) {
  const leaveType = leave?.leaveType || leave?.type || '';
  return {
    ...(leave || {}),
    employeeId: leave?.employeeId || leave?.employeeEmail || '',
    employeeName: leave?.employeeName || 'Employee',
    leaveType,
    type: leaveType,
    status: leave?.status === 'Submitted' ? 'Pending' : leave?.status || 'Pending',
    appliedAt: leave?.appliedAt || leave?.createdAt || new Date().toISOString(),
  };
}

export function mergeById(...lists) {
  const byId = new Map();
  lists.flat().filter(Boolean).forEach((item) => {
    if (item?.id) byId.set(item.id, item);
  });
  return Array.from(byId.values());
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function formatTime(value) {
  if (!value) return '-';
  const [hours, minutes] = value.split(':').map(Number);
  return new Date(2026, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function minutesBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  return Math.max(0, outH * 60 + outM - (inH * 60 + inM));
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function monthlyWorkingHours(records) {
  const currentMonth = monthKey(new Date());
  const minutes = records
    .filter((record) => record.date?.startsWith(currentMonth))
    .reduce((sum, record) => sum + minutesBetween(record.checkIn, record.checkOut), 0);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function findEmployee(employeeId) {
  return (
    sharedState.employees.find((employee) => employee.id === employeeId || employee.employeeId === employeeId) ||
    sharedState.employees[0] ||
    null
  );
}

export function getCurrentUserProfile(employeeId) {
  const employee = findEmployee(employeeId);
  if (!employee) return null;

  const profiles = readLocalStorageJson(PROFILES_STORAGE_KEY, sharedState.employees || []);
  const savedPicture = getUserProfileImage(employee.id);
  const savedProfile = profiles.find((item) => item.employeeId === employee.id || item.id === employee.id || item.email === employee.email);
  const savedName = savedProfile?.fullName || savedProfile?.name || employee.fullName || employee.name;

  return {
    ...employee,
    ...(savedProfile || {}),
    id: employee.id,
    employeeId: employee.id,
    name: savedName,
    fullName: savedName,
    leaveBalance: { ...baseLeaveBalance, ...(employee.leaveBalance || {}), ...(savedProfile?.leaveBalance || {}) },
    profilePicture: savedPicture || savedProfile?.profilePicture || employee.profilePicture || '',
  };
}

export function getEmployeeAttendanceRecords(employeeId) {
  const profile = getCurrentUserProfile(employeeId);
  if (!profile) return [];
  const stateRecords = (sharedState.attendance || []).filter((record) => record.employeeId === profile.id || record.employeeEmail === profile.email);
  return mergeById(readEmployeeAttendance(profile.id, []), stateRecords).filter((record) => record.employeeId === profile.id || record.employeeEmail === profile.email);
}

export function getEmployeeLeaveRequests(employeeId) {
  const profile = getCurrentUserProfile(employeeId);
  if (!profile) return [];
  const localLeaves = readLocalStorageJson(LEAVES_STORAGE_KEY, sharedState.leaves || []);
  return mergeById(localLeaves, sharedState.leaves || [])
    .map(normalizeLeave)
    .filter((leave) => leave.employeeId === profile.id || leave.employeeEmail === profile.email);
}

export function getDashboardStats(employeeId) {
  const profile = getCurrentUserProfile(employeeId);
  if (!profile) {
    return {
      presentToday: 'No',
      todayStatus: 'Not checked in',
      checkInTime: '-',
      pendingRequests: 0,
      leaveBalance: 0,
      monthlyHours: '0h 0m',
      profilePicture: '',
      name: '',
      department: '',
    };
  }

  const attendance = getEmployeeAttendanceRecords(profile.id);
  const leaves = getEmployeeLeaveRequests(profile.id);
  const todayRecord = attendance.find((item) => item.date === todayKey());
  const totalLeave = Object.values(profile.leaveBalance || {}).reduce((sum, value) => sum + Number(value || 0), 0);

  return {
    presentToday: todayRecord?.checkIn ? 'Yes' : 'No',
    todayStatus: todayRecord?.checkOut ? 'Checked out' : todayRecord?.checkIn ? 'Checked in' : 'Not checked in',
    checkInTime: formatTime(todayRecord?.checkIn),
    pendingRequests: leaves.filter((leave) => leave.status === 'Pending').length,
    leaveBalance: totalLeave,
    monthlyHours: monthlyWorkingHours(attendance),
    profilePicture: profile.profilePicture || '',
    name: profile.name,
    department: profile.department,
  };
}
