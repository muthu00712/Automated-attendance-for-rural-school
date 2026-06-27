export interface MockClass {
  id: string;
  name: string;
  grade: string;
  section: string;
}

export interface MockStudent {
  id: string;
  name: string;
  rollNumber: string;
  classId: string;
  parentId: string | null;
  status: string;
}

export interface MockParent {
  id: string;
  userId: string;
  phone: string;
  studentId: string;
}

export interface MockUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TEACHER' | 'PARENT';
  passwordHash: string; // for mock authentication
}

export interface MockTeacher {
  id: string;
  userId: string;
  employeeId: string;
  phone: string;
  classIds: string[];
}

export interface MockAttendance {
  id: string;
  date: string; // YYYY-MM-DD
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  studentId: string;
  markedById: string;
  createdAt: string;
}

export interface MockNotification {
  id: string;
  type: 'SMS' | 'WHATSAPP';
  status: 'PENDING' | 'SENT' | 'FAILED';
  phone: string;
  message: string;
  studentId: string;
  attendanceId: string;
  createdAt: string;
}

export const MOCK_CLASSES: MockClass[] = [
  { id: 'class-5a', name: 'Grade 5-A', grade: 'Grade 5', section: 'A' },
  { id: 'class-6b', name: 'Grade 6-B', grade: 'Grade 6', section: 'B' },
  { id: 'class-7a', name: 'Grade 7-A', grade: 'Grade 7', section: 'A' },
];

export const MOCK_USERS: MockUser[] = [];

export const MOCK_TEACHERS: MockTeacher[] = [];

export const MOCK_PARENTS: MockParent[] = [];

export const MOCK_STUDENTS: MockStudent[] = [];

export const generateMockAttendanceHistory = (): MockAttendance[] => {
  return [];
};

export const MOCK_ATTENDANCE: MockAttendance[] = [];

export const MOCK_NOTIFICATIONS: MockNotification[] = [];
