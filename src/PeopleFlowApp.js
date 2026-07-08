import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Command,
  Download,
  Gauge,
  HeartHandshake,
  History as HistoryIcon,
  Home,
  LayoutDashboard,
  Leaf,
  LineChart,
  ListChecks,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Timer,
  User,
  Users,
  Zap,
} from 'lucide-react-native';
import {
  CURRENT_USER_STORAGE_KEY,
  LEAVES_STORAGE_KEY,
  NOTIFICATIONS_STORAGE_KEY,
  PROFILES_STORAGE_KEY,
  PROFILE_PICTURES_STORAGE_KEY,
  STORAGE_KEY,
  attendanceStorageKey,
  defaultEmployees,
  deleteUserProfileImage,
  getCurrentUserProfile,
  getDashboardStats,
  getEmployeeAttendanceRecords,
  getEmployeeLeaveRequests,
  getUserProfileImage,
  readEmployeeAttendance,
  readLocalStorageJson,
  saveUserProfileImage,
  setSharedUserDataState,
  writeEmployeeAttendance,
  writeLocalStorageJson,
} from './sharedUserData';
import { getTheme } from './theme/theme';

const ADMIN_EMAIL = 'lakshmibollina8@gmail.com';
const ADMIN_PASSWORD = 'Admin@123';
const HR_EMAIL = 'hr@peopleflow.com';
const HR_PASSWORD = 'Hr@12345';
const leaveTypes = ['Casual', 'Sick', 'Earned'];
const baseLeaveBalance = { Casual: 8, Sick: 6, Earned: 10 };
const defaultSettings = {
  theme: 'dark',
  notifications: true,
  emailNotifications: true,
  pushNotifications: true,
  sound: false,
  language: 'English',
  timezone: 'America/Chicago',
  dateFormat: 'MMM DD, YYYY',
};
const holidays = [
  { name: 'Independence Day', date: '2026-07-04' },
  { name: 'Wellness Day', date: '2026-08-14' },
  { name: 'Labor Day', date: '2026-09-07' },
];

const employeeNavItems = [
  ['dashboard', 'Dashboard', 'Home'],
  ['attendance', 'Attendance', 'Time'],
  ['leave', 'Apply Leave', 'Leave'],
  ['history', 'History', 'List'],
  ['calendar', 'Calendar', 'Date'],
  ['notifications', 'Notifications', 'Bell'],
  ['profile', 'Profile', 'User'],
  ['settings', 'Settings', 'Gear'],
];

const hrNavItems = [
  ['dashboard', 'Dashboard', 'Home'],
  ['requests', 'Leave Requests', 'Leave'],
  ['attendanceAll', 'Attendance', 'Time'],
  ['employees', 'Employees', 'User'],
  ['notifications', 'Notifications', 'Bell'],
  ['settings', 'Settings', 'Gear'],
];

const adminNavItems = [
  ['dashboard', 'Dashboard', 'Home'],
  ['users', 'All Users', 'User'],
  ['employees', 'Employees', 'List'],
  ['hrUsers', 'HR Users', 'User'],
  ['reports', 'Reports', 'Time'],
  ['notifications', 'Notifications', 'Bell'],
  ['settings', 'Settings', 'Gear'],
];

const ThemeContext = createContext(null);

const starterEmployees = defaultEmployees;

const starterHrUsers = [
  {
    id: 'HR-1001',
    name: 'Maya Singh',
    email: HR_EMAIL,
    password: HR_PASSWORD,
    phone: '+1 555 014 9911',
    department: 'Human Resources',
  },
];

const initialState = {
  employees: starterEmployees,
  hrUsers: starterHrUsers,
  attendance: [
    recordFor('ananya.rao@company.com', '2026-07-03', '09:08', '18:04', {
      latitude: '41.878100',
      longitude: '-87.629800',
    }),
  ],
  leaves: [],
  notifications: [],
  settings: defaultSettings,
};

function recordFor(employeeEmail, date, checkIn, checkOut = '', location = null) {
  return {
    id: `${employeeEmail}-${date}`,
    employeeEmail,
    date,
    checkIn,
    checkOut,
    checkInLocation: location,
    checkOutLocation: location,
    totalHours: checkIn && checkOut ? calculateHours(checkIn, checkOut) : '',
    status: checkOut ? 'Completed' : 'Checked in',
  };
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function calculateHours(checkIn, checkOut) {
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const minutes = outH * 60 + outM - (inH * 60 + inM);
  if (minutes <= 0) return '0h 0m';
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(`${value}T12:00:00`).toLocaleDateString([], {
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

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function leaveLabel(type) {
  if (type === 'Casual') return 'Casual Leave';
  if (type === 'Sick') return 'Sick Leave';
  return 'Earned Leave';
}

function locationText(location) {
  if (!location) return 'No location captured yet';
  return `${location.latitude}, ${location.longitude}`;
}

function locationDetailRows(location) {
  if (!location) return [];
  return [
    ['Latitude', location.latitude],
    ['Longitude', location.longitude],
  ];
}

function openMap(location) {
  if (!location) return;
  const url = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
  if (typeof window !== 'undefined' && window.open) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  Linking.openURL(url);
}

function workingHoursText(record) {
  if (!record?.checkIn) return '-';
  if (!record.checkOut) return 'In progress';
  return record.totalHours || calculateHours(record.checkIn, record.checkOut);
}

function minutesBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  return Math.max(0, outH * 60 + outM - (inH * 60 + inM));
}

function monthlyWorkingHours(records) {
  const currentMonth = monthKey(new Date());
  const minutes = records
    .filter((record) => record.date?.startsWith(currentMonth))
    .reduce((sum, record) => sum + minutesBetween(record.checkIn, record.checkOut), 0);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function currentAttendanceStreak(records) {
  const checkedDates = new Set(records.filter((record) => record.checkIn).map((record) => record.date));
  let streak = 0;
  const cursor = new Date(`${todayKey()}T12:00:00`);
  while (checkedDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function recentActivity(records, leaves) {
  return [
    ...records.map((record) => ({
      id: `att-${record.id}`,
      title: record.checkOut ? 'Checked out' : 'Checked in',
      detail: `${formatDate(record.date)} | ${formatTime(record.checkIn)}${record.checkOut ? ` - ${formatTime(record.checkOut)}` : ''}`,
    })),
    ...leaves.map((leave) => ({
      id: `leave-${leave.id}`,
      title: `${getLeaveType(leave)} leave`,
      detail: `${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)} | ${leave.status}`,
    })),
  ].slice(0, 5);
}

function buildSearchResults(query, state, menuItems) {
  const value = query.toLowerCase();
  const hasProfileRoute = menuItems.some(([screen]) => screen === 'profile');
  const pushIf = (items, item) => {
    if (`${item.title} ${item.detail}`.toLowerCase().includes(value)) items.push(item);
  };
  const results = [];
  (state.employees || []).forEach((employee) => {
    pushIf(results, { id: `emp-${employee.email}`, title: employee.name, detail: `${employee.id} | ${employee.department}`, screen: hasProfileRoute ? 'profile' : 'employees' });
  });
  (state.hrUsers || []).forEach((hrUser) => {
    pushIf(results, { id: `hr-${hrUser.email}`, title: hrUser.name, detail: `${hrUser.id} | ${hrUser.department}`, screen: 'hrUsers' });
  });
  (state.attendance || []).forEach((record) => {
    pushIf(results, { id: `att-${record.id}`, title: `Attendance ${formatDate(record.date)}`, detail: `${formatTime(record.checkIn)} - ${formatTime(record.checkOut)} | ${workingHoursText(record)}`, screen: 'history' });
  });
  (state.leaves || []).forEach((leave) => {
    pushIf(results, { id: `leave-${leave.id}`, title: `${getLeaveType(leave)} Leave`, detail: `${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)} | ${leave.status}`, screen: 'leave' });
  });
  holidays.forEach((holiday) => {
    pushIf(results, { id: `holiday-${holiday.date}`, title: holiday.name, detail: formatDate(holiday.date), screen: 'calendar' });
  });
  (state.notifications || []).forEach((note) => {
    pushIf(results, { id: `note-${note.id}`, title: note.title, detail: note.detail, screen: 'notifications' });
  });
  menuItems.forEach(([screen, label]) => {
    pushIf(results, { id: `menu-${screen}`, title: label, detail: 'Menu', screen });
  });
  return results;
}

function countDays(fromDate, toDate) {
  if (!fromDate || !toDate) return 0;
  const start = new Date(`${fromDate}T12:00:00`);
  const end = new Date(`${toDate}T12:00:00`);
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

function getLeaveType(leave) {
  return leave.leaveType || leave.type || '';
}

function normalizeLeave(leave) {
  const leaveType = getLeaveType(leave);
  return {
    ...leave,
    employeeId: leave.employeeId || leave.employeeEmail || '',
    employeeName: leave.employeeName || 'Employee',
    leaveType,
    type: leaveType,
    status: leave.status === 'Submitted' ? 'Pending' : leave.status || 'Pending',
    appliedAt: leave.appliedAt || leave.createdAt || new Date().toISOString(),
  };
}

function datesOverlap(fromA, toA, fromB, toB) {
  if (!fromA || !toA || !fromB || !toB) return false;
  return fromA <= toB && fromB <= toA;
}

function mergeById(...lists) {
  const byId = new Map();
  lists.flat().filter(Boolean).forEach((item) => {
    if (item?.id) byId.set(item.id, item);
  });
  return Array.from(byId.values());
}

function mergeEmployees(baseEmployees, savedProfiles, savedPictures = {}) {
  return baseEmployees.map((employee) => {
    const saved = savedProfiles.find((item) => item.employeeId === employee.id || item.id === employee.id || item.email === employee.email);
    const savedPicture = savedPictures[employee.id] || getUserProfileImage(employee.id);
    if (!saved) return { ...employee, profilePicture: savedPicture || employee.profilePicture || '' };
    const savedName = saved.fullName || saved.name;
    return {
      ...employee,
      ...saved,
      id: employee.id,
      employeeId: employee.id,
      name: savedName || employee.name,
      fullName: savedName || employee.name,
      profilePicture: savedPicture || saved.profilePicture || employee.profilePicture || '',
      leaveBalance: { ...baseLeaveBalance, ...(employee.leaveBalance || {}), ...(saved.leaveBalance || {}) },
    };
  });
}

function profilePictureMapFromEmployees(employees = []) {
  const savedPictures = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, {});
  return employees.reduce((map, employee) => {
    if (employee?.id) {
      const picture = employee.profilePicture || savedPictures[employee.id];
      if (picture) map[employee.id] = picture;
    }
    return map;
  }, { ...savedPictures });
}

function upsertEmployeeProfile(profiles, profile) {
  const employeeId = profile.employeeId || profile.id;
  const next = profiles.filter((item) => item.employeeId !== employeeId && item.id !== employeeId && item.email !== profile.email);
  return [{ ...profile, employeeId, id: employeeId }, ...next];
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(key, amount) {
  const [year, month] = key.split('-').map(Number);
  const date = new Date(year, month - 1 + amount, 1);
  return monthKey(date);
}

function daysForMonth(key) {
  const [year, month] = key.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const total = new Date(year, month, 0).getDate();
  const leading = first.getDay();
  return [
    ...Array.from({ length: leading }, (_, index) => ({ id: `empty-${index}`, empty: true })),
    ...Array.from({ length: total }, (_, index) => {
      const day = index + 1;
      const value = `${key}-${String(day).padStart(2, '0')}`;
      return { id: value, day, value };
    }),
  ];
}

function nextEmployeeId(employees) {
  const max = employees.reduce((highest, employee) => {
    const value = Number(String(employee.id).replace('EMP-', ''));
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 1025);
  return `EMP-${max + 1}`;
}

function normalizeState(saved) {
  const employees = (saved?.employees?.length ? saved.employees : starterEmployees).map((employee) => ({
    ...employee,
    leaveBalance: { ...baseLeaveBalance, ...(employee.leaveBalance || {}) },
  }));
  const hrUsers = saved?.hrUsers?.length ? saved.hrUsers : starterHrUsers;
  const settings = { ...defaultSettings, ...(saved?.settings || {}) };
  if (!['English', 'Spanish', 'French'].includes(settings.language)) settings.language = 'English';
  if (!['America/Chicago', 'America/New_York', 'America/Los_Angeles', 'UTC', 'Asia/Kolkata'].includes(settings.timezone)) settings.timezone = 'America/Chicago';
  if (!['MMM DD, YYYY', 'DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'].includes(settings.dateFormat)) settings.dateFormat = 'MMM DD, YYYY';
  return {
    employees,
    hrUsers,
    attendance: saved?.attendance || initialState.attendance,
    leaves: (saved?.leaves || []).map(normalizeLeave),
    notifications: saved?.notifications || holidayNotifications(),
    settings,
  };
}

function readPersistentState(savedOverride = undefined) {
  const saved = savedOverride === undefined ? readLocalStorageJson(STORAGE_KEY, null) : savedOverride;
  const normalized = normalizeState(saved);
  const localLeaves = readLocalStorageJson(LEAVES_STORAGE_KEY, normalized.leaves || []).map(normalizeLeave);
  const localNotifications = readLocalStorageJson(NOTIFICATIONS_STORAGE_KEY, normalized.notifications || []);
  const localProfiles = readLocalStorageJson(PROFILES_STORAGE_KEY, []);
  const localPictures = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, {});
  const employees = mergeEmployees(normalized.employees, localProfiles, localPictures);
  const attendance = mergeById(
    normalized.attendance || [],
    ...employees.map((employee) => readEmployeeAttendance(employee.id, []))
  );
  return {
    ...normalized,
    employees,
    attendance,
    leaves: mergeById(normalized.leaves, localLeaves).map(normalizeLeave),
    notifications: mergeById(normalized.notifications, localNotifications),
  };
}

function writePersistentState(state) {
  const persistentState = {
    ...state,
    leaves: (state.leaves || []).map(normalizeLeave),
    notifications: state.notifications || [],
  };
  writeLocalStorageJson(STORAGE_KEY, persistentState);
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistentState)).catch(() => {});
  writeLocalStorageJson(LEAVES_STORAGE_KEY, persistentState.leaves);
  writeLocalStorageJson(NOTIFICATIONS_STORAGE_KEY, persistentState.notifications);
  writeLocalStorageJson(PROFILES_STORAGE_KEY, persistentState.employees);
  writeLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, profilePictureMapFromEmployees(persistentState.employees));
  (persistentState.employees || []).forEach((employee) => {
    const records = (persistentState.attendance || []).filter((record) => record.employeeId === employee.id || record.employeeEmail === employee.email);
    writeEmployeeAttendance(employee.id, records);
    AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify(records)).catch(() => {});
  });
  setSharedUserDataState(persistentState);
  return persistentState;
}

function makeNotification(title, detail, type = 'info', employeeId = 'all') {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    employeeId,
    title,
    detail,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  };
}

function holidayNotifications() {
  return holidays.slice(0, 2).map((holiday) => ({
    id: `holiday-${holiday.date}`,
    title: 'Upcoming holiday',
    detail: `${holiday.name} on ${formatDate(holiday.date)}`,
    type: 'holiday',
    read: false,
    createdAt: new Date().toISOString(),
  }));
}

function useTheme() {
  return useContext(ThemeContext);
}

function useEntranceAnimation(delay = 0) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 520,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 520,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);
  return { opacity, transform: [{ translateY }] };
}

function usePulseAnimation(active = true) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) {
      pulse.setValue(1);
      return undefined;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.16, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [active, pulse]);
  return pulse;
}

function AnimatedPressable({ children, style, onPress, disabled, delay = 0, activeOpacity = 0.9 }) {
  const scale = useRef(new Animated.Value(1)).current;
  const entrance = useEntranceAnimation(delay);
  const flattenedStyle = StyleSheet.flatten(style) || {};
  const wrapperStyle = {
    width: flattenedStyle.width,
    minWidth: flattenedStyle.minWidth,
    maxWidth: flattenedStyle.maxWidth,
    flexBasis: flattenedStyle.flexBasis,
    flexGrow: flattenedStyle.flexGrow,
    flexShrink: flattenedStyle.flexShrink,
    alignSelf: flattenedStyle.alignSelf,
  };
  const animateTo = (value) => {
    Animated.spring(scale, {
      toValue: value,
      speed: 22,
      bounciness: 7,
      useNativeDriver: true,
    }).start();
  };
  return (
    <Animated.View style={[wrapperStyle, entrance, { transform: [...entrance.transform, { scale }] }, disabled && styles.disabled]}>
      <TouchableOpacity
        disabled={disabled}
        activeOpacity={activeOpacity}
        onMouseEnter={() => animateTo(1.025)}
        onMouseLeave={() => animateTo(1)}
        onPressIn={() => animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        onPress={onPress}
        style={style}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}

function AnimatedPanel({ children, delay = 0, style }) {
  const entrance = useEntranceAnimation(delay);
  return <Animated.View style={[entrance, style]}>{children}</Animated.View>;
}

function AnimatedMetricValue({ value, style }) {
  const animated = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(String(value));
  useEffect(() => {
    const raw = String(value ?? '');
    const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) {
      setDisplay(raw);
      return undefined;
    }
    const target = Number(match[1]);
    const suffix = match[2] || '';
    animated.setValue(0);
    const listener = animated.addListener(({ value: next }) => {
      setDisplay(`${Math.round(next)}${suffix}`);
    });
    Animated.timing(animated, {
      toValue: target,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => animated.removeListener(listener);
  }, [animated, value]);
  return <Text numberOfLines={1} ellipsizeMode="tail" style={style}>{display}</Text>;
}

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function statVisual(label = '') {
  const key = label.toLowerCase();
  if (key.includes('present') || key.includes('attendance')) return { tone: 'attendance', icon: 'Present' };
  if (key.includes('leave balance')) return { tone: 'leave', icon: 'Leave' };
  if (key.includes('pending')) return { tone: 'pending', icon: 'Bell' };
  if (key.includes('hour')) return { tone: 'hours', icon: 'Hours' };
  if (key.includes('holiday')) return { tone: 'profile', icon: 'Date' };
  return { tone: 'profile', icon: 'Sparkles' };
}

function daysUntil(dateValue) {
  const today = new Date(`${todayKey()}T12:00:00`);
  const target = new Date(`${dateValue}T12:00:00`);
  return Math.max(0, Math.ceil((target - today) / 86400000));
}

async function getLocation() {
  let coords;
  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, (error) => {
        if (error?.code === 1) {
          reject(new Error('Location permission denied.'));
          return;
        }
        reject(error);
      }, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      });
    });
    coords = position.coords;
  } else {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Location permission denied.');
    }
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    coords = position.coords;
  }
  return {
    latitude: Number(coords.latitude).toFixed(6),
    longitude: Number(coords.longitude).toFixed(6),
    accuracy: coords.accuracy ? Number(coords.accuracy).toFixed(1) : '',
    timestamp: new Date().toISOString(),
  };
}

export default function PeopleFlowApp() {
  const [ready, setReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState('select');
  const [session, setSession] = useState({ role: '', email: '' });
  const [state, setState] = useState(initialState);
  const theme = useMemo(() => getTheme(state.settings?.theme || 'dark'), [state.settings?.theme]);

  function refreshState() {
    const localState = readPersistentState();
    setSharedUserDataState(localState);
    setState(localState);
    return localState;
  }

  function setStateAndSave(updater) {
    setState((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      return writePersistentState(next);
    });
  }

  useEffect(() => {
    async function load() {
      try {
        const localSaved = readLocalStorageJson(STORAGE_KEY, null);
        const asyncSaved = localSaved ? null : await AsyncStorage.getItem(STORAGE_KEY);
        const asyncState = asyncSaved ? JSON.parse(asyncSaved) : undefined;
        if (asyncState) {
          writeLocalStorageJson(STORAGE_KEY, asyncState);
        }
        const localPictures = readLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, null);
        const asyncPictures = localPictures ? null : await AsyncStorage.getItem(PROFILE_PICTURES_STORAGE_KEY);
        if (asyncPictures) {
          writeLocalStorageJson(PROFILE_PICTURES_STORAGE_KEY, JSON.parse(asyncPictures));
        }
        if (asyncState) {
          const localState = readPersistentState(asyncState);
          setSharedUserDataState(localState);
          setState(localState);
        } else {
          refreshState();
        }
        const savedSession = await AsyncStorage.getItem(CURRENT_USER_STORAGE_KEY);
        const savedCurrentUser = savedSession ? JSON.parse(savedSession) : null;
        if (savedCurrentUser?.role && savedCurrentUser?.email) {
          setSession(savedCurrentUser);
          setScreen(savedCurrentUser.role === 'admin' ? 'dashboard' : 'dashboard');
        }
      } catch (error) {
        console.warn('Local data load failed', error.message);
      } finally {
        setReady(true);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (session.role) {
      AsyncStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(session));
    } else {
      AsyncStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    }
  }, [ready, session]);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2400);
    return () => clearTimeout(timer);
  }, []);

  setSharedUserDataState(state);

  const sessionEmployee = state.employees.find((item) => item.email === session.email);
  const employee = sessionEmployee ? getCurrentUserProfile(sessionEmployee.id) : undefined;
  const hrUser = state.hrUsers.find((item) => item.email === session.email);
  const employeeAttendance = employee?.id ? getEmployeeAttendanceRecords(employee.id) : [];
  const todayRecord = employeeAttendance.find((item) => item.date === todayKey());
  const employeeLeaves = employee?.id ? getEmployeeLeaveRequests(employee.id) : [];
  const dashboardStats = useMemo(() => getDashboardStats(employee?.id), [employee?.id, state]);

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

  function logout() {
    setSession({ role: '', email: '' });
    setScreen('select');
  }

  function addNotification(title, detail, type, employeeId = 'all') {
    if (state.settings?.notifications === false) return;
    setStateAndSave((current) => ({
      ...current,
      notifications: [makeNotification(title, detail, type, employeeId), ...(current.notifications || [])],
    }));
  }

  function updateSettings(updates) {
    setStateAndSave((current) => ({
      ...current,
      settings: { ...current.settings, ...updates },
    }));
  }

  function updateLeaveStatus(id, status) {
    const leave = state.leaves.find((item) => item.id === id);
    const leaveType = getLeaveType(leave || {});
    const decisionBy = session.role === 'hr' ? (hrUser?.name || HR_EMAIL) : 'Admin';
    const decisionAt = new Date().toISOString();
    setStateAndSave((current) => ({
      ...current,
      employees:
        status === 'Approved' && leave?.status === 'Pending'
          ? current.employees.map((employeeItem) =>
              employeeItem.id === leave.employeeId || employeeItem.email === leave.employeeEmail
                ? {
                    ...employeeItem,
                    leaveBalance: {
                      ...employeeItem.leaveBalance,
                      [leaveType]: Math.max(0, Number(employeeItem.leaveBalance?.[leaveType] || 0) - Number(leave.days || 0)),
                    },
                  }
                : employeeItem
            )
          : current.employees,
      leaves: current.leaves.map((item) =>
        item.id === id
          ? {
              ...normalizeLeave(item),
              status,
              decisionAt,
              ...(status === 'Approved' ? { approvedBy: decisionBy } : {}),
              ...(status === 'Rejected' ? { rejectedBy: decisionBy } : {}),
            }
          : normalizeLeave(item)
      ),
      notifications: [
        makeNotification(`Leave ${status.toLowerCase()}`, leave ? `${leave.employeeName} - ${leaveType}` : 'Leave request updated', 'leave', leave?.employeeId || 'all'),
        ...(current.notifications || []),
      ],
    }));
    if (status === 'Approved') console.log('HR approved leave', { leaveId: id, approvedBy: decisionBy, decisionAt });
    if (status === 'Rejected') console.log('HR rejected leave', { leaveId: id, rejectedBy: decisionBy, decisionAt });
    console.log('employee status updated', { leaveId: id, employeeId: leave?.employeeId, status });
  }

  if (!ready || showSplash) {
    return (
      <ThemeContext.Provider value={theme}>
        <SplashScreen />
      </ThemeContext.Provider>
    );
  }

  if (!session.role) {
    if (screen === 'employeeLogin') {
      return (
        <ThemeContext.Provider value={theme}>
          <EmployeeLogin
            employees={state.employees}
            onLogin={(email) => {
              setSession({ role: 'employee', email });
              setScreen('dashboard');
            }}
            onRegister={() => setScreen('register')}
            onBack={() => setScreen('select')}
          />
        </ThemeContext.Provider>
      );
    }
    if (screen === 'adminLogin') {
      return (
        <ThemeContext.Provider value={theme}>
          <AdminLogin
            onLogin={() => {
              setSession({ role: 'admin', email: ADMIN_EMAIL });
              setScreen('adminHome');
            }}
            onBack={() => setScreen('select')}
          />
        </ThemeContext.Provider>
      );
    }
    if (screen === 'hrLogin') {
      return (
        <ThemeContext.Provider value={theme}>
          <HrLogin
            hrUsers={state.hrUsers}
            onLogin={(email) => {
              setSession({ role: 'hr', email });
              setScreen('dashboard');
            }}
            onBack={() => setScreen('select')}
          />
        </ThemeContext.Provider>
      );
    }
    if (screen === 'register') {
      return (
        <ThemeContext.Provider value={theme}>
          <Register
            employees={state.employees}
            onBack={() => setScreen('employeeLogin')}
            onRegister={(newEmployee) => {
              setStateAndSave((current) => ({ ...current, employees: [...current.employees, newEmployee] }));
              setSession({ role: 'employee', email: newEmployee.email });
              setScreen('dashboard');
            }}
          />
        </ThemeContext.Provider>
      );
    }
    return (
      <ThemeContext.Provider value={theme}>
        <AppSelect onSelect={(type) => setScreen(type === 'employee' ? 'employeeLogin' : type === 'hr' ? 'hrLogin' : 'adminLogin')} />
      </ThemeContext.Provider>
    );
  }

  if (session.role === 'admin') {
    return (
      <ThemeContext.Provider value={theme}>
        <RoleShell
          active={screen}
          role="admin"
          user={{ name: 'Admin', id: 'PeopleFlow', email: ADMIN_EMAIL }}
          state={state}
          onNavigate={setScreen}
          onLogout={logout}
          onUpdateSettings={updateSettings}
          onUpdateState={setStateAndSave}
          onNotificationAction={(action, id) => {
            setStateAndSave((current) => {
              if (action === 'markAll') return { ...current, notifications: (current.notifications || []).map((item) => ({ ...item, read: true })) };
              if (action === 'delete') return { ...current, notifications: (current.notifications || []).filter((item) => item.id !== id) };
              if (action === 'clear') return { ...current, notifications: [] };
              return current;
            });
          }}
          onLeaveStatus={updateLeaveStatus}
        />
      </ThemeContext.Provider>
    );
  }

  if (session.role === 'hr') {
    return (
      <ThemeContext.Provider value={theme}>
        <RoleShell
          active={screen}
          role="hr"
          user={hrUser || { name: 'HR User', id: 'HR', email: session.email }}
          state={state}
          onNavigate={setScreen}
          onLogout={logout}
          onUpdateSettings={updateSettings}
          onUpdateState={setStateAndSave}
          onNotificationAction={(action, id) => {
            setStateAndSave((current) => {
              if (action === 'markAll') return { ...current, notifications: (current.notifications || []).map((item) => ({ ...item, read: true })) };
              if (action === 'delete') return { ...current, notifications: (current.notifications || []).filter((item) => item.id !== id) };
              if (action === 'clear') return { ...current, notifications: [] };
              return current;
            });
          }}
          onLeaveStatus={updateLeaveStatus}
        />
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={theme}>
    <Shell
      active={screen}
      employee={employee}
      state={state}
      onNavigate={setScreen}
      onLogout={logout}
      onThemeToggle={() => updateSettings({ theme: state.settings?.theme === 'dark' ? 'light' : 'dark' })}
      onNotificationAction={(action, id) => {
        setStateAndSave((current) => {
          if (action === 'markAll') return { ...current, notifications: (current.notifications || []).map((item) => ({ ...item, read: true })) };
          if (action === 'delete') return { ...current, notifications: (current.notifications || []).filter((item) => item.id !== id) };
          if (action === 'clear') return { ...current, notifications: [] };
          return current;
        });
      }}
    >
      {screen === 'dashboard' && (
        <EmployeeHome employee={employee} attendance={employeeAttendance} leaves={employeeLeaves} todayRecord={todayRecord} dashboardStats={dashboardStats} onNavigate={setScreen} />
      )}
      {screen === 'attendance' && (
        <Attendance
          record={todayRecord}
          onCheckIn={async (setMessage, setLoading) => {
            if (todayRecord?.checkIn) {
              setMessage({ type: 'error', text: 'You are already checked in today.' });
              return;
            }
            setLoading(true);
            setMessage({ type: 'info', text: 'Fetching location...' });
            try {
              const location = await getLocation();
              const record = { ...recordFor(employee.email, todayKey(), nowTime(), '', location), id: `${employee.id}-${todayKey()}`, employeeId: employee.id };
              setStateAndSave((current) => ({ ...current, attendance: [record, ...current.attendance.filter((item) => item.id !== record.id)] }));
              writeEmployeeAttendance(employee.id, [record, ...employeeAttendance.filter((item) => item.id !== record.id)]);
              AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify([record, ...employeeAttendance.filter((item) => item.id !== record.id)])).catch(() => {});
              console.log("Saved attendance", record);
              addNotification('Attendance checked in', `${formatDate(todayKey())} at ${formatTime(record.checkIn)}`, 'attendance', employee.id);
              setMessage({ type: 'info', text: 'Check-in saved.' });
              return { ok: true, title: 'Attendance checked in', message: `${formatDate(todayKey())} at ${formatTime(record.checkIn)}` };
            } catch (error) {
              const denied = error?.code === 1 || error?.message?.toLowerCase?.().includes('denied');
              setMessage({ type: 'error', text: denied ? 'Location permission denied.' : error.message });
              return { ok: false };
            } finally {
              setLoading(false);
            }
          }}
          onCheckOut={async (setMessage, setLoading) => {
            if (!todayRecord?.checkIn) {
              setMessage({ type: 'error', text: 'Please check in first.' });
              return;
            }
            if (todayRecord.checkOut) {
              setMessage({ type: 'error', text: 'You have already checked out today.' });
              return;
            }
            setLoading(true);
            setMessage({ type: 'info', text: 'Fetching location...' });
            try {
              const location = await getLocation();
              const checkOut = nowTime();
              const savedRecord = {
                ...todayRecord,
                checkOut,
                checkOutLocation: location,
                totalHours: calculateHours(todayRecord.checkIn, checkOut),
                status: 'Completed',
              };
              setStateAndSave((current) => ({
                ...current,
                attendance: current.attendance.map((item) => (item.id === todayRecord.id ? savedRecord : item)),
              }));
              writeEmployeeAttendance(employee.id, employeeAttendance.map((item) => (item.id === todayRecord.id ? savedRecord : item)));
              AsyncStorage.setItem(attendanceStorageKey(employee.id), JSON.stringify(employeeAttendance.map((item) => (item.id === todayRecord.id ? savedRecord : item)))).catch(() => {});
              console.log("Saved attendance", savedRecord);
              addNotification('Attendance checked out', `${formatDate(todayKey())} at ${formatTime(checkOut)}`, 'attendance', employee.id);
              setMessage({ type: 'info', text: 'Check-out saved.' });
              return { ok: true, title: 'Attendance checked out', message: `${formatDate(todayKey())} at ${formatTime(checkOut)}` };
            } catch (error) {
              const denied = error?.code === 1 || error?.message?.toLowerCase?.().includes('denied');
              setMessage({ type: 'error', text: denied ? 'Location permission denied.' : error.message });
              return { ok: false };
            } finally {
              setLoading(false);
            }
          }}
        />
      )}
      {screen === 'leave' && (
        <ApplyLeave
          employee={employee}
          leaves={employeeLeaves}
          onSubmit={(leave) => {
            const savedLeave = normalizeLeave(leave);
            setStateAndSave((current) => ({
              ...current,
              leaves: [savedLeave, ...current.leaves.map(normalizeLeave).filter((item) => item.id !== savedLeave.id)],
              notifications: [
                makeNotification('Leave submitted', `${savedLeave.employeeName} requested ${savedLeave.leaveType} leave`, 'leave', savedLeave.employeeId),
                ...(current.notifications || []),
              ],
            }));
            console.log('leave saved', { leaveId: savedLeave.id, employeeId: savedLeave.employeeId, status: savedLeave.status });
          }}
          onDeleteLeave={(id) => {
            setStateAndSave((current) => ({
              ...current,
              leaves: current.leaves.filter((leave) => leave.id !== id),
            }));
          }}
        />
      )}
      {screen === 'history' && <History records={employeeAttendance} />}
      {screen === 'calendar' && <CalendarView records={employeeAttendance} leaves={employeeLeaves} />}
      {screen === 'notifications' && (
        <Notifications
          notifications={state.notifications || []}
          onAction={(action, id) => {
            setStateAndSave((current) => {
              if (action === 'markAll') return { ...current, notifications: (current.notifications || []).map((item) => ({ ...item, read: true })) };
              if (action === 'delete') return { ...current, notifications: (current.notifications || []).filter((item) => item.id !== id) };
              if (action === 'clear') return { ...current, notifications: [] };
              return current;
            });
          }}
        />
      )}
      {screen === 'profile' && (
        <Profile
          employee={employee}
          onUpdate={(updates) => {
            const savedName = updates.fullName || updates.name || employee.name;
            let savedProfileImage = getUserProfileImage(employee.id) || employee.profilePicture || '';
            if (Object.prototype.hasOwnProperty.call(updates, 'profilePicture')) {
              if (updates.profilePicture) {
                savedProfileImage = saveUserProfileImage(employee.id, updates.profilePicture);
              } else {
                deleteUserProfileImage(employee.id);
                savedProfileImage = '';
              }
            }
            const savedProfile = { ...employee, ...updates, employeeId: employee.id, id: employee.id, fullName: savedName, name: savedName, profilePicture: savedProfileImage };
            setStateAndSave((current) => ({
              ...current,
              employees: current.employees.map((item) => (item.id === employee.id ? savedProfile : item)),
              notifications: [makeNotification('Profile updated', 'Your profile changes were saved.', 'profile', employee.id), ...(current.notifications || [])],
            }));
            const currentProfiles = readLocalStorageJson(PROFILES_STORAGE_KEY, []);
            writeLocalStorageJson(PROFILES_STORAGE_KEY, upsertEmployeeProfile(currentProfiles, savedProfile));
          }}
        />
      )}
      {screen === 'settings' && (
        <Settings
          employee={employee}
          settings={state.settings}
          onUpdate={updateSettings}
          onUpdateProfile={(updates) => {
            const savedEmployee = { ...employee, ...updates };
            setStateAndSave((current) => ({
              ...current,
              employees: current.employees.map((item) => (item.id === employee.id ? savedEmployee : item)),
              notifications: [makeNotification('Settings updated', 'Your account settings were saved.', 'settings', employee.id), ...(current.notifications || [])],
            }));
          }}
        />
      )}
    </Shell>
    </ThemeContext.Provider>
  );
}

function SplashScreen() {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <View style={styles.splash}>
        <View style={styles.logo}><Text style={styles.logoText}>PF</Text></View>
        <Text style={styles.splashTitle}>PeopleFlow</Text>
        <Text style={styles.splashSub}>Attendance & Leave</Text>
      </View>
    </SafeAreaView>
  );
}

function AppSelect({ onSelect }) {
  const theme = useTheme();
  const cards = [
    ['employee', 'Employee Portal', 'Attendance, leave, history, profile', 'EP'],
    ['hr', 'HR Portal', 'People records and leave', 'HR'],
    ['admin', 'Admin Portal', 'Employees and approvals', 'AD'],
  ];
  return (
    <Screen>
      <View style={[styles.heroPanel, { backgroundColor: theme.panel, borderColor: theme.border }]}>
        <Brand inline />
        <Text style={[styles.heroTitle, { color: theme.textStrong }]}>Welcome to PeopleFlow</Text>
        <Text style={[styles.heroSub, { color: theme.accent }]}>Choose your portal to continue.</Text>
      </View>
      <View style={styles.stack}>
        {cards.map(([id, title, sub, icon]) => (
          <TouchableOpacity key={id} style={[styles.portalCard, { backgroundColor: theme.panel, borderColor: theme.border }]} activeOpacity={0.85} onPress={() => onSelect(id)}>
            <View style={[styles.portalIcon, { backgroundColor: theme.accent }]}><Text style={styles.portalIconText}>{icon}</Text></View>
            <View style={styles.fill}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{title}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{sub}</Text>
            </View>
            <Text style={[styles.go, { color: theme.accent }]}>Go</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Screen>
  );
}

function EmployeeLogin({ employees, onLogin, onRegister, onBack }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  function submit() {
    if (loading) return;
    const next = {};
    if (!isEmail(email)) next.email = 'Enter a valid email.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    const employee = employees.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!next.email && (!employee || employee.password !== password)) next.form = 'Email or password is incorrect.';
    setErrors(next);
    if (!Object.keys(next).length) {
      setLoading(true);
      setMessage('Login successful.');
      setTimeout(() => onLogin(employee.email), 250);
    }
  }
  return (
    <Auth title="PeopleFlow Employee" onBack={onBack}>
      {errors.form ? <AlertText type="error" text={errors.form} /> : null}
      {message ? <AlertText type="info" text={message} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} />
      <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry />
      {loading ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <Button title={loading ? 'Logging in...' : 'Login'} onPress={submit} disabled={loading} />
      <TouchableOpacity onPress={onRegister}><Text style={[styles.link, { color: theme.accent }]}>New employee? Register</Text></TouchableOpacity>
    </Auth>
  );
}

function AdminLogin({ onLogin, onBack }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  function submit() {
    if (loading) return;
    const next = {};
    if (!isEmail(email)) next.email = 'Enter a valid email.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (!next.email && (email.toLowerCase() !== ADMIN_EMAIL || password !== ADMIN_PASSWORD)) next.form = 'Email or password is incorrect.';
    setErrors(next);
    if (!Object.keys(next).length) {
      setLoading(true);
      setMessage('Login successful.');
      setTimeout(onLogin, 250);
    }
  }
  return (
    <Auth title="PeopleFlow Admin" onBack={onBack}>
      {errors.form ? <AlertText type="error" text={errors.form} /> : null}
      {message ? <AlertText type="info" text={message} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} />
      <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry />
      {loading ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <Button title={loading ? 'Logging in...' : 'Login'} onPress={submit} disabled={loading} />
    </Auth>
  );
}

function HrLogin({ hrUsers, onLogin, onBack }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  function submit() {
    if (loading) return;
    const next = {};
    if (!isEmail(email)) next.email = 'Enter a valid email.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    const hrUser = hrUsers.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!next.email && (!hrUser || hrUser.password !== password)) next.form = 'Email or password is incorrect.';
    setErrors(next);
    if (!Object.keys(next).length) {
      setLoading(true);
      setMessage('Login successful.');
      setTimeout(() => onLogin(hrUser.email), 250);
    }
  }
  return (
    <Auth title="PeopleFlow HR" onBack={onBack}>
      {errors.form ? <AlertText type="error" text={errors.form} /> : null}
      {message ? <AlertText type="info" text={message} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} />
      <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry />
      {loading ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <Button title={loading ? 'Logging in...' : 'Login'} onPress={submit} disabled={loading} />
    </Auth>
  );
}

function Register({ employees, onRegister, onBack }) {
  const theme = useTheme();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', department: '', companyCode: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const employeeId = nextEmployeeId(employees);
  function setValue(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function submit() {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!isEmail(form.email)) next.email = 'Enter a valid email.';
    if (employees.some((item) => item.email.toLowerCase() === form.email.toLowerCase())) next.email = 'Email already exists.';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (form.confirm !== form.password) next.confirm = 'Passwords must match.';
    if (!form.phone.trim()) next.phone = 'Phone number is required.';
    if (!form.department.trim()) next.department = 'Department is required.';
    if (!form.companyCode.trim()) next.companyCode = 'Company code is required.';
    setErrors(next);
    if (!Object.keys(next).length) {
      setMessage('Account created.');
      onRegister({
        id: employeeId,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        department: form.department.trim(),
        companyCode: form.companyCode.trim(),
        profilePicture: '',
        leaveBalance: baseLeaveBalance,
      });
    }
  }
  return (
    <Auth title="Register" onBack={onBack}>
      <Text style={[styles.muted, { color: theme.muted }]}>Employee ID: {employeeId}</Text>
      {message ? <AlertText type="info" text={message} /> : null}
      <Field label="Full name" value={form.name} onChangeText={(v) => setValue('name', v)} error={errors.name} />
      <Field label="Email" value={form.email} onChangeText={(v) => setValue('email', v)} error={errors.email} />
      <Field label="Password" value={form.password} onChangeText={(v) => setValue('password', v)} error={errors.password} secureTextEntry />
      <Field label="Confirm password" value={form.confirm} onChangeText={(v) => setValue('confirm', v)} error={errors.confirm} secureTextEntry />
      <Field label="Phone number" value={form.phone} onChangeText={(v) => setValue('phone', v)} error={errors.phone} />
      <Field label="Department" value={form.department} onChangeText={(v) => setValue('department', v)} error={errors.department} />
      <Field label="Company code" value={form.companyCode} onChangeText={(v) => setValue('companyCode', v)} error={errors.companyCode} />
      <Button title="Register" onPress={submit} />
    </Auth>
  );
}

function EmployeeHome({ employee, todayRecord, attendance, leaves, dashboardStats, onNavigate }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const heroEntrance = useEntranceAnimation(60);
  const livePulse = usePulseAnimation(Boolean(todayRecord?.checkIn && !todayRecord?.checkOut));
  const [dashboardPopup, setDashboardPopup] = useState('');
  const profile = getCurrentUserProfile(employee?.id) || employee;
  const stats = getDashboardStats(profile?.id);
  employee = profile;
  dashboardStats = stats;
  const isDesktop = width >= 1200;
  const isTablet = width >= 768 && width < 1200;
  const isMobile = width < 768;
  const isHeroWide = width >= 900;
  const metricWidth = isDesktop ? '23.1%' : isTablet ? '48.2%' : '100%';
  const actionWidth = isDesktop ? '18.4%' : isTablet ? '48.2%' : '100%';
  const wideCardWidth = isDesktop ? '65.8%' : '100%';
  const narrowCardWidth = isDesktop ? '32.4%' : isTablet ? '48.6%' : '100%';
  const thirdCardWidth = isDesktop ? '32.4%' : isTablet ? '48.6%' : '100%';
  const totalLeave = dashboardStats?.leaveBalance ?? Object.values(employee.leaveBalance).reduce((sum, value) => sum + value, 0);
  const status = dashboardStats?.todayStatus || (todayRecord?.checkOut ? 'Checked out' : todayRecord?.checkIn ? 'Checked in' : 'Not checked in');
  const activities = recentActivity(attendance, leaves);
  const presentCount = attendance.filter((record) => record.checkIn).length;
  const completedCount = attendance.filter((record) => record.checkOut).length;
  const pendingRequests = dashboardStats?.pendingRequests ?? leaves.filter((leave) => leave.status === 'Pending').length;
  const presentToday = dashboardStats?.presentToday || (todayRecord?.checkIn ? 'Yes' : 'No');
  const monthlyHours = dashboardStats?.monthlyHours || monthlyWorkingHours(attendance);
  const displayStatus = status.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const firstName = employee.name?.split(' ')?.[0] || employee.name;
  useEffect(() => {
    if (employee?.id) {
      console.log("Dashboard user", employee.id, employee, dashboardStats);
    }
  }, [employee?.id, dashboardStats]);
  return (
    <Page title="Home" hideTitle>
      <Animated.View style={heroEntrance}>
        <LinearGradient colors={theme.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dashboardHero}>
          <View style={styles.heroPattern}>
            {Array.from({ length: 18 }).map((_, index) => <View key={index} style={styles.patternDot} />)}
          </View>
          <View style={[styles.heroGlass, isHeroWide && styles.heroGlassWide, isMobile && styles.heroGlassMobile]}>
            <View style={[styles.heroCopy, isHeroWide && styles.heroCopyWide, isMobile && styles.heroCopyMobile]}>
              <Animated.Text style={[styles.heroWelcome, isMobile && styles.heroWelcomeMobile, { opacity: heroEntrance.opacity }]}>{greetingForNow()}, {firstName}</Animated.Text>
              <RotatingHeroTitle numberOfLines={isMobile ? 3 : 2} style={[styles.heroName, isMobile && styles.heroNameMobile]} />
              <Text style={[styles.heroMeta, isMobile && styles.heroMetaMobile]}>{employee.id} | {employee.department}</Text>
              <View style={[styles.heroStatusRow, isMobile && styles.heroStatusRowMobile]}>
                <Animated.View style={[styles.liveDot, todayRecord?.checkIn && !todayRecord?.checkOut && styles.liveDotOn, { transform: [{ scale: livePulse }] }]} />
                <Text style={[styles.heroStatusText, isMobile && styles.heroStatusTextMobile]}>Today's Status: {displayStatus}</Text>
              </View>
            </View>
            <View style={[styles.heroAvatarOnly, isMobile && styles.heroAvatarOnlyMobile]}>
              <View style={[styles.heroAvatarRing, isMobile && styles.heroAvatarRingMobile]}>
                <ProfileMark employee={employee} hero heroMobile={isMobile} />
              </View>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
      <View style={styles.metricGrid}>
        <MetricCard width={metricWidth} symbol="Status" title="Present Today" value={presentToday} subtitle={status} badge={todayRecord?.checkIn ? 'Live' : 'Action needed'} tone="attendance" onPress={() => setDashboardPopup('attendance')} />
        <MetricCard width={metricWidth} symbol="Leave" title="Leave Balance" value={`${totalLeave} days`} subtitle="Available balance" badge="Available" tone="leave" onPress={() => setDashboardPopup('balance')} />
        <MetricCard width={metricWidth} symbol="Leave" title="Pending Requests" value={pendingRequests} subtitle="Leave requests" badge={pendingRequests ? 'Needs review' : 'Clear'} tone="pending" onPress={() => setDashboardPopup('requests')} />
        <MetricCard width={metricWidth} symbol="Hours" title="Working Hours" value={monthlyHours} subtitle="Total this month" badge="Monthly" tone="hours" />
      </View>

      <View style={styles.dashboardRow}>
        <SectionCard title="Attendance Overview" symbol="Time" tone="attendance" style={{ width: wideCardWidth }} contentStyle={styles.chartCardContent}>
          <AttendanceChart records={attendance} />
        </SectionCard>
        <SectionCard title="Leave Balance" symbol="Leave" tone="leave" style={{ width: narrowCardWidth }} contentStyle={styles.chartCardContent}>
          <LeaveDonut balance={employee.leaveBalance} />
        </SectionCard>
      </View>

      <View style={styles.dashboardRow}>
        <SectionCard title="Monthly Summary" symbol="Reports" tone="hours" style={{ width: thirdCardWidth }}>
          <View style={styles.miniStatGrid}>
            <MiniSummary label="Present" value={presentCount} tone="attendance" />
            <MiniSummary label="Completed" value={completedCount} tone="pending" />
            <MiniSummary label="Requests" value={leaves.length} tone="leave" />
            <MiniSummary label="Hours" value={monthlyHours} tone="hours" />
          </View>
        </SectionCard>
        <SectionCard title="Recent Activity" symbol="List" tone="pending" style={{ width: thirdCardWidth }}>
          {activities.length ? activities.slice(0, 4).map((item) => <TimelineItem key={item.id} title={item.title} detail={item.detail} />) : <EmptyState text="No recent activity yet" />}
        </SectionCard>
        <SectionCard title="Upcoming Holidays" symbol="Date" tone="profile" style={{ width: thirdCardWidth }}>
          {holidays.slice(0, 3).map((holiday) => <HolidayCard key={holiday.name} holiday={holiday} />)}
        </SectionCard>
      </View>

      <SectionCard title="Quick Actions" symbol="Home" tone="profile">
        <View style={styles.quickActionsGrid}>
          {[
            ['Check In', 'Start today\'s attendance', 'attendance', 'Time', 'attendance'],
            ['Check Out', 'Finish today\'s attendance', 'attendance', 'Time', 'hours'],
            ['Apply Leave', 'Submit leave request', 'leave', 'Leave', 'leave'],
            ['Leave History', 'Review past requests', 'history', 'List', 'pending'],
            ['Edit Profile', 'Update employee details', 'profile', 'User', 'profile'],
          ].map(([label, subtitle, target, symbol, tone], index) => (
            <QuickActionButton key={label} delay={500 + index * 50} width={actionWidth} minWidth={isDesktop ? 160 : undefined} label={label} subtitle={subtitle} symbol={symbol} tone={tone} onPress={() => onNavigate(target)} />
          ))}
        </View>
      </SectionCard>
      <DashboardDetailModal
        visible={Boolean(dashboardPopup)}
        type={dashboardPopup}
        employee={employee}
        todayRecord={todayRecord}
        leaves={leaves}
        totalLeave={totalLeave}
        monthlyHours={monthlyHours}
        onClose={() => setDashboardPopup('')}
      />
    </Page>
  );
}

const heroTitleSentences = [
  'Your HR workspace is ready.',
  'Ready to make today productive?',
  'Stay on track with your attendance.',
  'Plan your leave before deadlines.',
  'Check your attendance before starting work.',
  'Your leave balance is up to date.',
];

function RotatingHeroTitle({ style, numberOfLines }) {
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timer = setInterval(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(slide, {
          toValue: -4,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIndex((current) => (current + 1) % heroTitleSentences.length);
        slide.setValue(8);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(slide, {
            toValue: 0,
            duration: 500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [opacity, slide]);
  return (
    <Animated.Text
      numberOfLines={numberOfLines}
      ellipsizeMode="tail"
      style={[style, { opacity, transform: [{ translateY: slide }] }]}
    >
      {heroTitleSentences[index]}
    </Animated.Text>
  );
}

function DashboardDetailModal({ visible, type, employee, todayRecord, leaves, totalLeave, monthlyHours, onClose }) {
  const theme = useTheme();
  const pendingLeaves = leaves.filter((leave) => leave.status === 'Pending');
  const title = type === 'attendance' ? 'Attendance Details' : type === 'requests' ? 'Pending Requests' : 'Leave Balance';
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.modalCardWide, { backgroundColor: theme.panel, borderColor: theme.borderStrong }]}>
          <View style={styles.modalHeroHeader}>
            <IconBadge label={type === 'attendance' ? 'Time' : type === 'requests' ? 'Leave' : 'Reports'} />
            <View style={styles.fill}>
              <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>{title}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{employee.name}</Text>
            </View>
          </View>
          {type === 'attendance' ? (
            <>
              <Data label="Date" value={formatDate(todayKey())} />
              <Data label="Check-in" value={formatTime(todayRecord?.checkIn)} />
              <Data label="Check-out" value={formatTime(todayRecord?.checkOut)} />
              <Data label="Total Hours Today" value={workingHoursText(todayRecord)} />
              <Data label="Monthly Hours" value={monthlyHours} />
            </>
          ) : null}
          {type === 'requests' ? (
            pendingLeaves.length ? pendingLeaves.map((leave) => <LeaveRow key={leave.id} leave={leave} />) : <EmptyState text="No pending requests yet." />
          ) : null}
          {type === 'balance' ? (
            <>
              <Data label="Total Balance" value={`${totalLeave} days`} />
              {leaveTypes.map((leaveType) => (
                <Data key={leaveType} label={leaveLabel(leaveType)} value={`${employee.leaveBalance[leaveType]} days`} />
              ))}
            </>
          ) : null}
          <Button title="Close" onPress={onClose} secondary />
        </View>
      </View>
    </Modal>
  );
}

function MiniSummary({ label, value, tone }) {
  const theme = useTheme();
  return (
    <LinearGradient colors={theme.gradients[tone] || theme.cardGradient} style={[styles.miniStat, { borderColor: theme.status[tone] || theme.border }]}>
      <Text style={[styles.miniStatValue, { color: theme.textStrong }]}>{value}</Text>
      <Text style={[styles.miniStatLabel, { color: theme.muted }]}>{label}</Text>
    </LinearGradient>
  );
}

function HolidayCard({ holiday }) {
  const theme = useTheme();
  const left = daysUntil(holiday.date);
  return (
    <View style={[styles.holidayCard, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
      <View style={[styles.holidayBadge, { backgroundColor: theme.status.profile }]}>
        <Text style={styles.holidayBadgeText}>{left}d</Text>
      </View>
      <View style={styles.fill}>
        <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{holiday.name}</Text>
        <Text style={[styles.muted, { color: theme.muted }]}>{formatDate(holiday.date)}</Text>
      </View>
    </View>
  );
}

function ProfilePreviewModal({ visible, user, attendanceRate = 0, streak = 0, onClose }) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.profilePreviewCard, { backgroundColor: theme.glass, borderColor: theme.borderStrong, shadowColor: theme.shadow }]}>
          <LinearGradient colors={theme.gradients.profile} style={styles.profilePreviewGlow} />
          <ProfileMark employee={user} large />
          <Text style={[styles.heroName, { color: theme.textStrong }]}>{user.name}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{user.id} | {user.department || 'PeopleFlow'}</Text>
          <View style={styles.profileQuickStats}>
            <MiniSummary label="Attendance" value={`${attendanceRate}%`} tone="attendance" />
            <MiniSummary label="Streak" value={streak} tone="leave" />
          </View>
          <Data label="Email" value={user.email || '-'} />
          <Data label="Phone" value={user.phone || '-'} />
          <Button title="Close" onPress={onClose} secondary />
        </View>
      </View>
    </Modal>
  );
}

function Attendance({ record, onCheckIn, onCheckOut }) {
  const theme = useTheme();
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const location = record?.checkInLocation;
  async function runAttendance(action) {
    const result = await action(setMessage, setLoading);
    if (result?.ok) setSuccess({ title: result.title, message: result.message });
  }
  return (
    <Page title="Attendance">
      <Card title="Today" symbol="Attendance">
        <Data label="Date" value={formatDate(todayKey())} />
        <Data label="Check-in" value={formatTime(record?.checkIn)} />
        <Data label="Check-out" value={formatTime(record?.checkOut)} />
        <Data label="Total Hours" value={workingHoursText(record)} />
      </Card>
      <Card title="Location" symbol="Location">
        {location ? (
          <View style={styles.locationPanel}>
            <View style={[styles.locationHeader, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
              <LocationPinIcon />
              <View style={styles.fill}>
                <Text style={[styles.cardTitle, { color: theme.textStrong }]}>Location</Text>
                <Text style={[styles.muted, { color: theme.muted }]}>{locationText(location)}</Text>
              </View>
            </View>
            <View style={styles.coordinateRow}>
              <View style={[styles.coordinateBox, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
                <Text style={[styles.coordinateLabel, { color: theme.muted }]}>Latitude</Text>
                <Text style={[styles.coordinateValue, { color: theme.textStrong }]}>{location.latitude}</Text>
              </View>
              <View style={[styles.coordinateBox, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
                <Text style={[styles.coordinateLabel, { color: theme.muted }]}>Longitude</Text>
                <Text style={[styles.coordinateValue, { color: theme.textStrong }]}>{location.longitude}</Text>
              </View>
            </View>
            <Button title="View Location on Google Maps" onPress={() => openMap(location)} fullWidth />
          </View>
        ) : <EmptyState text="No location captured yet" />}
      </Card>
      {message ? <AlertText type={message.type} text={message.text} /> : null}
      {loading ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <View style={styles.row}>
        <Button title={loading ? 'Fetching...' : 'Check In'} onPress={() => runAttendance(onCheckIn)} disabled={loading} />
        <Button title="Check Out" onPress={() => runAttendance(onCheckOut)} disabled={loading} secondary />
      </View>
      <SuccessPopup visible={Boolean(success)} title={success?.title} message={success?.message} onClose={() => setSuccess(null)} />
    </Page>
  );
}

function ApplyLeave({ employee, leaves, onSubmit, onDeleteLeave }) {
  const theme = useTheme();
  const [form, setForm] = useState({ type: '', from: '', to: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [pendingLeave, setPendingLeave] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  function submit() {
    const today = todayKey();
    const next = {};
    const days = countDays(form.from, form.to);
    if (!form.type) next.type = 'Leave type is required.';
    if (!form.from) next.from = 'From date is required.';
    if (!form.to) next.to = 'To date is required.';
    if (form.from && form.from < today) next.from = 'Past dates are not allowed.';
    if (form.from && form.to && form.from > form.to) next.to = 'To date must be after From date.';
    if (!form.reason.trim()) next.reason = 'Reason is required.';
    if (form.type && days > employee.leaveBalance[form.type]) next.type = 'Insufficient balance.';
    if (!next.from && !next.to) {
      const duplicate = leaves.some((leave) => datesOverlap(form.from, form.to, leave.fromDate, leave.toDate));
      if (duplicate) {
        next.form = 'You have already applied leave for these dates.';
        console.log('duplicate leave blocked', { employeeId: employee.id, fromDate: form.from, toDate: form.to });
      }
    }
    setErrors(next);
    if (!Object.keys(next).length) {
      setPendingLeave({
        id: `${employee.id}-${Date.now()}`,
        employeeId: employee.id,
        employeeEmail: employee.email,
        employeeName: employee.name,
        leaveType: form.type,
        type: form.type,
        fromDate: form.from,
        toDate: form.to,
        reason: form.reason.trim(),
        days,
        status: 'Pending',
        appliedAt: new Date().toISOString(),
      });
    }
  }
  function confirmSubmit() {
    if (!pendingLeave) return;
    setSubmitting(true);
    onSubmit(pendingLeave);
    setTimeout(() => {
      setForm({ type: '', from: '', to: '', reason: '' });
      setMessage('Leave request submitted.');
      setSuccess({ title: 'Leave submitted', message: `${pendingLeave.leaveType} leave is now pending HR review.` });
      setSubmitting(false);
      setPendingLeave(null);
    }, 250);
  }
  function confirmDelete() {
    if (!deleteTarget) return;
    onDeleteLeave?.(deleteTarget.id);
    setDeleteTarget(null);
    setMessage('Pending leave request deleted.');
  }
  return (
    <Page title="Apply Leave">
      <Card title="Leave Balance" symbol="Leave">
        {leaveTypes.map((type) => <Data key={type} label={leaveLabel(type)} value={`${employee.leaveBalance[type]} days`} />)}
      </Card>
      <Card title="Leave Type" symbol="Type">
        <View style={styles.row}>
          {leaveTypes.map((type) => (
            <TouchableOpacity key={type} style={[styles.chip, { backgroundColor: form.type === type ? theme.accent : theme.panelSoft, borderColor: form.type === type ? theme.accent : theme.border }]} onPress={() => setForm((c) => ({ ...c, type }))}>
              <Text style={[styles.chipText, { color: form.type === type ? '#0B1020' : theme.textStrong }]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {errors.type ? <Text style={[styles.error, { color: theme.danger }]}>{errors.type}</Text> : null}
      </Card>
      <View style={styles.formGrid}>
        <DatePickerField
          label="From Date"
          value={form.from}
          error={errors.from}
          onChange={(from) => setForm((c) => ({ ...c, from }))}
        />
        <DatePickerField
          label="To Date"
          value={form.to}
          error={errors.to}
          minDate={form.from}
          onChange={(to) => setForm((c) => ({ ...c, to }))}
        />
      </View>
      <Field label="Reason" value={form.reason} onChangeText={(reason) => setForm((c) => ({ ...c, reason }))} error={errors.reason} multiline />
      {errors.form ? <AlertText type="error" text={errors.form} /> : null}
      {message ? <AlertText type="info" text={message} /> : null}
      {submitting ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <Button title={submitting ? 'Submitting...' : 'Submit'} onPress={submit} disabled={submitting} />
      <Card title="Requests" symbol="Requests">
        {leaves.length ? leaves.map((leave) => (
          <LeaveRow
            key={leave.id}
            leave={leave}
            onDelete={leave.status === 'Pending' ? () => setDeleteTarget(leave) : null}
          />
        )) : <EmptyState text="No leave requests yet." />}
      </Card>
      <ActionConfirmModal
        visible={Boolean(pendingLeave)}
        title="Submit leave request?"
        message={pendingLeave ? `${pendingLeave.leaveType} leave from ${formatDate(pendingLeave.fromDate)} to ${formatDate(pendingLeave.toDate)} will be sent to HR.` : ''}
        confirmText={submitting ? 'Submitting...' : 'Submit Leave'}
        loading={submitting}
        onCancel={() => setPendingLeave(null)}
        onConfirm={confirmSubmit}
      />
      <ActionConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete pending leave?"
        message={deleteTarget ? `${getLeaveType(deleteTarget)} leave from ${formatDate(deleteTarget.fromDate)} to ${formatDate(deleteTarget.toDate)} will be removed.` : ''}
        confirmText="Delete Request"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
      <SuccessPopup visible={Boolean(success)} title={success?.title} message={success?.message} onClose={() => setSuccess(null)} />
    </Page>
  );
}

function History({ records }) {
  const theme = useTheme();
  const [filter, setFilter] = useState('30');
  const filtered = useMemo(() => {
    if (filter === 'all') return records;
    const today = new Date(`${todayKey()}T12:00:00`);
    return records.filter((record) => {
      const date = new Date(`${record.date}T12:00:00`);
      const diff = (today - date) / 86400000;
      return diff >= 0 && diff <= Number(filter);
    });
  }, [filter, records]);
  return (
    <Page title="History">
      <Card title="Filters" symbol="Filter">
        <View style={styles.row}>
          {[
            ['7', 'Last 7 days'],
            ['30', 'Last 30 days'],
            ['all', 'All'],
          ].map(([value, label]) => (
            <TouchableOpacity key={value} style={[styles.chip, { backgroundColor: filter === value ? theme.accent : theme.panelSoft, borderColor: filter === value ? theme.accent : theme.border }]} onPress={() => setFilter(value)}>
              <Text style={[styles.chipText, { color: filter === value ? '#0B1020' : theme.textStrong }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>
      <Card title="Attendance" symbol="History">
        {filtered.length ? filtered.map((record) => (
          <View key={record.id} style={[styles.historyRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{formatDate(record.date)}</Text>
            <Data label="Check-in" value={formatTime(record.checkIn)} />
            <Data label="Check-out" value={formatTime(record.checkOut)} />
            <Data label="Total Hours" value={workingHoursText(record)} />
            <Data label="Location" value={record.checkInLocation ? 'Location saved' : 'Pending'} />
            {record.checkInLocation ? locationDetailRows(record.checkInLocation).map(([label, value]) => <Data key={label} label={label} value={value} />) : null}
            {record.checkInLocation ? <Button title="Open in Google Maps" onPress={() => openMap(record.checkInLocation)} secondary /> : null}
          </View>
        )) : <EmptyState text="No attendance history yet" />}
      </Card>
    </Page>
  );
}

function Profile({ employee, onUpdate }) {
  const theme = useTheme();
  const savedProfileImage = getUserProfileImage(employee.id) || employee.profilePicture || '';
  const [profile, setProfile] = useState({
    name: employee.name || '',
    phone: employee.phone || '',
    addressLine: employee.addressLine || employee.address || '',
    city: employee.city || '',
    state: employee.state || '',
    postalCode: employee.postalCode || '',
    country: employee.country || '',
    profilePicture: savedProfileImage,
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [profileMessage, setProfileMessage] = useState(null);
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(null);
  const [confirmDeletePicture, setConfirmDeletePicture] = useState(false);
  const [previewPicture, setPreviewPicture] = useState(false);
  function setProfileValue(key, value) {
    setProfile((current) => ({ ...current, [key]: value }));
  }
  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setProfileMessage({ type: 'error', text: 'Please allow photo access.' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, base64: true });
    if (!result.canceled) {
      const asset = result.assets[0];
      const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      saveUserProfileImage(employee.id, uri);
      setProfileValue('profilePicture', uri);
      onUpdate({ employeeId: employee.id, profilePicture: uri });
      setProfileMessage({ type: 'info', text: 'Profile picture updated.' });
      setSuccess({ title: 'Picture uploaded', message: 'Your profile picture was updated everywhere.' });
    }
  }
  function saveProfile() {
    if (!profile.name.trim()) {
      setProfileMessage({ type: 'error', text: 'Full name is required.' });
      return;
    }
    if (!profile.phone.trim()) {
      setProfileMessage({ type: 'error', text: 'Phone number is required.' });
      return;
    }
    if (!profile.addressLine.trim()) {
      setProfileMessage({ type: 'error', text: 'Address line is required.' });
      return;
    }
    setSaving(true);
    onUpdate({
      employeeId: employee.id,
      fullName: profile.name.trim(),
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      addressLine: profile.addressLine.trim(),
      address: profile.addressLine.trim(),
      city: profile.city.trim(),
      state: profile.state.trim(),
      postalCode: profile.postalCode.trim(),
      country: profile.country.trim(),
      profilePicture: profile.profilePicture,
    });
    setTimeout(() => {
      setSaving(false);
      setProfileMessage({ type: 'info', text: 'Profile updated successfully.' });
      setSuccess({ title: 'Profile updated', message: 'Profile updated successfully.' });
    }, 250);
  }
  function changePassword() {
    if (!passwords.current) {
      setPasswordMessage({ type: 'error', text: 'Current password is required.' });
      return;
    }
    if (!passwords.next) {
      setPasswordMessage({ type: 'error', text: 'New password is required.' });
      return;
    }
    if (!passwords.confirm) {
      setPasswordMessage({ type: 'error', text: 'Confirm password is required.' });
      return;
    }
    if (passwords.current !== employee.password) {
      setPasswordMessage({ type: 'error', text: 'Current password is incorrect.' });
      return;
    }
    if (passwords.next.length < 8) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordMessage({ type: 'error', text: 'New password and confirm password must match.' });
      return;
    }
    onUpdate({ password: passwords.next });
    setPasswords({ current: '', next: '', confirm: '' });
    setPasswordMessage({ type: 'info', text: 'Password changed successfully.' });
    setSuccess({ title: 'Password changed', message: 'Your password was updated successfully.' });
  }
  function deletePicture() {
    deleteUserProfileImage(employee.id);
    setProfileValue('profilePicture', '');
    onUpdate({ employeeId: employee.id, profilePicture: '' });
    setConfirmDeletePicture(false);
    setProfileMessage({ type: 'info', text: 'Profile picture removed.' });
  }
  const previewEmployee = { ...employee, name: profile.name || employee.name, profilePicture: profile.profilePicture };
  return (
    <Page title="Profile">
      <Card title="Profile Info" symbol="Profile">
        <View style={styles.profileHero}>
          <ProfileMark employee={previewEmployee} large />
          <Text style={[styles.welcomeName, { color: theme.textStrong }]}>{profile.name || employee.name}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{employee.id} | {employee.department}</Text>
        </View>
        <Field label="Full Name" value={profile.name} onChangeText={(name) => setProfileValue('name', name)} />
        <Data label="Employee ID" value={employee.id} />
        <Data label="Email" value={employee.email} />
        <Field label="Phone" value={profile.phone} onChangeText={(phone) => setProfileValue('phone', phone)} />
        <Data label="Department" value={employee.department} />
        <Data label="Role" value={employee.role || 'Employee'} />
      </Card>

      <Card title="Contact & Address" symbol="Location">
        <Field label="Address line" value={profile.addressLine} onChangeText={(addressLine) => setProfileValue('addressLine', addressLine)} />
        <View style={styles.formGrid}>
          <Field label="City" value={profile.city} onChangeText={(city) => setProfileValue('city', city)} />
          <Field label="State" value={profile.state} onChangeText={(state) => setProfileValue('state', state)} />
        </View>
        <View style={styles.formGrid}>
          <Field label="Postal Code" value={profile.postalCode} onChangeText={(postalCode) => setProfileValue('postalCode', postalCode)} />
          <Field label="Country" value={profile.country} onChangeText={(country) => setProfileValue('country', country)} />
        </View>
      </Card>

      <Card title="Profile Picture" symbol="User">
        <View style={styles.profileHero}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => profile.profilePicture && setPreviewPicture(true)}>
            <ProfileMark employee={previewEmployee} large />
          </TouchableOpacity>
          <Text style={[styles.muted, { color: theme.muted }]}>{profile.profilePicture ? 'Picture selected' : 'No profile picture selected'}</Text>
        </View>
        <View style={styles.row}>
          <Button title={profile.profilePicture ? 'Replace Picture' : 'Choose Picture'} onPress={pickImage} secondary />
          {profile.profilePicture ? <Button title="Preview Picture" onPress={() => setPreviewPicture(true)} secondary /> : null}
          {profile.profilePicture ? <Button title="Delete Picture" onPress={() => setConfirmDeletePicture(true)} secondary /> : null}
        </View>
      </Card>

      {profileMessage ? <AlertText type={profileMessage.type} text={profileMessage.text} /> : null}
      {saving ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
      <Button title={saving ? 'Saving...' : 'Save Profile'} onPress={saveProfile} disabled={saving} />

      <Card title="Change Password" symbol="Gear">
        <Field label="Current password" value={passwords.current} onChangeText={(current) => setPasswords((item) => ({ ...item, current }))} secureTextEntry />
        <Field label="New password" value={passwords.next} onChangeText={(next) => setPasswords((item) => ({ ...item, next }))} secureTextEntry />
        <Field label="Confirm password" value={passwords.confirm} onChangeText={(confirm) => setPasswords((item) => ({ ...item, confirm }))} secureTextEntry />
        {passwordMessage ? <AlertText type={passwordMessage.type} text={passwordMessage.text} /> : null}
        <Button title="Change Password" onPress={changePassword} />
      </Card>
      <ActionConfirmModal
        visible={confirmDeletePicture}
        title="Delete profile picture?"
        message="Your picture will be removed after you save the profile."
        confirmText="Delete Picture"
        danger
        onCancel={() => setConfirmDeletePicture(false)}
        onConfirm={deletePicture}
      />
      <Modal transparent visible={previewPicture} animationType="fade" onRequestClose={() => setPreviewPicture(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.previewCard, { backgroundColor: theme.panel, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>Profile Picture</Text>
            {profile.profilePicture ? <Image source={{ uri: profile.profilePicture }} style={styles.previewImage} /> : <EmptyState text="No picture selected." />}
            <Button title="Close" onPress={() => setPreviewPicture(false)} secondary />
          </View>
        </View>
      </Modal>
      <SuccessPopup visible={Boolean(success)} title={success?.title} message={success?.message} onClose={() => setSuccess(null)} />
    </Page>
  );
}

function RoleShell({ active, role, user, state, onNavigate, onLogout, onLeaveStatus, onNotificationAction, onUpdateSettings, onUpdateState }) {
  const navItems = role === 'hr' ? hrNavItems : adminNavItems;
  const safeActive = navItems.some(([id]) => id === active) ? active : 'dashboard';
  const pendingLeaves = state.leaves.filter((leave) => leave.status === 'Pending');
  const approve = (id) => onLeaveStatus(id, 'Approved');
  const reject = (id) => onLeaveStatus(id, 'Rejected');
  const roleSettingsUser = {
    ...user,
    department: role === 'hr' ? 'Human Resources' : 'Administration',
  };

  return (
    <Shell
      active={safeActive}
      employee={roleSettingsUser}
      state={state}
      navItems={navItems}
      onNavigate={onNavigate}
      onLogout={onLogout}
      onNotificationAction={onNotificationAction}
      onThemeToggle={() => onUpdateSettings({ theme: state.settings?.theme === 'dark' ? 'light' : 'dark' })}
    >
      {role === 'hr' && safeActive === 'dashboard' ? <HrDashboard state={state} onNavigate={onNavigate} /> : null}
      {role === 'hr' && safeActive === 'requests' ? <LeaveRequests leaves={state.leaves} onApprove={approve} onReject={reject} /> : null}
      {role === 'hr' && safeActive === 'attendanceAll' ? <AllAttendance state={state} /> : null}
      {role === 'hr' && safeActive === 'employees' ? <EmployeeDirectory employees={state.employees} /> : null}
      {role === 'hr' && safeActive === 'notifications' ? <Notifications notifications={state.notifications || []} onAction={onNotificationAction} /> : null}
      {role === 'hr' && safeActive === 'settings' ? <Settings employee={roleSettingsUser} settings={state.settings} onUpdate={onUpdateSettings} /> : null}

      {role === 'admin' && safeActive === 'dashboard' ? <AdminDashboard state={state} onNavigate={onNavigate} pendingLeaves={pendingLeaves.length} /> : null}
      {role === 'admin' && safeActive === 'users' ? <AllUsers state={state} /> : null}
      {role === 'admin' && safeActive === 'employees' ? <ManageEmployees employees={state.employees} onUpdateState={onUpdateState} /> : null}
      {role === 'admin' && safeActive === 'hrUsers' ? <ManageHrUsers hrUsers={state.hrUsers} onUpdateState={onUpdateState} /> : null}
      {role === 'admin' && safeActive === 'reports' ? <Reports state={state} /> : null}
      {role === 'admin' && safeActive === 'notifications' ? <Notifications notifications={state.notifications || []} onAction={onNotificationAction} /> : null}
      {role === 'admin' && safeActive === 'settings' ? <Settings employee={roleSettingsUser} settings={state.settings} onUpdate={onUpdateSettings} /> : null}
    </Shell>
  );
}

function HrDashboard({ state, onNavigate }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 4 : width >= 720 ? 2 : 1;
  const pending = state.leaves.filter((leave) => leave.status === 'Pending').length;
  const today = todayKey();
  const present = state.attendance.filter((record) => record.date === today && record.checkIn).length;
  const onLeave = state.leaves.filter((leave) => leave.status === 'Approved' && leave.fromDate <= today && leave.toDate >= today).length;
  const late = state.attendance.filter((record) => record.date === today && record.checkIn > '09:30').length;
  return (
    <Page title="HR Dashboard">
      <View style={styles.grid}>
        <Stat columns={columns} symbol="Leave" label="Pending Leave Requests" value={pending} />
        <Stat columns={columns} symbol="Present" label="Employees Present Today" value={present} />
        <Stat columns={columns} symbol="Leave" label="Employees On Leave" value={onLeave} />
        <Stat columns={columns} symbol="Time" label="Late Check-ins" value={late} />
      </View>
      <Card title="Work Queue" symbol="Leave">
        <View style={styles.row}>
          <Button title="Review Leaves" onPress={() => onNavigate('requests')} />
          <Button title="View Attendance" onPress={() => onNavigate('attendanceAll')} secondary />
        </View>
      </Card>
      <LeaveRequests leaves={state.leaves.slice(0, 5)} compact />
    </Page>
  );
}

function AdminDashboard({ state, onNavigate, pendingLeaves }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 4 : width >= 720 ? 2 : 1;
  const departments = new Set(state.employees.map((item) => item.department)).size;
  return (
    <Page title="Admin Dashboard">
      <View style={styles.grid}>
        <Stat columns={columns} symbol="Users" label="All Users" value={state.employees.length + state.hrUsers.length + 1} />
        <Stat columns={columns} symbol="Employees" label="Employees" value={state.employees.length} />
        <Stat columns={columns} symbol="HR" label="HR Users" value={state.hrUsers.length} />
        <Stat columns={columns} symbol="Teams" label="Departments" value={departments} />
      </View>
      <Card title="Admin Actions" symbol="Gear">
        <View style={styles.row}>
          <Button title="Manage Employees" onPress={() => onNavigate('employees')} />
          <Button title="Manage HR" onPress={() => onNavigate('hrUsers')} secondary />
          <Button title="View Reports" onPress={() => onNavigate('reports')} secondary />
        </View>
      </Card>
      <Card title="Operations Snapshot" symbol="Reports">
        <Data label="Pending Leave Requests" value={pendingLeaves} />
        <Data label="Attendance Records" value={state.attendance.length} />
        <Data label="Notifications" value={(state.notifications || []).length} />
      </Card>
    </Page>
  );
}

function LeaveRequests({ leaves, onApprove, onReject, compact }) {
  const theme = useTheme();
  const [decision, setDecision] = useState(null);
  const [loadingId, setLoadingId] = useState('');
  const [success, setSuccess] = useState(null);
  function confirmDecision() {
    if (!decision) return;
    setLoadingId(decision.leave.id);
    setTimeout(() => {
      if (decision.status === 'Approved') onApprove?.(decision.leave.id);
      if (decision.status === 'Rejected') onReject?.(decision.leave.id);
      setSuccess({
        title: `Leave ${decision.status.toLowerCase()}`,
        message: `${decision.leave.employeeName}'s request was ${decision.status.toLowerCase()}.`,
      });
      setLoadingId('');
      setDecision(null);
    }, 250);
  }
  return (
    <PageOrCard compact={compact} title="Leave Requests" symbol="Leave">
      {leaves.length ? leaves.map((leave) => (
        <View key={leave.id} style={[styles.historyRow, { borderBottomColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <View style={styles.fill}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{leave.employeeName}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{leave.employeeId} | {getLeaveType(leave)} | {leave.days} day(s)</Text>
            </View>
            <StatusPill status={leave.status} />
          </View>
          <Text style={[styles.muted, { color: theme.muted }]}>{formatDate(leave.fromDate)} to {formatDate(leave.toDate)}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{leave.reason}</Text>
          {leave.status === 'Pending' && onApprove && onReject ? (
            <View style={styles.row}>
              {loadingId === leave.id ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
              <Button title={loadingId === leave.id ? 'Approving...' : 'Approve'} onPress={() => setDecision({ leave, status: 'Approved' })} disabled={loadingId === leave.id} />
              <Button title={loadingId === leave.id ? 'Rejecting...' : 'Reject'} onPress={() => setDecision({ leave, status: 'Rejected' })} disabled={loadingId === leave.id} secondary />
            </View>
          ) : null}
        </View>
      )) : <EmptyState text="No leave requests yet." />}
      <ActionConfirmModal
        visible={Boolean(decision)}
        title={`${decision?.status || 'Update'} leave request?`}
        message={decision ? `${decision.status} ${decision.leave.employeeName}'s ${getLeaveType(decision.leave)} leave from ${formatDate(decision.leave.fromDate)} to ${formatDate(decision.leave.toDate)}.` : ''}
        confirmText={decision?.status || 'Confirm'}
        danger={decision?.status === 'Rejected'}
        loading={Boolean(loadingId)}
        onCancel={() => setDecision(null)}
        onConfirm={confirmDecision}
      />
      <SuccessPopup visible={Boolean(success)} title={success?.title} message={success?.message} onClose={() => setSuccess(null)} />
    </PageOrCard>
  );
}

function PageOrCard({ compact, title, symbol, children }) {
  if (compact) return <Card title={title} symbol={symbol}>{children}</Card>;
  return <Page title={title}><Card title="Requests" symbol={symbol}>{children}</Card></Page>;
}

function AllAttendance({ state }) {
  const theme = useTheme();
  return (
    <Page title="Attendance">
      <Card title="All Attendance Records" symbol="Time">
        {state.attendance.length ? state.attendance.map((record) => {
          const employee = state.employees.find((item) => item.email === record.employeeEmail);
          return (
            <View key={record.id} style={[styles.historyRow, { borderBottomColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{employee?.name || record.employeeEmail}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{formatDate(record.date)} | {formatTime(record.checkIn)} - {formatTime(record.checkOut)}</Text>
              <Data label="Total Hours" value={workingHoursText(record)} />
              <Data label="Location" value={record.checkInLocation ? locationText(record.checkInLocation) : 'No location captured yet'} />
              {record.checkInLocation ? locationDetailRows(record.checkInLocation).map(([label, value]) => <Data key={label} label={label} value={value} />) : null}
              {record.checkInLocation ? <Button title="View Google Maps" onPress={() => openMap(record.checkInLocation)} secondary /> : null}
            </View>
          );
        }) : <EmptyState text="No attendance history yet" />}
      </Card>
    </Page>
  );
}

function EmployeeDirectory({ employees }) {
  return (
    <Page title="Employees">
      <EmployeeListCard employees={employees} />
    </Page>
  );
}

function EmployeeListCard({ employees }) {
  const theme = useTheme();
  return (
    <Card title="Employee List" symbol="Employees">
      {employees.map((employee) => (
        <View key={employee.email} style={[styles.employeeRow, { borderBottomColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{employee.name}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{employee.id} | {employee.department}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{employee.email}</Text>
        </View>
      ))}
    </Card>
  );
}

function AllUsers({ state }) {
  return (
    <Page title="All Users">
      <Card title="Administrators" symbol="User">
        <Data label="Admin" value={ADMIN_EMAIL} />
      </Card>
      <Card title="HR Users" symbol="HR">
        {state.hrUsers.map((user) => <Data key={user.email} label={user.name} value={user.email} />)}
      </Card>
      <Card title="Employees" symbol="Employees">
        {state.employees.map((employee) => <Data key={employee.email} label={employee.name} value={employee.email} />)}
      </Card>
    </Page>
  );
}

function ManageEmployees({ employees, onUpdateState }) {
  const [form, setForm] = useState({ name: '', email: '', department: '', phone: '' });
  const [message, setMessage] = useState('');
  function addEmployee() {
    if (!form.name.trim() || !isEmail(form.email) || !form.department.trim()) {
      setMessage('Name, valid email, and department are required.');
      return;
    }
    onUpdateState((current) => ({
      ...current,
      employees: [
        ...current.employees,
        {
          id: nextEmployeeId(current.employees),
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: 'Password123',
          phone: form.phone.trim() || '+1 555 010 0000',
          department: form.department.trim(),
          companyCode: 'PFLOW',
          profilePicture: '',
          leaveBalance: baseLeaveBalance,
        },
      ],
    }));
    setForm({ name: '', email: '', department: '', phone: '' });
    setMessage('Employee added. Default password: Password123');
  }
  return (
    <Page title="Manage Employees">
      <Card title="Add Employee" symbol="User">
        <Field label="Full name" value={form.name} onChangeText={(name) => setForm((item) => ({ ...item, name }))} />
        <Field label="Email" value={form.email} onChangeText={(email) => setForm((item) => ({ ...item, email }))} />
        <Field label="Department" value={form.department} onChangeText={(department) => setForm((item) => ({ ...item, department }))} />
        <Field label="Phone" value={form.phone} onChangeText={(phone) => setForm((item) => ({ ...item, phone }))} />
        {message ? <AlertText type={message.includes('required') ? 'error' : 'info'} text={message} /> : null}
        <Button title="Add Employee" onPress={addEmployee} />
      </Card>
      <EmployeeListCard employees={employees} />
    </Page>
  );
}

function ManageHrUsers({ hrUsers, onUpdateState }) {
  const theme = useTheme();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [message, setMessage] = useState('');
  function addHr() {
    if (!form.name.trim() || !isEmail(form.email)) {
      setMessage('Name and valid email are required.');
      return;
    }
    onUpdateState((current) => ({
      ...current,
      hrUsers: [
        ...current.hrUsers,
        {
          id: `HR-${1001 + current.hrUsers.length}`,
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: HR_PASSWORD,
          phone: form.phone.trim() || '+1 555 010 1111',
          department: 'Human Resources',
        },
      ],
    }));
    setForm({ name: '', email: '', phone: '' });
    setMessage(`HR user added. Default password: ${HR_PASSWORD}`);
  }
  return (
    <Page title="Manage HR Users">
      <Card title="Add HR User" symbol="HR">
        <Field label="Full name" value={form.name} onChangeText={(name) => setForm((item) => ({ ...item, name }))} />
        <Field label="Email" value={form.email} onChangeText={(email) => setForm((item) => ({ ...item, email }))} />
        <Field label="Phone" value={form.phone} onChangeText={(phone) => setForm((item) => ({ ...item, phone }))} />
        {message ? <AlertText type={message.includes('required') ? 'error' : 'info'} text={message} /> : null}
        <Button title="Add HR User" onPress={addHr} />
      </Card>
      <Card title="HR Users" symbol="User">
        {hrUsers.map((user) => (
          <View key={user.email} style={[styles.employeeRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{user.name}</Text>
            <Text style={[styles.muted, { color: theme.muted }]}>{user.id} | {user.email}</Text>
          </View>
        ))}
      </Card>
    </Page>
  );
}

function Reports({ state }) {
  const approved = state.leaves.filter((leave) => leave.status === 'Approved').length;
  const rejected = state.leaves.filter((leave) => leave.status === 'Rejected').length;
  const pending = state.leaves.filter((leave) => leave.status === 'Pending').length;
  return (
    <Page title="Reports">
      <Card title="Leave Report" symbol="Reports">
        <Data label="Pending" value={pending} />
        <Data label="Approved" value={approved} />
        <Data label="Rejected" value={rejected} />
      </Card>
      <Card title="Attendance Report" symbol="Time">
        <Data label="Total Records" value={state.attendance.length} />
        <Data label="Completed Days" value={state.attendance.filter((record) => record.checkOut).length} />
        <Data label="Open Check-ins" value={state.attendance.filter((record) => record.checkIn && !record.checkOut).length} />
      </Card>
    </Page>
  );
}

function StatusPill({ status }) {
  const theme = useTheme();
  const color = status === 'Approved' ? theme.success : status === 'Rejected' ? theme.danger : theme.warning;
  return (
    <View style={[styles.statusPill, { backgroundColor: theme.panelSoft, borderColor: color }]}>
      <Text style={[styles.statusText, { color }]}>{status}</Text>
    </View>
  );
}

function AdminHome({ state, onLogout, onLeaveStatus, onNotificationAction }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 4 : width >= 720 ? 2 : 1;
  const today = todayKey();
  const present = state.attendance.filter((item) => item.date === today && item.checkIn).length;
  const departments = new Set(state.employees.map((item) => item.department)).size;
  const onLeave = state.leaves.filter((item) => item.status !== 'Rejected' && item.fromDate <= today && item.toDate >= today).length;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <AppHeader user={{ name: 'Admin', id: 'PeopleFlow' }} state={state} onLogout={() => setConfirmLogout(true)} onNotificationAction={onNotificationAction} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={[styles.bigTitle, { color: theme.textStrong }]}>Admin Dashboard</Text>
        <View style={styles.grid}>
          <Stat symbol="Employees" columns={columns} label="Total Employees" value={state.employees.length} />
          <Stat symbol="Present" columns={columns} label="Present Today" value={present} />
          <Stat symbol="Leave" columns={columns} label="Leave Requests" value={state.leaves.length} />
          <Stat symbol="Teams" columns={columns} label="Departments" value={departments} />
        </View>
        {message ? <AlertText type="info" text={message} /> : null}
        <Card title="Recent Attendance" symbol="Attendance">
          {state.attendance.length ? state.attendance.slice(0, 5).map((record) => {
            const employee = state.employees.find((item) => item.email === record.employeeEmail);
            return (
              <View key={record.id} style={[styles.historyRow, { borderBottomColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{employee?.name || 'Employee'}</Text>
                <Text style={[styles.muted, { color: theme.muted }]}>{formatDate(record.date)} | {formatTime(record.checkIn)} - {formatTime(record.checkOut)}</Text>
                <Text style={[styles.muted, { color: theme.muted }]}>{workingHoursText(record)}</Text>
              </View>
            );
          }) : <EmptyState text="No attendance history yet" />}
        </Card>
        <Card title="Recent Leave Requests" symbol="Leave">
          {state.leaves.length ? state.leaves.slice(0, 6).map((leave) => (
            <View key={leave.id} style={[styles.historyRow, { borderBottomColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{leave.employeeName}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{getLeaveType(leave)} | {formatDate(leave.fromDate)} to {formatDate(leave.toDate)}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{leave.status}</Text>
              {leave.status === 'Pending' ? (
                <View style={styles.row}>
                  <Button title="Approve" onPress={() => { onLeaveStatus(leave.id, 'Approved'); setMessage('Leave request approved.'); }} />
                  <Button title="Reject" onPress={() => { onLeaveStatus(leave.id, 'Rejected'); setMessage('Leave request rejected.'); }} secondary />
                </View>
              ) : null}
            </View>
          )) : <EmptyState text="No leave requests yet" />}
        </Card>
        <Card title="Employees" symbol="Employees">
          {state.employees.map((employee) => (
            <View key={employee.email} style={[styles.employeeRow, { borderBottomColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{employee.name}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{employee.id} | {employee.department}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
      <ConfirmModal visible={confirmLogout} onCancel={() => setConfirmLogout(false)} onConfirm={onLogout} />
    </SafeAreaView>
  );
}

function Shell({ active, employee, state, navItems = employeeNavItems, onNavigate, onLogout, onNotificationAction, onThemeToggle, children }) {
  const theme = useTheme();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style="light" />
      <AppHeader
        user={employee}
        state={state}
        navItems={navItems}
        onNavigate={onNavigate}
        onLogout={() => setConfirmLogout(true)}
        onNotificationAction={onNotificationAction}
        onThemeToggle={onThemeToggle}
      />
      <View style={styles.shellBody}>
        {isDesktop ? <Sidebar active={active} navItems={navItems} onNavigate={onNavigate} /> : null}
        <View style={styles.shellMain}>
          {!isDesktop ? <MobileNav active={active} navItems={navItems} onNavigate={onNavigate} /> : null}
          {children}
        </View>
      </View>
      <ConfirmModal visible={confirmLogout} onCancel={() => setConfirmLogout(false)} onConfirm={onLogout} />
    </SafeAreaView>
  );
}

function AppHeader({ user, state, navItems = employeeNavItems, onNavigate, onLogout, onNotificationAction, onThemeToggle }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isCompact = width < 720;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const currentDate = new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const searchSuggestions = ['Search people, leave, attendance', 'Jump to today\'s check-in', 'Find leave requests', 'Open profile settings'];
  useEffect(() => {
    const timer = setInterval(() => setPlaceholderIndex((index) => (index + 1) % searchSuggestions.length), 2600);
    return () => clearInterval(timer);
  }, [searchSuggestions.length]);
  const notifications = state?.notifications || [];
  const unreadCount = notifications.filter((item) => !item.read).length;
  const searchResults = query.trim() ? buildSearchResults(query, state || {}, navItems) : [];
  return (
    <View style={[styles.fixedHeader, isCompact && styles.fixedHeaderMobile, { backgroundColor: theme.glass, borderBottomColor: theme.border, shadowColor: theme.shadow }]}>
      <Brand inline />
      {!isCompact ? (
        <View style={styles.headerCenter}>
          <View style={styles.liveTimePill}>
            <Clock3 size={14} color={theme.accent} strokeWidth={2.5} />
            <Text style={[styles.headerDate, { color: theme.text }]}>{currentDate} | {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
          <View style={[styles.searchBox, { backgroundColor: theme.panelSoft, borderColor: searchFocused ? theme.accent : theme.border }, searchFocused && styles.searchBoxFocused]}>
            <Search size={16} color={theme.accent} strokeWidth={2.5} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder={searchSuggestions[placeholderIndex]}
              placeholderTextColor={theme.subtle}
              value={query}
              onBlur={() => setSearchFocused(false)}
              onChangeText={setQuery}
              onFocus={() => setSearchFocused(true)}
            />
            <View style={[styles.commandPill, { backgroundColor: theme.glass, borderColor: theme.border }]}>
              <Command size={12} color={theme.muted} strokeWidth={2.5} />
              <Text style={[styles.commandText, { color: theme.muted }]}>Ctrl K</Text>
            </View>
            {query ? (
              <View style={[styles.searchResults, { backgroundColor: theme.panel, borderColor: theme.border, shadowColor: theme.shadow }]}>
                {searchResults.length ? searchResults.slice(0, 7).map((item) => (
                  <TouchableOpacity key={item.id} style={[styles.searchResult, { borderBottomColor: theme.border }]} onPress={() => { setQuery(''); if (item.screen && onNavigate) onNavigate(item.screen); }}>
                    <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{item.title}</Text>
                    <Text style={[styles.muted, { color: theme.muted }]}>{item.detail}</Text>
                  </TouchableOpacity>
                )) : <Text style={styles.emptyText}>No results</Text>}
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
      <View style={[styles.headerProfile, isCompact && styles.headerProfileMobile]}>
        <AnimatedPressable style={[styles.bellButton, isCompact && styles.bellButtonMobile, { backgroundColor: theme.glass, borderColor: theme.border }]} activeOpacity={0.8} onPress={onThemeToggle}>
          <Moon size={isCompact ? 16 : 18} color={theme.accent} strokeWidth={2.6} />
        </AnimatedPressable>
        <AnimatedPressable style={[styles.bellButton, isCompact && styles.bellButtonMobile, { backgroundColor: theme.glass, borderColor: theme.border }]} activeOpacity={0.8} onPress={() => setDrawerOpen(true)}>
          <Bell size={isCompact ? 16 : 18} color={theme.accent} strokeWidth={2.6} />
          {unreadCount ? <Animated.View style={styles.unreadDot} /> : null}
        </AnimatedPressable>
        <AnimatedPressable style={[styles.logoutButton, isCompact && styles.logoutButtonMobile, { backgroundColor: theme.glass, borderColor: theme.border }]} onPress={onLogout}>
          <LogOut size={14} color={theme.accent} strokeWidth={2.6} />
          {!isCompact ? <Text style={[styles.logoutText, { color: theme.accent }]}>Logout</Text> : null}
        </AnimatedPressable>
      </View>
      <NotificationDrawer
        visible={drawerOpen}
        notifications={notifications}
        onClose={() => setDrawerOpen(false)}
        onAction={onNotificationAction}
      />
    </View>
  );
}

function Sidebar({ active, navItems = employeeNavItems, onNavigate }) {
  const theme = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <LinearGradient colors={theme.gradient} style={[styles.sidebar, collapsed && styles.sidebarCollapsed, { borderRightColor: theme.border, backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sidebarScroll}>
        <TouchableOpacity activeOpacity={0.82} style={[styles.sidebarToggle, { backgroundColor: theme.panelSoft, borderColor: theme.border }]} onPress={() => setCollapsed((value) => !value)}>
          <ChevronDown size={16} color={theme.accent} strokeWidth={2.6} style={collapsed ? styles.sidebarToggleIconCollapsed : styles.sidebarToggleIcon} />
          {!collapsed ? <Text style={[styles.sidebarToggleText, { color: theme.muted }]}>Collapse</Text> : null}
        </TouchableOpacity>
        <View style={styles.sidebarNavList}>
          {navItems.map(([id, label, icon], index) => (
            <AnimatedPressable key={id} delay={index * 35} style={[styles.sideItem, collapsed && styles.sideItemCollapsed, { borderColor: active === id ? theme.accent : 'transparent' }]} onPress={() => onNavigate(id)} activeOpacity={0.82}>
              {active === id ? <LinearGradient colors={[theme.accent, theme.secondary]} style={styles.sideItemGradient} /> : null}
              {active === id ? <View style={styles.sideActiveRail} /> : null}
              <MenuIcon name={icon} active={active === id} />
              {!collapsed ? <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.sideText, { color: active === id ? '#0B1020' : theme.text }]}>{label}</Text> : null}
            </AnimatedPressable>
          ))}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

function MobileNav({ active, navItems = employeeNavItems, onNavigate }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isPhone = width < 600;
  const items = isPhone ? navItems.slice(0, 5) : navItems;
  const content = items.map(([id, label, icon]) => (
    <AnimatedPressable key={id} style={[styles.navItem, isPhone && styles.mobileTabItem, isPhone && styles.mobileTabItemPhone, { backgroundColor: active === id ? theme.accent : theme.panelSoft, borderColor: active === id ? theme.accent : theme.border }]} onPress={() => onNavigate(id)}>
      <MenuIcon name={icon} active={active === id} small />
      <Text numberOfLines={1} style={[styles.navText, { color: active === id ? '#0B1020' : theme.text }]}>{label}</Text>
    </AnimatedPressable>
  ));
  return <View style={[styles.mobileNav, isPhone && styles.mobileNavPhone, styles.mobileNavGrid, { backgroundColor: theme.background }]}>{content}</View>;
}

function Screen({ children }) {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Page({ title, hideTitle, children }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={[styles.page, isMobile && styles.pageMobile]} keyboardShouldPersistTaps="handled">
      <View style={[styles.pageGlow, styles.pageGlowOne, { backgroundColor: theme.accent }]} />
      <View style={[styles.pageGlow, styles.pageGlowTwo, { backgroundColor: theme.secondary }]} />
      {!hideTitle ? <Text style={[styles.bigTitle, { color: theme.textStrong }]}>{title}</Text> : null}
      {children}
    </ScrollView>
  );
}

function Auth({ title, onBack, children }) {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === 'light' ? 'dark' : 'light'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
          <View style={styles.authSplit}>
            <LinearGradient colors={theme.heroGradient} style={styles.authIllustration}>
              <View style={[styles.authGlow, styles.authGlowOne]} />
              <View style={[styles.authGlow, styles.authGlowTwo]} />
              <View style={styles.authHeroCenter}>
                <Brand authHero />
                <AuthHeadlineCarousel />
              </View>
            </LinearGradient>
            <AnimatedPanel style={[styles.authCard, { backgroundColor: theme.glass, borderColor: theme.borderStrong, shadowColor: theme.shadow }]}>
              <TouchableOpacity onPress={onBack}><Text style={[styles.link, { color: theme.accent }]}>Back</Text></TouchableOpacity>
              <Text style={[styles.bigTitle, { color: theme.textStrong }]}>{title}</Text>
              {children}
              <View style={styles.socialRow}>
                <TouchableOpacity activeOpacity={0.82} style={[styles.socialButton, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
                  <Text style={[styles.socialText, { color: theme.textStrong }]}>Google</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.82} style={[styles.socialButton, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
                  <Text style={[styles.socialText, { color: theme.textStrong }]}>Microsoft</Text>
                </TouchableOpacity>
              </View>
            </AnimatedPanel>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const authHeadlineMessages = [
  'Manage attendance and leave with ease.',
  'Your workplace, organized.',
  'Attendance made effortless.',
  'Start your workday with confidence.',
  'Track attendance, leave, and approvals.',
  'Smart attendance for modern teams.',
  'PeopleFlow keeps work simple.',
  'One workspace for attendance and leave.',
];

function AuthHeadlineCarousel() {
  const theme = useTheme();
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timer = setInterval(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 320,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(slide, {
          toValue: -8,
          duration: 320,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIndex((current) => (current + 1) % authHeadlineMessages.length);
        slide.setValue(8);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 320,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(slide, {
            toValue: 0,
            duration: 320,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [opacity, slide]);
  return (
    <Animated.Text numberOfLines={3} ellipsizeMode="tail" style={[styles.authHeadline, { color: theme.textStrong, opacity, transform: [{ translateY: slide }] }]}>
      {authHeadlineMessages[index]}
    </Animated.Text>
  );
}

function Brand({ inline = false, authHero = false }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  return (
    <View style={[styles.brand, authHero && styles.brandAuthHero, inline && styles.brandInline, inline && isMobile && styles.brandInlineMobile]}>
      <LinearGradient colors={['#5CE1E6', '#8B5CF6']} style={[styles.brandMark, inline && isMobile && styles.brandMarkMobile]}>
        <Sparkles size={inline && isMobile ? 16 : 20} color="#090E1A" strokeWidth={2.8} />
      </LinearGradient>
      <View>
        <Text numberOfLines={1} style={[styles.brandTitle, inline && isMobile && styles.brandTitleMobile, { color: theme.textStrong }]}>PeopleFlow</Text>
        <Text numberOfLines={1} style={[styles.brandSub, inline && isMobile && styles.brandSubMobile, { color: theme.accent }]}>Attendance & Leave</Text>
      </View>
    </View>
  );
}

function Field({ label, error, ...props }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={theme.subtle}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        style={[styles.input, { backgroundColor: theme.input, borderColor: focused ? theme.accent : theme.border, color: theme.text }, props.multiline && styles.inputTall, error && styles.inputError]}
        autoCapitalize="none"
      />
      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
    </View>
  );
}

function Button({ title, secondary, disabled, fullWidth, onPress }) {
  const theme = useTheme();
  const iconName = title.includes('Check In') ? 'Check' : title.includes('Check Out') ? 'Time' : title.includes('Leave') ? 'Leave' : title.includes('Profile') ? 'User' : title.includes('Delete') || title.includes('Reject') ? 'Alert' : title.includes('Close') ? 'Close' : 'Sparkles';
  const content = (
    <>
      <MenuIcon name={iconName} small active={!secondary} />
      <Text style={[styles.buttonText, secondary && { color: theme.accent }]}>{title}</Text>
    </>
  );
  return (
    <AnimatedPressable disabled={disabled} activeOpacity={0.85} style={[styles.button, fullWidth && styles.buttonFullWidth, secondary && { backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderStrong, flexDirection: 'row', gap: 9, paddingHorizontal: 16 }]} onPress={onPress}>
      {secondary ? content : (
        <LinearGradient colors={[theme.accent, theme.secondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.buttonGradient}>
          {content}
        </LinearGradient>
      )}
    </AnimatedPressable>
  );
}

function Card({ title, symbol, compact, premium, tone = 'profile', style, children }) {
  const theme = useTheme();
  return (
    <AnimatedPanel style={[compact && styles.compactCard, style]}>
    <LinearGradient
      colors={premium ? [theme.panelElevated, theme.panel] : [theme.panel, theme.panelSoft]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, premium && styles.premiumCard, { backgroundColor: theme.panel, borderColor: 'transparent', shadowColor: theme.mode === 'dark' ? '#000000' : theme.shadow }]}
    >
      {premium ? <View style={[styles.cardShine, { backgroundColor: theme.status[tone] || theme.accent }]} /> : null}
      <View style={styles.cardHeader}>
        {symbol ? <IconBadge label={symbol} /> : null}
        <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>{title}</Text>
      </View>
      {children}
    </LinearGradient>
    </AnimatedPanel>
  );
}

function SectionCard({ title, symbol, tone = 'profile', style, contentStyle, children }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const accent = theme.status[tone] || theme.accent;
  return (
    <AnimatedPanel style={[styles.sectionCardShell, isMobile && styles.sectionCardShellMobile, style]}>
      <View style={[styles.sectionCard, { backgroundColor: theme.panel, shadowColor: theme.mode === 'dark' ? '#000000' : theme.shadow }]}>
        <View style={styles.sectionCardHeader}>
          <View style={[styles.sectionCardIcon, { backgroundColor: `${accent}22` }]}>
            <MenuIcon name={symbol} small active />
          </View>
          <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.sectionCardTitle, { color: theme.textStrong }]}>{title}</Text>
        </View>
        <View style={[styles.sectionCardBody, contentStyle]}>{children}</View>
      </View>
    </AnimatedPanel>
  );
}

function MetricCard({ title, value, subtitle, badge, symbol, tone = 'profile', width, minWidth, onPress }) {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const isMobile = screenWidth < 768;
  const accent = theme.status[tone] || theme.accent;
  const content = (
    <View style={[styles.metricCard, { backgroundColor: theme.panel, shadowColor: theme.mode === 'dark' ? '#000000' : theme.shadow }]}>
      <View style={styles.metricCardTop}>
        <View style={[styles.metricIcon, { backgroundColor: `${accent}24` }]}>
          <MenuIcon name={symbol} small active />
        </View>
        {badge ? (
          <View style={[styles.metricBadge, { backgroundColor: `${accent}18` }]}>
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.metricBadgeText, { color: accent }]}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.metricTextWrap}>
        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.metricTitle, { color: theme.muted }]}>{title}</Text>
        <AnimatedMetricValue value={value} style={[styles.metricValue, { color: theme.textStrong }]} />
        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.metricSubtitle, { color: theme.muted }]}>{subtitle}</Text>
      </View>
    </View>
  );
  const shellStyle = [styles.metricCardShell, isMobile && styles.metricCardShellMobile, { width, minWidth: minWidth || 0 }];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.86} style={shellStyle} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={shellStyle}>{content}</View>;
}

function QuickActionButton({ label, subtitle, symbol, tone = 'profile', width, minWidth, delay, onPress }) {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const isMobile = screenWidth < 768;
  const accent = theme.status[tone] || theme.accent;
  return (
    <AnimatedPressable delay={delay} activeOpacity={0.86} style={[styles.quickActionButton, isMobile && styles.quickActionButtonMobile, { width, minWidth: minWidth || 0, backgroundColor: theme.panelSoft, shadowColor: theme.mode === 'dark' ? '#000000' : theme.shadow }]} onPress={onPress}>
      <View style={[styles.quickActionIcon, { backgroundColor: `${accent}22` }]}>
        <MenuIcon name={symbol} active />
      </View>
      <View style={styles.quickActionTextWrap}>
        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.quickActionLabel, { color: theme.textStrong }]}>{label}</Text>
        <Text numberOfLines={2} ellipsizeMode="tail" style={[styles.quickActionSubtitle, { color: theme.muted }]}>{subtitle}</Text>
      </View>
    </AnimatedPressable>
  );
}

function AttendanceChart({ records }) {
  const theme = useTheme();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const days = records.slice(0, 7).reverse();
  const chartDays = days.length ? days : [{ id: 'empty', date: todayKey(), checkIn: '', checkOut: '' }];
  const palette = [theme.green, theme.cyan, theme.blue, theme.purple, theme.orange, theme.pink, theme.success];
  const selected = chartDays[selectedIndex] || chartDays[0];
  return (
    <>
    <View style={styles.chartToolbar}>
      <Text style={[styles.muted, { color: theme.muted }]}>Weekly view</Text>
      <View style={[styles.weeklyPill, { borderColor: theme.borderStrong }]}><Text style={[styles.heroBadgeSoftText, { color: theme.accent }]}>{formatDate(selected?.date)} | {workingHoursText(selected)}</Text></View>
    </View>
    <View style={styles.chartWrap}>
      {chartDays.map((record, index) => {
        const height = record.checkOut ? 82 : record.checkIn ? 54 : 24;
        return (
          <TouchableOpacity key={record.id || index} activeOpacity={0.82} style={styles.chartBarWrap} onPress={() => setSelectedIndex(index)}>
            <LinearGradient colors={[palette[index % palette.length], theme.panelSoft]} style={[styles.chartBar, selectedIndex === index && styles.chartBarActive, { height }]} />
            <Text style={[styles.chartLabel, { color: theme.muted }]}>{record.date ? formatDate(record.date).slice(0, 6) : '-'}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
    <View style={styles.legendRow}>
      <Legend label="Checked in" style={{ backgroundColor: theme.green }} />
      <Legend label="Completed" style={{ backgroundColor: theme.cyan }} />
    </View>
    </>
  );
}

function LeaveDonut({ balance }) {
  const theme = useTheme();
  const total = Object.values(balance).reduce((sum, value) => sum + value, 0);
  return (
    <View style={styles.donutRow}>
      <LinearGradient colors={[theme.purple, theme.cyan, theme.panelSoft]} style={styles.donut}>
        <View style={[styles.donutCore, { backgroundColor: theme.panel }]}>
          <Text style={[styles.donutValue, { color: theme.textStrong }]}>{total}</Text>
          <Text style={[styles.donutLabel, { color: theme.muted }]}>days</Text>
        </View>
      </LinearGradient>
      <View style={styles.fill}>
        {leaveTypes.map((type, index) => (
          <View key={type} style={styles.leaveLegendRow}>
            <View style={[styles.calendarDot, { backgroundColor: [theme.purple, theme.cyan, theme.orange][index] }]} />
            <Data label={type} value={`${balance[type]} days`} />
          </View>
        ))}
      </View>
    </View>
  );
}

function CalendarView({ records, leaves }) {
  const theme = useTheme();
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - index));
    const key = date.toISOString().slice(0, 10);
    const record = records.find((item) => item.date === key);
    const leave = leaves.find((item) => item.fromDate <= key && item.toDate >= key && item.status !== 'Rejected');
    const holiday = holidays.find((item) => item.date === key);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    return { key, day: date.getDate(), record, leave, holiday, weekend };
  });
  return (
    <Page title="Calendar">
      <Card title="Monthly Attendance" symbol="□">
        <View style={styles.calendarGrid}>
          {days.map((item) => {
            const tone = item.holiday ? styles.dotHoliday : item.leave ? styles.dotLeave : item.record ? styles.dotPresent : item.weekend ? styles.dotWeekend : styles.dotEmpty;
            return (
              <View key={item.key} style={[styles.calendarCell, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
                <Text style={[styles.calendarDay, { color: theme.textStrong }]}>{item.day}</Text>
                <View style={[styles.calendarDot, tone]} />
              </View>
            );
          })}
        </View>
        <View style={styles.legendRow}>
          <Legend label="Present" style={styles.dotPresent} />
          <Legend label="Leave" style={styles.dotLeave} />
          <Legend label="Holiday" style={styles.dotHoliday} />
          <Legend label="Weekend" style={styles.dotWeekend} />
        </View>
      </Card>
    </Page>
  );
}

function Notifications({ notifications, onAction }) {
  const theme = useTheme();
  return (
    <Page title="Notifications">
      <Card title="Updates" symbol="!">
        <View style={styles.row}>
          <Button title="Mark All as Read" onPress={() => onAction('markAll')} secondary />
          <Button title="Clear All" onPress={() => onAction('clear')} secondary />
        </View>
        {notifications.length ? notifications.map((note) => (
          <View key={note.id} style={[styles.notificationItem, { backgroundColor: theme.panelSoft, borderColor: !note.read ? theme.accent : theme.border }]}>
            <View style={styles.fill}>
              <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{note.title}</Text>
              <Text style={[styles.muted, { color: theme.muted }]}>{note.detail}</Text>
            </View>
            <TouchableOpacity style={[styles.deleteButton, { backgroundColor: theme.panel, borderColor: theme.danger }]} onPress={() => onAction('delete', note.id)}>
              <Text style={[styles.deleteText, { color: theme.danger }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        )) : <EmptyState text="No notifications yet" />}
      </Card>
    </Page>
  );
}

function Settings({ employee, settings, onUpdate, onUpdateProfile }) {
  const theme = useTheme();
  const safeEmployee = employee || {};
  const safeSettings = { ...defaultSettings, ...(settings || {}) };
  const saveSettings = typeof onUpdate === 'function' ? onUpdate : () => {};
  const canEditAccount = Boolean(onUpdateProfile && safeEmployee?.password);
  const [contact, setContact] = useState({
    name: safeEmployee.name || '',
    phone: safeEmployee.phone || '',
    emergencyContact: safeEmployee.emergencyContact || '',
    address: safeEmployee.address || '',
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [message, setMessage] = useState('');
  const regionalSettings = {
    language: safeSettings.language || 'English',
    timezone: safeSettings.timezone || 'America/Chicago',
    dateFormat: safeSettings.dateFormat || 'MMM DD, YYYY',
  };
  function setContactValue(key, value) {
    setContact((current) => ({ ...current, [key]: value }));
  }
  function saveContact() {
    if (!canEditAccount) return;
    if (!contact.name.trim() || !contact.phone.trim() || !contact.emergencyContact.trim() || !contact.address.trim()) {
      setMessage('Profile, contact, and address fields are required.');
      return;
    }
    onUpdateProfile({
      name: contact.name.trim(),
      phone: contact.phone.trim(),
      emergencyContact: contact.emergencyContact.trim(),
      address: contact.address.trim(),
    });
    setMessage('Contact details saved.');
  }
  function savePassword() {
    if (!canEditAccount) return;
    if (passwords.current !== safeEmployee.password) {
      setMessage('Current password is incorrect.');
      return;
    }
    if (passwords.next.length < 8) {
      setMessage('New password must be at least 8 characters.');
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setMessage('Passwords must match.');
      return;
    }
    onUpdateProfile({ password: passwords.next });
    setPasswords({ current: '', next: '', confirm: '' });
    setMessage('Password changed.');
  }
  return (
    <Page title="Settings">
      <Card title="Profile Info" symbol="Profile">
        <Data label="Name" value={safeEmployee.name || 'Not available'} />
        <Data label="Email" value={safeEmployee.email || 'Not available'} />
        <Data label="ID" value={safeEmployee.id || 'Not available'} />
        <Data label="Department" value={safeEmployee.department || 'Administration'} />
      </Card>
      <Card title="Contact & Address" symbol="User">
        {canEditAccount ? (
          <>
            <Field label="Full name" value={contact.name} onChangeText={(name) => setContactValue('name', name)} />
            <Field label="Phone number" value={contact.phone} onChangeText={(phone) => setContactValue('phone', phone)} />
            <Field label="Emergency Contact" value={contact.emergencyContact} onChangeText={(emergencyContact) => setContactValue('emergencyContact', emergencyContact)} />
            <Field label="Address" value={contact.address} onChangeText={(address) => setContactValue('address', address)} multiline />
            <Button title="Save Contact" onPress={saveContact} />
          </>
        ) : (
          <>
            <Data label="Phone" value={safeEmployee.phone || 'Not set'} />
            <Data label="Address" value={safeEmployee.address || 'Not set'} />
          </>
        )}
      </Card>
      <Card title="Change Password" symbol="Gear">
        {canEditAccount ? (
          <>
            <Field label="Current password" value={passwords.current} onChangeText={(current) => setPasswords((item) => ({ ...item, current }))} secureTextEntry />
            <Field label="New password" value={passwords.next} onChangeText={(next) => setPasswords((item) => ({ ...item, next }))} secureTextEntry />
            <Field label="Confirm password" value={passwords.confirm} onChangeText={(confirm) => setPasswords((item) => ({ ...item, confirm }))} secureTextEntry />
            <Button title="Change Password" onPress={savePassword} />
          </>
        ) : <EmptyState text="Password changes are available for employee accounts." />}
      </Card>
      {message ? <AlertText type={message.includes('required') || message.includes('incorrect') || message.includes('match') ? 'error' : 'info'} text={message} /> : null}
      <Card title="Theme" symbol="Theme">
        <View style={styles.themePreviewGrid}>
          {['dark', 'light'].map((mode) => (
            <TouchableOpacity key={mode} activeOpacity={0.86} style={[styles.themePreview, { borderColor: safeSettings.theme === mode ? theme.accent : theme.border, backgroundColor: mode === 'dark' ? '#0B1220' : '#F7FAFC' }]} onPress={() => saveSettings({ theme: mode })}>
              <View style={[styles.themePreviewTop, { backgroundColor: mode === 'dark' ? '#111827' : '#FFFFFF' }]} />
              <View style={[styles.themePreviewLine, { backgroundColor: mode === 'dark' ? '#5CE1E6' : '#0891B2' }]} />
              <Text style={[styles.cardTitle, { color: mode === 'dark' ? '#FFFFFF' : '#0F172A' }]}>{mode === 'dark' ? 'Dark premium' : 'Light clean'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <SegmentedControl
          value={safeSettings.theme}
          options={['dark', 'light']}
          labels={['Dark', 'Light']}
          onChange={(theme) => saveSettings({ theme })}
        />
      </Card>
      <Card title="Notifications" symbol="Bell">
        <ToggleRow label="Notifications" value={safeSettings.notifications} onChange={(notifications) => saveSettings({ notifications })} />
        <ToggleRow label="Email Notifications" value={safeSettings.emailNotifications} onChange={(emailNotifications) => saveSettings({ emailNotifications })} />
        <ToggleRow label="Push Notifications" value={safeSettings.pushNotifications} onChange={(pushNotifications) => saveSettings({ pushNotifications })} />
        <ToggleRow label="Sound" value={safeSettings.sound} onChange={(sound) => saveSettings({ sound })} />
      </Card>
      <Card title="Regional" symbol="World">
        <SelectRow label="Language" value={regionalSettings.language} options={['English', 'Spanish', 'French']} onChange={(language) => saveSettings({ language })} />
        <SelectRow label="Timezone" value={regionalSettings.timezone} options={['America/Chicago', 'America/New_York', 'America/Los_Angeles', 'UTC', 'Asia/Kolkata']} onChange={(timezone) => saveSettings({ timezone })} />
        <SelectRow label="Date Format" value={regionalSettings.dateFormat} options={['MMM DD, YYYY', 'DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY']} onChange={(dateFormat) => saveSettings({ dateFormat })} />
      </Card>
    </Page>
  );
}

function LegacySettings({ employee, settings, onUpdate }) {
  return (
    <Page title="Settings">
      <Card title="Account" symbol="⚙">
        <Data label="Name" value={employee.name} />
        <Data label="Email" value={employee.email} />
        <Data label="Department" value={employee.department} />
      </Card>
      <Card title="Theme" symbol="Theme">
        <SegmentedControl
          value={settings.theme}
          options={['dark', 'light']}
          labels={['Dark', 'Light']}
          onChange={(theme) => onUpdate({ theme })}
        />
      </Card>
      <Card title="Notifications" symbol="Bell">
        <ToggleRow label="Notifications" value={settings.notifications} onChange={(notifications) => onUpdate({ notifications })} />
        <ToggleRow label="Email Notifications" value={settings.emailNotifications} onChange={(emailNotifications) => onUpdate({ emailNotifications })} />
        <ToggleRow label="Push Notifications" value={settings.pushNotifications} onChange={(pushNotifications) => onUpdate({ pushNotifications })} />
        <ToggleRow label="Sound" value={settings.sound} onChange={(sound) => onUpdate({ sound })} />
      </Card>
      <Card title="Regional" symbol="World">
        <SelectRow label="Language" value={settings.language} options={['English', 'Spanish', 'French']} onChange={(language) => onUpdate({ language })} />
        <SelectRow label="Timezone" value={settings.timezone} options={['America/Chicago', 'America/New_York', 'Asia/Kolkata', 'UTC']} onChange={(timezone) => onUpdate({ timezone })} />
        <SelectRow label="Date Format" value={settings.dateFormat} options={['MMM DD, YYYY', 'DD MMM YYYY', 'YYYY-MM-DD']} onChange={(dateFormat) => onUpdate({ dateFormat })} />
      </Card>
    </Page>
  );
}

function Legend({ label, style }) {
  const theme = useTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.calendarDot, style]} />
      <Text style={[styles.muted, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

function SegmentedControl({ value, options, labels, onChange }) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.backgroundSoft, borderColor: theme.border }]}>
      {options.map((option, index) => (
        <TouchableOpacity key={option} style={[styles.segment, { backgroundColor: value === option ? theme.accent : theme.panel, borderColor: value === option ? theme.accent : theme.border }]} onPress={() => onChange(option)}>
          <Text style={[styles.segmentText, { color: value === option ? '#0B1020' : theme.text }]}>{labels[index]}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function DatePickerField({ label, value, minDate, error, onChange }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(value ? value.slice(0, 7) : monthKey(new Date()));
  const monthDate = new Date(`${visibleMonth}-01T12:00:00`);
  const monthLabel = monthDate.toLocaleDateString([], { month: 'long', year: 'numeric' });
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TouchableOpacity style={[styles.inputButton, { backgroundColor: theme.input, borderColor: error ? theme.danger : theme.border }, error && styles.inputError]} onPress={() => setOpen(true)} activeOpacity={0.82}>
        <Text style={[styles.inputButtonText, { color: value ? theme.textStrong : theme.subtle }]}>{value ? formatDate(value) : 'Select date'}</Text>
        <Text style={[styles.selectChevron, { color: theme.accent }]}>v</Text>
      </TouchableOpacity>
      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.calendarModal, { backgroundColor: theme.panel, borderColor: theme.border }]}>
            <View style={styles.drawerHeader}>
              <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}><Text style={[styles.link, { color: theme.accent }]}>Close</Text></TouchableOpacity>
            </View>
            <View style={styles.monthHeader}>
              <TouchableOpacity style={[styles.monthButton, { backgroundColor: theme.panelSoft, borderColor: theme.accent }]} onPress={() => setVisibleMonth((current) => shiftMonth(current, -1))}>
                <Text style={[styles.monthButtonText, { color: theme.accent }]}>Prev</Text>
              </TouchableOpacity>
              <Text style={[styles.monthTitle, { color: theme.textStrong }]}>{monthLabel}</Text>
              <TouchableOpacity style={[styles.monthButton, { backgroundColor: theme.panelSoft, borderColor: theme.accent }]} onPress={() => setVisibleMonth((current) => shiftMonth(current, 1))}>
                <Text style={[styles.monthButtonText, { color: theme.accent }]}>Next</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.weekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <Text key={day} style={[styles.weekLabel, { color: theme.muted }]}>{day}</Text>)}
            </View>
            <View style={styles.dateGrid}>
              {daysForMonth(visibleMonth).map((day) => {
                const disabled = day.empty || (minDate && day.value < minDate);
                const selected = day.value === value;
                return (
                  <TouchableOpacity
                    key={day.id}
                    disabled={disabled}
                    style={[styles.dateCell, { backgroundColor: selected ? theme.accent : theme.panelSoft, borderColor: selected ? theme.accent : theme.border }, disabled && styles.dateCellDisabled]}
                    onPress={() => {
                      onChange(day.value);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.dateCellText, { color: selected ? '#0B1020' : theme.textStrong }]}>{day.day || ''}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ToggleRow({ label, value, onChange }) {
  const theme = useTheme();
  return (
    <View style={[styles.settingRow, { borderBottomColor: theme.border }]}>
      <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{label}</Text>
      <TouchableOpacity style={[styles.toggle, { backgroundColor: value ? theme.accent : theme.backgroundSoft, borderColor: value ? theme.accent : theme.border }]} onPress={() => onChange(!value)} activeOpacity={0.82}>
        <View style={[styles.toggleKnob, { backgroundColor: value ? '#0B1020' : theme.subtle }, value && styles.toggleKnobOn]} />
      </TouchableOpacity>
    </View>
  );
}

function SelectRow({ label, value, options, onChange }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity style={[styles.settingRow, { borderBottomColor: theme.border }]} onPress={() => setOpen(true)} activeOpacity={0.82}>
        <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{label}</Text>
        <View style={styles.selectInline}>
          <Text style={[styles.selectValue, { color: theme.textStrong }]}>{value}</Text>
          <Text style={[styles.selectChevron, { color: theme.accent }]}>v</Text>
        </View>
      </TouchableOpacity>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.selectModal, { backgroundColor: theme.panel, borderColor: theme.border }]}>
            <View style={styles.drawerHeader}>
              <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}><Text style={[styles.link, { color: theme.accent }]}>Close</Text></TouchableOpacity>
            </View>
            {options.map((option) => (
              <TouchableOpacity
                key={option}
                style={[styles.selectOption, { backgroundColor: value === option ? theme.accent : theme.panelSoft, borderColor: value === option ? theme.accent : theme.border }]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <Text style={[styles.selectOptionText, { color: value === option ? '#0B1020' : theme.textStrong }]}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

function Stat({ label, value, symbol, detail, trend, columns = 2, delay = 0, onPress }) {
  const theme = useTheme();
  const visual = statVisual(label);
  const tone = visual.tone;
  const accent = theme.status[tone] || theme.accent;
  const pulse = usePulseAnimation(trend === 'Live');
  const content = (
    <View style={styles.statContent}>
      <Animated.View style={[styles.statIconSlot, { transform: [{ scale: pulse }] }]}>
          <IconBadge label={symbol || visual.icon} tone={tone} large />
      </Animated.View>
      <View style={styles.statTextBlock}>
        <View style={styles.statTitleRow}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.muted, styles.statLabel, { color: theme.muted }]}>{label}</Text>
          {trend ? <View style={[styles.trendBadge, { borderColor: accent, backgroundColor: theme.mode === 'light' ? 'rgba(8,145,178,0.08)' : 'rgba(255,255,255,0.08)' }]}><Text numberOfLines={1} style={[styles.trendBadgeText, { color: accent }]}>{trend}</Text></View> : null}
        </View>
        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.statValue, { color: theme.textStrong }]}>{value}</Text>
        {detail ? <Text numberOfLines={2} ellipsizeMode="tail" style={[styles.statDetail, { color: theme.muted }]}>{detail}</Text> : null}
      </View>
    </View>
  );
  const statStyle = [styles.stat, onPress && styles.statInteractive, { width: columns === 4 ? '23%' : columns === 2 ? '48%' : '100%', backgroundColor: theme.panel, borderColor: accent, shadowColor: accent }];
  if (onPress) {
    return (
      <AnimatedPressable delay={delay} activeOpacity={0.86} style={statStyle} onPress={onPress}>
        <LinearGradient colors={theme.gradients[tone] || theme.cardGradient} style={styles.statGradient}>
          {content}
        </LinearGradient>
      </AnimatedPressable>
    );
  }
  return (
    <AnimatedPanel delay={delay} style={statStyle}>
      <LinearGradient colors={theme.gradients[tone] || theme.cardGradient} style={styles.statGradient}>
        {content}
      </LinearGradient>
    </AnimatedPanel>
  );
}

function Data({ label, value }) {
  const theme = useTheme();
  return (
    <View style={[styles.dataRow, { borderBottomColor: theme.border }]}>
      <Text style={[styles.muted, { color: theme.muted }]}>{label}</Text>
      <Text style={[styles.dataValue, { color: theme.textStrong }]}>{value}</Text>
    </View>
  );
}

function AlertText({ type, text }) {
  const theme = useTheme();
  const isError = type === 'error';
  return <Text style={[styles.alert, { color: isError ? theme.danger : theme.accent, backgroundColor: theme.panelSoft, borderColor: isError ? theme.danger : theme.borderStrong }]}>{text}</Text>;
}

function LeaveRow({ leave, onDelete }) {
  const theme = useTheme();
  const [detailOpen, setDetailOpen] = useState(false);
  return (
    <>
      <TouchableOpacity style={[styles.historyRow, { borderBottomColor: theme.border }]} activeOpacity={0.86} onPress={() => setDetailOpen(true)}>
        <View style={styles.rowBetween}>
          <View style={styles.fill}>
            <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{getLeaveType(leave)}</Text>
            <Text style={[styles.muted, { color: theme.muted }]}>{formatDate(leave.fromDate)} to {formatDate(leave.toDate)}</Text>
          </View>
          <StatusPill status={leave.status} />
        </View>
      </TouchableOpacity>
      {onDelete ? (
        <View style={styles.row}>
          <Button title="Delete Request" onPress={onDelete} secondary />
        </View>
      ) : null}
      <Modal transparent visible={detailOpen} animationType="fade" onRequestClose={() => setDetailOpen(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <View style={[styles.modalCardWide, { backgroundColor: theme.panel, borderColor: theme.borderStrong }]}>
            <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>Leave Details</Text>
            <Data label="Employee" value={leave.employeeName || leave.employeeId} />
            <Data label="Type" value={getLeaveType(leave)} />
            <Data label="From" value={formatDate(leave.fromDate)} />
            <Data label="To" value={formatDate(leave.toDate)} />
            <Data label="Days" value={`${leave.days || countDays(leave.fromDate, leave.toDate)} day(s)`} />
            <Data label="Reason" value={leave.reason || '-'} />
            <Data label="Status" value={leave.status} />
            <Data label="Applied At" value={leave.appliedAt ? new Date(leave.appliedAt).toLocaleString() : '-'} />
            {leave.approvedBy ? <Data label="Approved By" value={leave.approvedBy} /> : null}
            {leave.rejectedBy ? <Data label="Rejected By" value={leave.rejectedBy} /> : null}
            {leave.decisionAt ? <Data label="Decision At" value={new Date(leave.decisionAt).toLocaleString()} /> : null}
            <Button title="Close" onPress={() => setDetailOpen(false)} secondary />
          </View>
        </View>
      </Modal>
    </>
  );
}

function IconBadge({ label, tone = 'profile', large }) {
  const theme = useTheme();
  const colors = theme.gradients[tone] || [theme.accent, theme.secondary];
  return (
    <View style={[styles.iconBadge, large && styles.iconBadgeLarge, { shadowColor: theme.status[tone] || theme.accent }]}>
      <LinearGradient colors={colors} style={[styles.iconBadgeGradient, large && styles.iconBadgeGradientLarge]}>
        <MenuIcon name={label} small={!large} active />
      </LinearGradient>
    </View>
  );
}

function MenuIcon({ name, active, small }) {
  const theme = useTheme();
  const color = active ? '#0B1020' : theme.accent;
  const boxStyle = [styles.menuIcon, { backgroundColor: active ? theme.accent : theme.panelSoft, borderColor: active ? theme.accent : theme.border }, small && styles.menuIconSmall];
  const icons = {
    AD: ShieldCheck,
    Alert: Zap,
    Attendance: Activity,
    Bell,
    Check: CheckCircle2,
    Close: ChevronDown,
    Command,
    Date: CalendarDays,
    Employees: Users,
    Gear: SettingsIcon,
    Home,
    HR: HeartHandshake,
    Leave: Leaf,
    List: HistoryIcon,
    Location: MapPin,
    Profile: User,
    Reports: BarChart3,
    Search,
    Shield: ShieldCheck,
    Sparkles,
    Status: Gauge,
    Teams: Users,
    Time: Clock3,
    Type: ListChecks,
    User,
    Hours: Timer,
    Present: CheckCircle2,
  };
  const Icon = icons[name] || LayoutDashboard;
  return (
    <View style={boxStyle}>
      <Icon size={small ? 14 : 18} color={color} strokeWidth={2.6} />
    </View>
  );
}

function EmptyState({ text }) {
  const theme = useTheme();
  const copy = text?.endsWith('.') ? text : `${text}.`;
  return (
    <View style={[styles.emptyState, { backgroundColor: theme.panelSoft, borderColor: theme.border }]}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSoft, borderColor: theme.accent }]}>
        <Sparkles size={22} color={theme.accent} strokeWidth={2.6} />
      </View>
      <Text style={[styles.emptyText, { color: theme.muted }]}>{copy}</Text>
    </View>
  );
}

function TimelineItem({ title, detail }) {
  const theme = useTheme();
  return (
    <View style={[styles.timelineItem, { borderBottomColor: theme.border }]}>
      <View style={[styles.timelineDot, { backgroundColor: theme.accent }]} />
      <View style={styles.fill}>
        <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{title}</Text>
        <Text style={[styles.muted, { color: theme.muted }]}>{detail}</Text>
      </View>
    </View>
  );
}

function LocationPinIcon() {
  const theme = useTheme();
  return (
    <View style={[styles.locationPin, { backgroundColor: theme.panelSoft, borderColor: theme.accent }]}>
      <MapPin size={20} color={theme.accent} strokeWidth={2.6} />
    </View>
  );
}

function ProfileMark({ employee, small, medium, large, hero, heroMobile }) {
  const theme = useTheme();
  const sizeStyle = heroMobile ? styles.profileMarkHeroMobile : hero ? styles.profileMarkHero : large ? styles.profileMarkLarge : medium ? styles.profileMarkMedium : small ? styles.profileMarkSmall : styles.profileMark;
  const textStyle = heroMobile ? styles.profileMarkTextHeroMobile : hero ? styles.profileMarkTextHero : large ? styles.profileMarkTextLarge : styles.profileMarkText;
  const employeeId = employee?.employeeId || employee?.id;
  const savedPicture = getUserProfileImage(employeeId) || employee?.profilePicture || '';
  if (savedPicture) return <Image source={{ uri: savedPicture }} style={[sizeStyle, styles.profileImage]} />;
  return (
    <View style={[sizeStyle, styles.profileFallback, { backgroundColor: theme.accent }]}>
      <Text style={textStyle}>{initials(employee?.name || 'User')}</Text>
    </View>
  );
}

function ConfirmModal({ visible, onCancel, onConfirm }) {
  return (
    <ActionConfirmModal
      visible={visible}
      title="Logout?"
      message="Your saved data will stay here."
      confirmText="Logout"
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function ActionConfirmModal({ visible, title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger, loading, onCancel, onConfirm }) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
        <AnimatedPanel style={[styles.modalCard, styles.glassModal, { backgroundColor: theme.glass, borderColor: danger ? theme.danger : theme.borderStrong, shadowColor: danger ? theme.danger : theme.accent }]}>
          <LinearGradient colors={danger ? theme.gradients.alerts : theme.gradients.profile} style={[styles.modalIcon, danger && styles.modalIconDanger]}>
            {danger ? <Zap size={22} color="#FFFFFF" strokeWidth={2.6} /> : <CheckCircle2 size={22} color="#0B1020" strokeWidth={2.8} />}
          </LinearGradient>
          <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>{title}</Text>
          <Text style={[styles.muted, { color: theme.muted }]}>{message}</Text>
          {loading ? <ActivityIndicator color={theme.accent} style={styles.loader} /> : null}
          <View style={styles.row}>
            <Button title={cancelText} onPress={onCancel} secondary disabled={loading} />
            <Button title={confirmText} onPress={onConfirm} disabled={loading} />
          </View>
        </AnimatedPanel>
      </View>
    </Modal>
  );
}

function SuccessPopup({ visible, title, message, onClose }) {
  const theme = useTheme();
  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(onClose, 2200);
    return () => clearTimeout(timer);
  }, [visible, onClose]);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.toastOverlay} pointerEvents="box-none">
        <AnimatedPanel style={[styles.successToast, { backgroundColor: theme.glass, borderColor: theme.success, shadowColor: theme.success }]}>
          <View style={[styles.successPulse, { backgroundColor: theme.success }]}><CheckCircle2 size={22} color="#090E1A" strokeWidth={2.8} /></View>
          <View style={styles.fill}>
            <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{title}</Text>
            {message ? <Text style={[styles.muted, { color: theme.muted }]}>{message}</Text> : null}
          </View>
          <TouchableOpacity onPress={onClose}><Text style={[styles.link, { color: theme.accent }]}>Close</Text></TouchableOpacity>
        </AnimatedPanel>
      </View>
    </Modal>
  );
}

function SuccessModal(props) {
  return <SuccessPopup {...props} />;
}

function InfoModal(props) {
  return <SuccessPopup {...props} />;
}

function Toast(props) {
  return <SuccessPopup {...props} />;
}

function ErrorModal({ visible, title, message, onClose }) {
  return (
    <ActionConfirmModal
      visible={visible}
      title={title}
      message={message}
      confirmText="Close"
      cancelText="Close"
      danger
      onCancel={onClose}
      onConfirm={onClose}
    />
  );
}

function BellIcon() {
  return (
    <View style={styles.bellShape}>
      <View style={styles.bellTop} />
      <View style={styles.bellBody} />
      <View style={styles.bellBase} />
    </View>
  );
}

function NotificationDrawer({ visible, notifications, onClose, onAction }) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={[styles.drawerOverlay, { backgroundColor: theme.overlay }]}>
        <TouchableOpacity style={styles.drawerScrim} onPress={onClose} />
        <View style={[styles.notificationDrawer, { backgroundColor: theme.panel, borderLeftColor: theme.border }]}>
          <View style={styles.drawerHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textStrong }]}>Notification Center</Text>
            <TouchableOpacity onPress={onClose}><Text style={[styles.link, { color: theme.accent }]}>Close</Text></TouchableOpacity>
          </View>
          <View style={styles.row}>
            <Button title="Mark All as Read" onPress={() => onAction?.('markAll')} secondary />
            <Button title="Clear All" onPress={() => onAction?.('clear')} secondary />
          </View>
          <ScrollView style={styles.drawerList}>
            {notifications.length ? notifications.map((note) => (
              <View key={note.id} style={[styles.notificationItem, { backgroundColor: theme.panelSoft, borderColor: !note.read ? theme.accent : theme.border }]}>
                <View style={styles.fill}>
                  <Text style={[styles.cardTitle, { color: theme.textStrong }]}>{note.title}</Text>
                  <Text style={[styles.muted, { color: theme.muted }]}>{note.detail}</Text>
                  <Text style={[styles.notificationTime, { color: theme.subtle }]}>{formatDate(note.createdAt?.slice(0, 10))}</Text>
                </View>
                <TouchableOpacity style={[styles.deleteButton, { backgroundColor: theme.panel, borderColor: theme.danger }]} onPress={() => onAction?.('delete', note.id)}>
                  <Text style={[styles.deleteText, { color: theme.danger }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            )) : <EmptyState text="No notifications yet" />}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#090E1A' },
  fill: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  page: { width: '100%', maxWidth: 1600, alignSelf: 'center', padding: 16, paddingBottom: 32, position: 'relative', flexGrow: 1 },
  pageMobile: { padding: 12, paddingBottom: 24 },
  pageGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, opacity: 0.06 },
  pageGlowOne: { top: -72, right: -96 },
  pageGlowTwo: { bottom: -96, left: -112 },
  authContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  authSplit: { width: '100%', maxWidth: 1180, alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 24, alignItems: 'stretch', justifyContent: 'center' },
  authIllustration: { flex: 1.1, minWidth: 320, minHeight: 420, borderRadius: 24, paddingHorizontal: 36, paddingVertical: 36, justifyContent: 'center', alignItems: 'flex-start', overflow: 'hidden', shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 28, shadowOffset: { width: 0, height: 18 }, elevation: 10 },
  authHeroCenter: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', width: '100%' },
  authGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, opacity: 0.18 },
  authGlowOne: { backgroundColor: '#5CE1E6', top: -70, right: -70 },
  authGlowTwo: { backgroundColor: '#8B5CF6', bottom: -80, left: -60 },
  authHeadline: { fontSize: 36, lineHeight: 42, fontWeight: '900', maxWidth: 520 },
  authCard: { flex: 0.9, minWidth: 320, maxWidth: 480, borderRadius: 24, padding: 24, borderWidth: 1, shadowOpacity: 0.24, shadowRadius: 28, shadowOffset: { width: 0, height: 18 }, elevation: 10 },
  socialRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  socialButton: { flex: 1, minWidth: 130, minHeight: 46, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  socialText: { fontWeight: '900' },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 92, height: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2' },
  logoText: { color: '#0B1020', fontSize: 30, fontWeight: '900' },
  splashTitle: { marginTop: 22, color: '#FFFFFF', fontSize: 38, fontWeight: '900' },
  splashSub: { marginTop: 8, color: '#5ED7F2', fontSize: 18, fontWeight: '800' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 },
  brandAuthHero: { marginBottom: 48 },
  brandInline: { marginBottom: 0, flexShrink: 1 },
  brandInlineMobile: { gap: 8, minWidth: 0 },
  brandMark: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2', shadowColor: '#5CE1E6', shadowOpacity: 0.32, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  brandMarkMobile: { width: 36, height: 36, borderRadius: 13 },
  brandMarkText: { color: '#0B1020', fontWeight: '900' },
  brandTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  brandTitleMobile: { fontSize: 15, maxWidth: 96 },
  brandSub: { color: '#5ED7F2', fontSize: 12, fontWeight: '800' },
  brandSubMobile: { fontSize: 10, maxWidth: 112 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#27324B' },
  fixedHeader: {
    minHeight: 64,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#27324B',
    backgroundColor: 'rgba(9, 14, 26, 0.86)',
    shadowColor: '#5ED7F2',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    zIndex: 5,
  },
  fixedHeaderMobile: { minHeight: 54, flexWrap: 'nowrap', gap: 6, paddingHorizontal: 10, paddingTop: 6, paddingBottom: 6 },
  headerCenter: { flex: 1, maxWidth: 720, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, minWidth: 0 },
  liveTimePill: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingHorizontal: 10, backgroundColor: 'rgba(17,24,39,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  headerDate: { color: '#E7EDF7', fontWeight: '900', fontSize: 12 },
  searchBox: { flex: 1, maxWidth: 500, minHeight: 42, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(17, 24, 39, 0.78)', position: 'relative', zIndex: 30, shadowColor: '#0B1020', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  searchBoxFocused: { borderColor: '#5CE1E6', shadowColor: '#5CE1E6', shadowOpacity: 0.18 },
  searchIcon: { color: '#5ED7F2', fontWeight: '900' },
  searchInput: { flex: 1, color: '#FFFFFF', paddingVertical: 8, minWidth: 80 },
  commandPill: { minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 9, paddingHorizontal: 7, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  commandText: { color: '#B7C4D8', fontWeight: '900', fontSize: 11 },
  searchResults: { position: 'absolute', top: 48, left: 0, right: 0, borderRadius: 18, padding: 10, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', shadowColor: '#0B1020', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 8, zIndex: 50 },
  searchResult: { padding: 12, borderRadius: 14, borderBottomWidth: 1, borderBottomColor: '#27324B' },
  bellButton: { width: 38, height: 38, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(17,24,39,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', position: 'relative', shadowColor: '#5CE1E6', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  bellButtonMobile: { width: 34, height: 34, borderRadius: 13 },
  bellShape: { width: 22, height: 24, alignItems: 'center', justifyContent: 'center' },
  bellTop: { width: 7, height: 4, borderRadius: 4, backgroundColor: '#5ED7F2', marginBottom: -1 },
  bellBody: { width: 16, height: 15, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderWidth: 2, borderColor: '#5ED7F2' },
  bellBase: { width: 6, height: 3, borderRadius: 3, backgroundColor: '#5ED7F2', marginTop: 1 },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#FF5C7A', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  unreadDot: { position: 'absolute', top: 7, right: 7, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FF5C7A', borderWidth: 1, borderColor: '#141C2F' },
  headerProfile: { flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 0, minWidth: 0 },
  headerProfileMobile: { gap: 6 },
  logoutButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 16, paddingVertical: 6, backgroundColor: 'rgba(17,24,39,0.82)', flexShrink: 0 },
  logoutButtonMobile: { width: 34, minWidth: 34, minHeight: 34, paddingHorizontal: 0, paddingVertical: 0, justifyContent: 'center', borderRadius: 13 },
  logoutText: { color: '#5ED7F2', fontWeight: '900', fontSize: 16 },
  userLine: { color: '#B7C4D8', paddingHorizontal: 20, marginBottom: 8, fontWeight: '700' },
  nav: { paddingHorizontal: 14, gap: 8, paddingBottom: 12, paddingTop: 10 },
  navItem: { minHeight: 44, paddingHorizontal: 15, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  navActive: { backgroundColor: '#5ED7F2', borderColor: '#5ED7F2' },
  navText: { color: '#E7EDF7', fontWeight: '900' },
  navTextActive: { color: '#0B1020' },
  shellBody: { flex: 1, flexDirection: 'row' },
  shellMain: { flex: 1, minWidth: 0 },
  sidebar: { width: 188, borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.08)', backgroundColor: '#090E1A' },
  sidebarCollapsed: { width: 74 },
  sidebarScroll: { padding: 8, paddingBottom: 16, gap: 8 },
  sidebarNavList: { flexGrow: 1 },
  sideItem: { width: '100%', minHeight: 40, borderRadius: 16, paddingHorizontal: 10, marginBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 0, borderColor: 'transparent' },
  sideItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  sideItemGradient: { ...StyleSheet.absoluteFillObject, borderRadius: 18 },
  sideActiveRail: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 3, backgroundColor: '#0B1020' },
  sideItemActive: { backgroundColor: '#5CE1E6', borderColor: '#5CE1E6', shadowColor: '#5CE1E6', shadowOpacity: 0.38, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 7 },
  sideText: { color: '#E7EDF7', fontWeight: '900', flex: 1, flexShrink: 1 },
  sideTextActive: { color: '#0B1020' },
  sidebarToggle: { minHeight: 34, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  sidebarToggleIcon: { transform: [{ rotate: '90deg' }] },
  sidebarToggleIconCollapsed: { transform: [{ rotate: '-90deg' }] },
  sidebarToggleText: { fontSize: 12, fontWeight: '900' },
  mobileNav: { paddingHorizontal: 14, gap: 8, paddingBottom: 10, paddingTop: 10 },
  mobileNavGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' },
  mobileTabItem: { flex: 1, minWidth: 0, paddingHorizontal: 6 },
  mobileNavPhone: { paddingHorizontal: 8, gap: 6, paddingTop: 8, paddingBottom: 8 },
  mobileTabItemPhone: { minHeight: 40, paddingHorizontal: 5, borderRadius: 14 },
  dashboardHero: { borderRadius: 20, padding: 0, marginBottom: 16, backgroundColor: '#111827', borderWidth: 0, borderColor: 'transparent', shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 7 },
  heroGlass: { minHeight: 188, borderRadius: 20, padding: 32, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20, backgroundColor: 'rgba(7,11,22,0.22)', borderWidth: 0, borderColor: 'transparent' },
  heroGlassWide: { flexWrap: 'nowrap' },
  heroGlassMobile: { minHeight: 0, padding: 20, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'center', gap: 14 },
  heroGlow: { position: 'absolute', width: 128, height: 128, borderRadius: 64, opacity: 0.18 },
  heroGlowOne: { top: -38, right: 36, backgroundColor: '#5CE1E6' },
  heroGlowTwo: { bottom: -48, left: -26, backgroundColor: '#8B5CF6' },
  heroPattern: { position: 'absolute', top: 12, right: 12, width: 96, flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: 0.05 },
  patternDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#FFFFFF' },
  heroCopy: { flex: 1, minWidth: 260, justifyContent: 'center', alignItems: 'flex-start', gap: 8 },
  heroCopyWide: { flexBasis: 0, maxWidth: '100%' },
  heroCopyMobile: { width: '100%', minWidth: 0, flex: 0, gap: 6 },
  heroEyebrow: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: 'rgba(11, 16, 32, 0.62)', borderWidth: 0, borderColor: 'transparent', marginBottom: 8 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#8B97AA' },
  liveDotOn: { backgroundColor: '#41D98B' },
  heroEyebrowText: { color: '#E7EDF7', fontWeight: '900', fontSize: 12 },
  heroWelcome: { color: '#B7C4D8', fontWeight: '900', fontSize: 22, lineHeight: 26 },
  heroWelcomeMobile: { fontSize: 19, lineHeight: 24 },
  heroName: { color: '#FFFFFF', fontSize: 48, fontWeight: '900', lineHeight: 60, letterSpacing: 0, paddingTop: 6, paddingBottom: 6 },
  heroNameMobile: { fontSize: 36, lineHeight: 43, paddingTop: 3, paddingBottom: 3 },
  heroMeta: { color: '#B7C4D8', fontWeight: '900', fontSize: 20, lineHeight: 24 },
  heroMetaMobile: { fontSize: 15, lineHeight: 20 },
  heroStatusRow: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroStatusRowMobile: { minHeight: 24, gap: 8 },
  heroStatusText: { color: '#E7EDF7', fontWeight: '900', fontSize: 18, lineHeight: 24 },
  heroStatusTextMobile: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 20 },
  heroAvatarOnly: { width: 132, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  heroAvatarOnlyMobile: { width: '100%', alignItems: 'flex-end', marginTop: -2 },
  heroAvatarRing: { width: 120, height: 120, borderRadius: 60, padding: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', shadowColor: '#5CE1E6', shadowOpacity: 0.2, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  heroAvatarRingMobile: { width: 82, height: 82, borderRadius: 41, padding: 4, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  heroBadgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  heroBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#5ED7F2' },
  heroBadgeText: { color: '#0B1020', fontWeight: '900', fontSize: 12 },
  heroBadgeSoft: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: 'rgba(94, 215, 242, 0.10)', borderWidth: 0, borderColor: 'transparent' },
  heroBadgeSoftText: { color: '#5ED7F2', fontWeight: '900', fontSize: 12 },
  heroAvatarWrap: { alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', flexShrink: 0 },
  bigTitle: { color: '#FFFFFF', fontSize: 34, lineHeight: 40, fontWeight: '900', marginBottom: 16, letterSpacing: 0 },
  heroPanel: { borderRadius: 30, padding: 22, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', marginBottom: 18 },
  heroTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', lineHeight: 38 },
  heroSub: { color: '#5ED7F2', marginTop: 8, fontWeight: '800' },
  stack: { gap: 14 },
  portalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: '#141C2F',
    borderWidth: 1,
    borderColor: '#27324B',
    shadowColor: '#0B1020',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  portalIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2' },
  portalIconText: { color: '#0B1020', fontWeight: '900' },
  go: { color: '#5ED7F2', fontWeight: '900' },
  welcomeCard: {
    borderRadius: 30,
    padding: 18,
    marginBottom: 16,
    backgroundColor: '#141C2F',
    borderWidth: 1,
    borderColor: '#27324B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeSmall: { color: '#5ED7F2', fontWeight: '900', marginBottom: 6 },
  welcomeName: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  welcomeMeta: { color: '#B7C4D8', fontWeight: '800', marginTop: 5 },
  card: {
    borderRadius: 20,
    padding: 24,
    backgroundColor: '#111827',
    borderWidth: 0,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
    width: '100%',
    shadowColor: '#0B1020',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  premiumCard: { shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5, overflow: 'hidden' },
  cardShine: { display: 'none' },
  compactCard: { minWidth: 0 },
  dashboardRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'stretch', marginBottom: 24 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  cardTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
  sectionTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 26, lineHeight: 31 },
  sectionSubTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 16, marginTop: 12, marginBottom: 10 },
  muted: { color: '#B7C4D8', fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'stretch', marginBottom: 24 },
  metricCardShell: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  metricCardShellMobile: { width: '100%', minWidth: 0, flexBasis: '100%' },
  metricCard: {
    height: 145,
    width: '100%',
    borderRadius: 20,
    padding: 20,
    backgroundColor: '#111827',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  metricCardTop: { minHeight: 40, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, width: '100%' },
  metricIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  metricBadge: { maxWidth: 116, minHeight: 28, borderRadius: 999, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  metricBadgeText: { fontSize: 11, fontWeight: '900' },
  metricTextWrap: { width: '100%', minWidth: 0, paddingTop: 6 },
  metricTitle: { fontSize: 14, fontWeight: '900', lineHeight: 18 },
  metricValue: { fontSize: 30, fontWeight: '900', lineHeight: 34, marginTop: 0 },
  metricSubtitle: { fontSize: 13, fontWeight: '800', lineHeight: 17, marginTop: 0 },
  sectionCardShell: { minWidth: 0, flexGrow: 1, flexShrink: 1 },
  sectionCardShellMobile: { width: '100%', flexBasis: '100%' },
  sectionCard: {
    width: '100%',
    minHeight: 0,
    borderRadius: 20,
    padding: 24,
    backgroundColor: '#111827',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  sectionCardBody: { flex: 1, minWidth: 0 },
  chartCardContent: { minHeight: 160, justifyContent: 'center' },
  sectionCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, minWidth: 0 },
  sectionCardIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  sectionCardTitle: { flex: 1, minWidth: 0, fontSize: 22, lineHeight: 27, fontWeight: '900' },
  stat: { minHeight: 118, borderRadius: 16, padding: 0, backgroundColor: '#111827', borderWidth: 0, borderColor: 'transparent', shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  statGradient: { flex: 1, padding: 14, borderRadius: 16 },
  statContent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 14, minWidth: 0 },
  statIconSlot: { width: 42, height: 42, flexShrink: 0 },
  statTextBlock: { flex: 1, minWidth: 0, alignSelf: 'stretch' },
  statTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minWidth: 0 },
  statLabel: { flex: 1, minWidth: 0, fontSize: 14 },
  statInteractive: { shadowColor: '#5ED7F2', shadowOpacity: 0.2, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  statTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 },
  trendBadge: { maxWidth: 94, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: 'rgba(94, 215, 242, 0.10)', borderWidth: 0, borderColor: 'transparent', flexShrink: 0 },
  trendBadgeText: { color: '#5ED7F2', fontWeight: '900', fontSize: 11 },
  statValue: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 9 },
  statDetail: { color: '#B7C4D8', fontWeight: '700', fontSize: 12, marginTop: 6, lineHeight: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginVertical: 8, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' },
  quickActionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 2, alignItems: 'stretch' },
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'stretch', width: '100%' },
  quickActionButton: {
    height: 140,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#141C2F',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  quickActionButtonMobile: { width: '100%', flexBasis: '100%', height: 112, paddingHorizontal: 16, paddingVertical: 16 },
  quickActionIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  quickActionTextWrap: { width: '100%', minWidth: 0, gap: 4 },
  quickActionLabel: { width: '100%', minWidth: 0, textAlign: 'center', fontSize: 18, fontWeight: '900', lineHeight: 22 },
  quickActionSubtitle: { width: '100%', minWidth: 0, textAlign: 'center', fontSize: 14, fontWeight: '800', lineHeight: 18 },
  action: { borderRadius: 16, backgroundColor: '#141C2F', borderWidth: 0, borderColor: 'transparent', minHeight: 76, justifyContent: 'center', alignItems: 'stretch', shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  actionGradient: { flex: 1, width: '100%', minHeight: 76, paddingHorizontal: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionIcon: { color: '#5ED7F2', fontWeight: '900', marginBottom: 6, fontSize: 12 },
  actionText: { color: '#FFFFFF', fontWeight: '900', textAlign: 'center', fontSize: 14, flexShrink: 1, minWidth: 0 },
  fieldWrap: { marginBottom: 14, flexGrow: 1, flexShrink: 1, minWidth: 240 },
  label: { color: '#E7EDF7', marginBottom: 8, fontWeight: '900' },
  input: { minHeight: 52, borderRadius: 18, paddingHorizontal: 14, color: '#FFFFFF', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', width: '100%' },
  inputTall: { minHeight: 90, textAlignVertical: 'top', paddingTop: 14 },
  inputError: { borderColor: '#FF5C7A' },
  error: { color: '#FF5C7A', marginTop: 6, fontWeight: '800' },
  alert: { color: '#5ED7F2', backgroundColor: '#141C2F', padding: 12, borderRadius: 16, marginVertical: 10, fontWeight: '800' },
  alertError: { color: '#E7EDF7', backgroundColor: '#141C2F' },
  button: { minHeight: 52, minWidth: 130, flexGrow: 1, flexShrink: 1, borderRadius: 18, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center', marginVertical: 6, overflow: 'hidden', shadowColor: '#5CE1E6', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  buttonGradient: { width: '100%', minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 16 },
  buttonFullWidth: { width: '100%', flexBasis: '100%' },
  buttonSecondary: { backgroundColor: 'rgba(17,24,39,0.82)', borderWidth: 1, borderColor: 'rgba(92,225,230,0.55)', flexDirection: 'row', gap: 9, paddingHorizontal: 16 },
  buttonText: { color: '#0B1020', fontWeight: '900' },
  buttonSecondaryText: { color: '#5ED7F2' },
  disabled: { opacity: 0.55 },
  link: { color: '#5ED7F2', fontWeight: '900', marginVertical: 10 },
  dataRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#27324B', flexWrap: 'wrap' },
  dataValue: { color: '#FFFFFF', fontWeight: '900', flex: 1, minWidth: 140, textAlign: 'right', flexWrap: 'wrap' },
  chip: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: '#27324B', backgroundColor: '#141C2F' },
  chipActive: { backgroundColor: '#5ED7F2' },
  chipText: { color: '#E7EDF7', fontWeight: '900' },
  chipTextActive: { color: '#0B1020' },
  historyRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#27324B', width: '100%' },
  employeeRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#27324B' },
  loader: { marginVertical: 12 },
  iconBadge: { width: 34, height: 34, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', overflow: 'hidden', shadowOpacity: 0.32, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5, flexShrink: 0 },
  iconBadgeLarge: { width: 42, height: 42, borderRadius: 16 },
  iconBadgeGradient: { width: 34, height: 34, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconBadgeGradientLarge: { width: 42, height: 42, borderRadius: 16 },
  iconBadgeText: { color: '#5ED7F2', fontSize: 11, fontWeight: '900' },
  emptyState: { borderRadius: 18, padding: 18, alignItems: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', marginTop: 8, gap: 10 },
  emptyIcon: { width: 50, height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1020', borderWidth: 1, borderColor: '#5ED7F2' },
  emptyIconLine: { width: 24, height: 4, borderRadius: 2, backgroundColor: '#5ED7F2', marginBottom: 6 },
  emptyIconDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#5ED7F2' },
  emptyText: { color: '#B7C4D8', fontWeight: '800', textAlign: 'center' },
  timelineItem: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#27324B' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#5ED7F2', marginTop: 5 },
  profileHero: { alignItems: 'center', marginBottom: 16 },
  profileMark: { width: 72, height: 72, borderRadius: 24 },
  profileMarkSmall: { width: 38, height: 38, borderRadius: 14 },
  profileMarkMedium: { width: 72, height: 72, borderRadius: 22 },
  profileMarkHero: { width: 110, height: 110, borderRadius: 55 },
  profileMarkHeroMobile: { width: 74, height: 74, borderRadius: 37 },
  profileMarkLarge: { width: 110, height: 110, borderRadius: 34, marginBottom: 12 },
  profileFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2' },
  profileImage: { backgroundColor: '#141C2F' },
  profileMarkText: { color: '#0B1020', fontWeight: '900' },
  profileMarkTextHero: { color: '#0B1020', fontSize: 30, fontWeight: '900' },
  profileMarkTextHeroMobile: { color: '#0B1020', fontSize: 22, fontWeight: '900' },
  profileMarkTextLarge: { color: '#0B1020', fontSize: 28, fontWeight: '900' },
  modalOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 16, 32, 0.72)', padding: 20 },
  modalCard: { width: '100%', maxWidth: 380, borderRadius: 28, padding: 22, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  glassModal: { shadowOpacity: 0.24, shadowRadius: 26, shadowOffset: { width: 0, height: 16 }, elevation: 12 },
  modalCardWide: { width: '100%', maxWidth: 560, borderRadius: 26, padding: 20, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#5ED7F2', shadowColor: '#5ED7F2', shadowOpacity: 0.18, shadowRadius: 22, shadowOffset: { width: 0, height: 14 }, elevation: 9 },
  modalHeroHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  profilePreviewCard: { width: '100%', maxWidth: 440, borderRadius: 28, padding: 22, alignItems: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#5ED7F2', shadowColor: '#5ED7F2', shadowOpacity: 0.18, shadowRadius: 22, shadowOffset: { width: 0, height: 14 }, elevation: 9, overflow: 'hidden' },
  profilePreviewGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 92, opacity: 0.7 },
  profileQuickStats: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  modalIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2', marginBottom: 14 },
  modalIconDanger: { backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#FF5C7A' },
  modalIconText: { color: '#0B1020', fontWeight: '900', fontSize: 13 },
  modalIconTextDanger: { color: '#FF5C7A' },
  toastOverlay: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', padding: 18, paddingTop: 88 },
  successToast: { width: '100%', maxWidth: 460, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 14, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#41D98B', shadowColor: '#0B1020', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  successPulse: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#41D98B' },
  successPulseText: { color: '#0B1020', fontWeight: '900', fontSize: 11 },
  previewCard: { width: '100%', maxWidth: 440, borderRadius: 26, padding: 20, alignItems: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  previewImage: { width: 260, height: 260, borderRadius: 28, marginVertical: 18, backgroundColor: '#0B1020' },
  chartToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 },
  weeklyPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
  chartWrap: { minHeight: 108, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, paddingTop: 6 },
  chartBarWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  chartBar: { width: '72%', borderRadius: 10, backgroundColor: '#5ED7F2' },
  chartBarActive: { width: '88%', shadowColor: '#5CE1E6', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  chartLabel: { color: '#B7C4D8', fontSize: 10, fontWeight: '800', marginTop: 8 },
  donutRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  donut: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', padding: 10, shadowColor: '#8B5CF6', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
  donutCore: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  donutValue: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  donutLabel: { color: '#B7C4D8', fontWeight: '900', fontSize: 12 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calendarCell: { width: 44, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  calendarDay: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  calendarDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  dotPresent: { backgroundColor: '#41D98B' },
  dotLeave: { backgroundColor: '#5ED7F2' },
  dotHoliday: { backgroundColor: '#FF5C7A' },
  dotWeekend: { backgroundColor: '#FFC857' },
  dotEmpty: { backgroundColor: '#27324B' },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniStatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniStat: { width: '48%', minHeight: 62, borderRadius: 16, padding: 10, justifyContent: 'center', borderWidth: 0 },
  miniStatValue: { fontSize: 19, fontWeight: '900' },
  miniStatLabel: { marginTop: 4, fontSize: 11, fontWeight: '900' },
  holidayCard: { minHeight: 52, borderRadius: 16, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 0, marginBottom: 8 },
  holidayBadge: { width: 36, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  holidayBadgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  leaveLegendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { alignSelf: 'center', width: 96, height: 96, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5ED7F2', marginBottom: 12 },
  avatarText: { color: '#0B1020', fontSize: 26, fontWeight: '900' },
  avatarImage: { alignSelf: 'center', width: 112, height: 112, borderRadius: 34, marginBottom: 12 },
  statusPill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1 },
  statusPending: { backgroundColor: '#141C2F', borderColor: '#FFC857' },
  statusApproved: { backgroundColor: '#141C2F', borderColor: '#41D98B' },
  statusRejected: { backgroundColor: '#141C2F', borderColor: '#FF5C7A' },
  statusText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  locationPanel: { gap: 14 },
  locationHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  locationPin: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#5ED7F2' },
  locationPinDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#5ED7F2' },
  coordinateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  coordinateBox: { flex: 1, minWidth: 150, borderRadius: 18, padding: 14, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  coordinateLabel: { color: '#B7C4D8', fontWeight: '900', marginBottom: 8 },
  coordinateValue: { color: '#FFFFFF', fontWeight: '900', fontSize: 18 },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  inputButton: { minHeight: 52, borderRadius: 18, paddingHorizontal: 14, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  inputButtonText: { color: '#FFFFFF', fontWeight: '900' },
  placeholderText: { color: '#8B97AA' },
  calendarModal: { width: '100%', maxWidth: 420, borderRadius: 26, padding: 16, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginVertical: 8 },
  monthButton: { minHeight: 42, borderRadius: 14, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#5ED7F2' },
  monthButtonText: { color: '#5ED7F2', fontWeight: '900', fontSize: 12 },
  monthTitle: { color: '#FFFFFF', fontWeight: '900', textAlign: 'center', flex: 1 },
  weekRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  weekLabel: { flex: 1, color: '#B7C4D8', fontWeight: '900', textAlign: 'center', fontSize: 11 },
  dateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  dateCell: { width: '13.35%', minHeight: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  dateCellSelected: { backgroundColor: '#5ED7F2', borderColor: '#5ED7F2' },
  dateCellDisabled: { opacity: 0.32 },
  dateCellText: { color: '#FFFFFF', fontWeight: '900' },
  dateCellTextSelected: { color: '#0B1020' },
  selectInline: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  selectChevron: { color: '#5ED7F2', fontWeight: '900' },
  selectModal: { width: '100%', maxWidth: 380, borderRadius: 26, padding: 16, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  selectOption: { minHeight: 48, borderRadius: 16, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1, borderColor: '#27324B', backgroundColor: '#141C2F', marginTop: 8 },
  selectOptionActive: { backgroundColor: '#5ED7F2', borderColor: '#5ED7F2' },
  selectOptionText: { color: '#FFFFFF', fontWeight: '900' },
  selectOptionTextActive: { color: '#0B1020' },
  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 4, borderRadius: 18, backgroundColor: '#0B1020', borderWidth: 1, borderColor: '#27324B' },
  segment: { minHeight: 44, flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingHorizontal: 14, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B' },
  segmentActive: { backgroundColor: '#5ED7F2', borderColor: '#44C7E8' },
  segmentText: { color: '#E7EDF7', fontWeight: '900', textAlign: 'center' },
  segmentTextActive: { color: '#0B1020' },
  settingRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#27324B' },
  themePreviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  themePreview: { flex: 1, minWidth: 160, minHeight: 112, borderRadius: 16, borderWidth: 1, padding: 12, justifyContent: 'space-between' },
  themePreviewTop: { height: 34, borderRadius: 12 },
  themePreviewLine: { width: '58%', height: 8, borderRadius: 8 },
  toggle: { width: 58, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center', backgroundColor: '#0B1020', borderWidth: 1, borderColor: '#27324B' },
  toggleOn: { backgroundColor: '#5ED7F2', borderColor: '#44C7E8' },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#8B97AA' },
  toggleKnobOn: { alignSelf: 'flex-end', backgroundColor: '#0B1020' },
  selectValue: { color: '#FFFFFF', fontWeight: '900', textAlign: 'right', flexShrink: 1 },
  notificationItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#27324B', marginTop: 8 },
  notificationUnread: { borderColor: '#5ED7F2', backgroundColor: '#141C2F' },
  notificationTime: { color: '#8B97AA', fontWeight: '800', fontSize: 12, marginTop: 4 },
  deleteButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingHorizontal: 12, backgroundColor: '#141C2F', borderWidth: 1, borderColor: '#FF5C7A' },
  deleteText: { color: '#FF5C7A', fontWeight: '900' },
  drawerOverlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', backgroundColor: 'rgba(11, 16, 32, 0.72)' },
  drawerScrim: { flex: 1 },
  notificationDrawer: { width: '92%', maxWidth: 420, height: '100%', padding: 18, backgroundColor: '#141C2F', borderLeftWidth: 1, borderLeftColor: '#27324B' },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  drawerList: { flex: 1 },
  menuIcon: { width: 34, height: 34, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(17,24,39,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', flexShrink: 0 },
  menuIconSmall: { width: 24, height: 24, borderRadius: 9 },
  menuIconActive: { backgroundColor: '#5ED7F2', borderColor: '#44C7E8' },
  badgeGlyph: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  badgeGlyphLine: { width: 14, height: 3, borderRadius: 2, backgroundColor: '#5ED7F2', marginBottom: 3 },
  badgeGlyphDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#5ED7F2' },
  menuBellTop: { width: 6, height: 3, borderRadius: 3 },
  menuBellBody: { width: 14, height: 13, borderRadius: 7, borderWidth: 2 },
  menuBellDot: { width: 5, height: 3, borderRadius: 3, marginTop: 1 },
  menuUserHead: { width: 8, height: 8, borderRadius: 4, marginBottom: 2 },
  menuUserBody: { width: 15, height: 9, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 2, borderBottomWidth: 0 },
  menuGearOuter: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  menuGearInner: { width: 6, height: 6, borderRadius: 3 },
  menuLeaf: { width: 15, height: 11, borderTopLeftRadius: 12, borderBottomRightRadius: 12, borderWidth: 2 },
  menuStem: { width: 10, height: 2, borderRadius: 1, transform: [{ rotate: '-35deg' }], marginTop: -2 },
  menuCalendar: { width: 16, height: 16, borderRadius: 4, borderWidth: 2, justifyContent: 'flex-start' },
  menuCalendarLine: { height: 2, marginTop: 4 },
  menuListLine: { width: 15, height: 2, borderRadius: 1, marginVertical: 2 },
  menuClock: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  menuClockHand: { width: 2, height: 7, borderRadius: 1 },
  menuHomeRoof: { width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  menuHomeBase: { width: 14, height: 10, borderWidth: 2, borderTopWidth: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
});

