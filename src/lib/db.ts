import { 
  MOCK_USERS, 
  MOCK_CLASSES, 
  MOCK_STUDENTS, 
  MOCK_TEACHERS, 
  MOCK_PARENTS, 
  MOCK_ATTENDANCE, 
  MOCK_NOTIFICATIONS,
  MockUser,
  MockClass,
  MockStudent,
  MockTeacher,
  MockParent,
  MockAttendance,
  MockNotification
} from './mockData';

// Lazily load Prisma Client to avoid crash if DATABASE_URL is missing
let prisma: any = null;

if (typeof window === 'undefined') {
  if (process.env.DATABASE_URL) {
    try {
      const { PrismaClient } = require('@prisma/client');
      prisma = new PrismaClient();
    } catch (e) {
      console.error('Failed to initialize Prisma Client:', e);
    }
  }
}

// Server-side JSON-file Database helper (Showcase Mode)
const MOCK_DB_FILE = 'mock-db.json';

interface MockDB {
  users: MockUser[];
  classes: MockClass[];
  students: MockStudent[];
  teachers: MockTeacher[];
  parents: MockParent[];
  attendance: MockAttendance[];
  notifications: MockNotification[];
}

function getFs() {
  if (typeof window === 'undefined') {
    return require('fs');
  }
  return null;
}

function getPath() {
  if (typeof window === 'undefined') {
    return require('path');
  }
  return null;
}

// Load DB from file or init with defaults
function loadMockDB(): MockDB {
  const fs = getFs();
  const path = getPath();
  if (!fs || !path) {
    return {
      users: MOCK_USERS,
      classes: MOCK_CLASSES,
      students: MOCK_STUDENTS,
      teachers: MOCK_TEACHERS,
      parents: MOCK_PARENTS,
      attendance: MOCK_ATTENDANCE,
      notifications: MOCK_NOTIFICATIONS,
    };
  }

  const filePath = path.join(process.cwd(), MOCK_DB_FILE);
  if (!fs.existsSync(filePath)) {
    const defaultDB: MockDB = {
      users: MOCK_USERS,
      classes: MOCK_CLASSES,
      students: MOCK_STUDENTS,
      teachers: MOCK_TEACHERS,
      parents: MOCK_PARENTS,
      attendance: MOCK_ATTENDANCE,
      notifications: MOCK_NOTIFICATIONS,
    };
    fs.writeFileSync(filePath, JSON.stringify(defaultDB, null, 2), 'utf-8');
    return defaultDB;
  }

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (e) {
    console.error('Error reading mock database file, using defaults.', e);
    return {
      users: MOCK_USERS,
      classes: MOCK_CLASSES,
      students: MOCK_STUDENTS,
      teachers: MOCK_TEACHERS,
      parents: MOCK_PARENTS,
      attendance: MOCK_ATTENDANCE,
      notifications: MOCK_NOTIFICATIONS,
    };
  }
}

// Save DB back to file
function saveMockDB(db: MockDB) {
  const fs = getFs();
  const path = getPath();
  if (!fs || !path) return;
  const filePath = path.join(process.cwd(), MOCK_DB_FILE);
  fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf-8');
}

// Database helper functions (unified API)
export const db = {
  isPrisma: () => !!prisma,

  // --- USERS ---
  async getUserByEmail(email: string): Promise<any | null> {
    if (prisma) {
      return prisma.user.findUnique({ where: { email } });
    }
    const store = loadMockDB();
    return store.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  async getUsers(): Promise<any[]> {
    if (prisma) {
      return prisma.user.findMany();
    }
    return loadMockDB().users;
  },

  // --- CLASSES ---
  async getClasses(): Promise<any[]> {
    if (prisma) {
      return prisma.class.findMany({
        include: { students: true, teachers: true }
      });
    }
    const store = loadMockDB();
    return store.classes.map(cls => ({
      ...cls,
      students: store.students.filter(s => s.classId === cls.id),
      teachers: store.teachers.filter(t => t.classIds.includes(cls.id))
    }));
  },

  async getClassById(id: string): Promise<any | null> {
    if (prisma) {
      return prisma.class.findUnique({
        where: { id },
        include: { students: true }
      });
    }
    const store = loadMockDB();
    const cls = store.classes.find(c => c.id === id);
    if (!cls) return null;
    return {
      ...cls,
      students: store.students.filter(s => s.classId === cls.id)
    };
  },

  // --- STUDENTS ---
  async getStudents(): Promise<any[]> {
    if (prisma) {
      return prisma.student.findMany({
        include: { class: true, parent: { include: { user: true } } }
      });
    }
    const store = loadMockDB();
    return store.students.map(s => {
      const parent = store.parents.find(p => p.id === s.parentId);
      const parentUser = parent ? store.users.find(u => u.id === parent.userId) : null;
      return {
        ...s,
        class: store.classes.find(c => c.id === s.classId),
        parent: parent ? { ...parent, user: parentUser } : null
      };
    });
  },

  async getStudentsByClass(classId: string): Promise<any[]> {
    if (prisma) {
      return prisma.student.findMany({
        where: { classId },
        include: { parent: { include: { user: true } } }
      });
    }
    const store = loadMockDB();
    return store.students
      .filter(s => s.classId === classId)
      .map(s => {
        const parent = store.parents.find(p => p.id === s.parentId);
        const parentUser = parent ? store.users.find(u => u.id === parent.userId) : null;
        return {
          ...s,
          parent: parent ? { ...parent, user: parentUser } : null
        };
      });
  },

  async createStudent(data: { name: string; rollNumber: string; classId: string; parentPhone?: string; parentEmail?: string; parentName?: string }): Promise<any> {
    if (prisma) {
      let parentId = null;
      if (data.parentPhone) {
        const email = data.parentEmail || `parent.${data.parentPhone.replace(/[^0-9]/g, '')}@edutrack.org`;
        const name = data.parentName || `Parent of ${data.name}`;
        
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          user = await prisma.user.create({
            data: {
              email,
              name,
              password: 'parent123',
              role: 'PARENT'
            }
          });
        }
        
        let parent = await prisma.parent.findUnique({ where: { userId: user.id } });
        if (!parent) {
          parent = await prisma.parent.create({
            data: {
              userId: user.id,
              phone: data.parentPhone
            }
          });
        }
        parentId = parent.id;
      }
      return prisma.student.create({
        data: {
          name: data.name,
          rollNumber: data.rollNumber,
          classId: data.classId,
          parentId,
          status: 'ACTIVE'
        }
      });
    }

    const store = loadMockDB();
    const newStudentId = `student-${Date.now()}`;
    let newParentId: string | null = null;

    if (data.parentPhone) {
      const email = data.parentEmail || `parent.${data.parentPhone.replace(/[^0-9]/g, '')}@edutrack.org`;
      const name = data.parentName || `Parent of ${data.name}`;

      let existingUser = store.users.find(u => u.email.toLowerCase() === email.toLowerCase());
      let existingParent = store.parents.find(p => p.phone === data.parentPhone);

      if (existingParent) {
        newParentId = existingParent.id;
      } else {
        if (!existingUser) {
          existingUser = {
            id: `user-parent-${Date.now()}`,
            email,
            name,
            role: 'PARENT',
            passwordHash: 'parent123'
          };
          store.users.push(existingUser);
        }

        newParentId = `parent-${Date.now()}`;
        const newParent: MockParent = {
          id: newParentId,
          userId: existingUser.id,
          phone: data.parentPhone,
          studentId: newStudentId
        };
        store.parents.push(newParent);
      }
    }

    const newStudent: MockStudent = {
      id: newStudentId,
      name: data.name,
      rollNumber: data.rollNumber,
      classId: data.classId,
      parentId: newParentId,
      status: 'ACTIVE'
    };

    store.students.push(newStudent);
    saveMockDB(store);

    return newStudent;
  },

  async updateStudent(id: string, data: { name: string; rollNumber: string; classId: string; status?: string }): Promise<any> {
    if (prisma) {
      return prisma.student.update({
        where: { id },
        data
      });
    }
    const store = loadMockDB();
    const idx = store.students.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Student not found');
    store.students[idx] = { ...store.students[idx], ...data };
    saveMockDB(store);
    return store.students[idx];
  },

  async deleteStudent(id: string): Promise<boolean> {
    if (prisma) {
      await prisma.student.delete({ where: { id } });
      return true;
    }
    const store = loadMockDB();
    const len = store.students.length;
    store.students = store.students.filter(s => s.id !== id);
    saveMockDB(store);
    return store.students.length < len;
  },

  // --- ATTENDANCE ---
  async getAttendance(classId: string, date: string): Promise<any[]> {
    if (prisma) {
      return prisma.attendance.findMany({
        where: {
          date,
          student: { classId }
        },
        include: { student: true }
      });
    }
    const store = loadMockDB();
    const classStudents = store.students.filter(s => s.classId === classId);
    const studentIds = classStudents.map(s => s.id);
    return store.attendance
      .filter(a => a.date === date && studentIds.includes(a.studentId))
      .map(a => ({
        ...a,
        student: store.students.find(s => s.id === a.studentId)
      }));
  },

  async getAttendanceByStudent(studentId: string): Promise<any[]> {
    if (prisma) {
      return prisma.attendance.findMany({
        where: { studentId },
        include: { student: true },
        orderBy: { date: 'desc' }
      });
    }
    const store = loadMockDB();
    return store.attendance
      .filter(a => a.studentId === studentId)
      .map(a => ({
        ...a,
        student: store.students.find(s => s.id === a.studentId)
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async getAllAttendance(): Promise<any[]> {
    if (prisma) {
      return prisma.attendance.findMany({
        include: { student: true }
      });
    }
    const store = loadMockDB();
    return store.attendance.map(a => ({
      ...a,
      student: store.students.find(s => s.id === a.studentId)
    }));
  },

  async markAttendance(records: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT' | 'LATE'; date: string; markedById: string }>): Promise<any[]> {
    if (prisma) {
      const results = [];
      for (const rec of records) {
        const item = await prisma.attendance.upsert({
          where: {
            studentId_date: {
              studentId: rec.studentId,
              date: rec.date
            }
          },
          update: {
            status: rec.status,
            markedById: rec.markedById,
            syncedAt: new Date()
          },
          create: {
            date: rec.date,
            status: rec.status,
            studentId: rec.studentId,
            markedById: rec.markedById,
            syncedAt: new Date()
          }
        });
        results.push(item);
      }
      return results;
    }

    const store = loadMockDB();
    const results: MockAttendance[] = [];

    records.forEach(rec => {
      const existingIdx = store.attendance.findIndex(a => a.studentId === rec.studentId && a.date === rec.date);
      if (existingIdx !== -1) {
        store.attendance[existingIdx] = {
          ...store.attendance[existingIdx],
          status: rec.status,
          markedById: rec.markedById,
          createdAt: new Date().toISOString()
        };
        results.push(store.attendance[existingIdx]);
      } else {
        const newAtt: MockAttendance = {
          id: `att-${rec.studentId}-${rec.date}`,
          date: rec.date,
          status: rec.status,
          studentId: rec.studentId,
          markedById: rec.markedById,
          createdAt: new Date().toISOString()
        };
        store.attendance.push(newAtt);
        results.push(newAtt);
      }
    });

    saveMockDB(store);
    return results;
  },

  // --- TEACHERS ---
  async getTeachers(): Promise<any[]> {
    if (prisma) {
      return prisma.teacher.findMany({
        include: { user: true, classes: true }
      });
    }
    const store = loadMockDB();
    return store.teachers.map(t => {
      const user = store.users.find(u => u.id === t.userId);
      const classes = store.classes.filter(c => t.classIds.includes(c.id));
      return {
        ...t,
        user,
        classes
      };
    });
  },

  async getTeacherByUserId(userId: string): Promise<any | null> {
    if (prisma) {
      return prisma.teacher.findUnique({
        where: { userId },
        include: { classes: true, user: true }
      });
    }
    const store = loadMockDB();
    const t = store.teachers.find(teacher => teacher.userId === userId);
    if (!t) return null;
    const user = store.users.find(u => u.id === t.userId);
    const classes = store.classes.filter(c => t.classIds.includes(c.id));
    return {
      ...t,
      user,
      classes
    };
  },

  async createTeacher(data: { name: string; email: string; employeeId: string; phone?: string; classIds: string[] }): Promise<any> {
    if (prisma) {
      const user = await prisma.user.create({
        data: {
          email: data.email,
          name: data.name,
          password: 'teacher123',
          role: 'TEACHER'
        }
      });
      return prisma.teacher.create({
        data: {
          userId: user.id,
          employeeId: data.employeeId,
          phone: data.phone,
          classes: {
            connect: data.classIds.map(id => ({ id }))
          }
        }
      });
    }

    const store = loadMockDB();
    const newUserId = `user-teacher-${Date.now()}`;
    const newTeacherId = `teacher-${Date.now()}`;

    const newUser: MockUser = {
      id: newUserId,
      email: data.email,
      name: data.name,
      role: 'TEACHER',
      passwordHash: 'teacher123'
    };

    const newTeacher: MockTeacher = {
      id: newTeacherId,
      userId: newUserId,
      employeeId: data.employeeId,
      phone: data.phone || '',
      classIds: data.classIds
    };

    store.users.push(newUser);
    store.teachers.push(newTeacher);
    saveMockDB(store);

    return {
      ...newTeacher,
      user: newUser,
      classes: store.classes.filter(c => data.classIds.includes(c.id))
    };
  },

  async registerTeacher(data: { name: string; email: string; phone: string; passwordHash: string; classId: string; employeeId: string }): Promise<any> {
    if (prisma) {
      const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
      if (existingUser) {
        throw new Error('Email is already registered');
      }

      const user = await prisma.user.create({
        data: {
          email: data.email,
          name: data.name,
          password: data.passwordHash,
          role: 'TEACHER'
        }
      });

      const teacher = await prisma.teacher.create({
        data: {
          userId: user.id,
          employeeId: data.employeeId,
          phone: data.phone,
          classes: {
            connect: [{ id: data.classId }]
          }
        }
      });

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        roleDetails: {
          ...teacher,
          user
        }
      };
    }

    const store = loadMockDB();
    
    const existingUser = store.users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (existingUser) {
      throw new Error('Email is already registered');
    }

    const newUserId = `user-teacher-${Date.now()}`;
    const newUser: MockUser = {
      id: newUserId,
      email: data.email,
      name: data.name,
      role: 'TEACHER',
      passwordHash: data.passwordHash
    };

    const newTeacher: MockTeacher = {
      id: `teacher-${Date.now()}`,
      userId: newUserId,
      employeeId: data.employeeId,
      phone: data.phone,
      classIds: [data.classId]
    };

    store.users.push(newUser);
    store.teachers.push(newTeacher);
    saveMockDB(store);

    return {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      roleDetails: {
        ...newTeacher,
        user: newUser,
        classes: store.classes.filter(c => c.id === data.classId)
      }
    };
  },

  async registerAdmin(data: { name: string; email: string; phone: string; passwordHash: string }): Promise<any> {
    if (prisma) {
      const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
      if (existingUser) {
        throw new Error('Email is already registered');
      }

      const user = await prisma.user.create({
        data: {
          email: data.email,
          name: data.name,
          password: data.passwordHash,
          role: 'ADMIN'
        }
      });

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      };
    }

    const store = loadMockDB();

    const existingUser = store.users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (existingUser) {
      throw new Error('Email is already registered');
    }

    const newUserId = `user-admin-${Date.now()}`;
    const newUser: MockUser = {
      id: newUserId,
      email: data.email,
      name: data.name,
      role: 'ADMIN',
      passwordHash: data.passwordHash
    };

    store.users.push(newUser);
    saveMockDB(store);

    return {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role
    };
  },

  // --- PARENTS ---
  async getParentByUserId(userId: string): Promise<any | null> {
    if (prisma) {
      const parent = await prisma.parent.findUnique({
        where: { userId },
        include: { user: true, students: { include: { class: true } } }
      });
      if (!parent) return null;

      // Automatically link and fetch any students whose parent's phone number matches
      const allStudentsWithPhone = await prisma.student.findMany({
        where: {
          OR: [
            { parentId: parent.id },
            {
              parent: {
                phone: parent.phone
              }
            }
          ]
        },
        include: { class: true }
      });

      for (const s of allStudentsWithPhone) {
        if (s.parentId !== parent.id) {
          await prisma.student.update({
            where: { id: s.id },
            data: { parentId: parent.id }
          });
        }
      }

      return {
        ...parent,
        students: allStudentsWithPhone
      };
    }

    const store = loadMockDB();
    const parent = store.parents.find(p => p.userId === userId);
    if (!parent) return null;
    const user = store.users.find(u => u.id === parent.userId);

    // Auto-match students whose parent's phone number matches this parent's phone number
    store.students.forEach(s => {
      if (s.parentId) {
        const studentParent = store.parents.find(p => p.id === s.parentId);
        if (studentParent && studentParent.phone === parent.phone && s.parentId !== parent.id) {
          s.parentId = parent.id;
        }
      }
    });

    saveMockDB(store);

    const students = store.students
      .filter(s => s.parentId === parent.id)
      .map(s => ({
        ...s,
        class: store.classes.find(c => c.id === s.classId)
      }));

    return {
      ...parent,
      user,
      students
    };
  },

  async registerParent(data: { name: string; email: string; phone: string; passwordHash: string; classId: string; rollNumber: string }): Promise<any> {
    if (prisma) {
      // 1. Find if user with this email already exists
      const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
      if (existingUser) {
        throw new Error('Email is already registered');
      }

      // 2. Find the student by classId and rollNumber
      const student = await prisma.student.findFirst({
        where: {
          classId: data.classId,
          rollNumber: data.rollNumber
        }
      });
      if (!student) {
        throw new Error('Student not found with this Class and Roll Number');
      }

      // 3. Create the parent User
      const user = await prisma.user.create({
        data: {
          email: data.email,
          name: data.name,
          password: data.passwordHash,
          role: 'PARENT'
        }
      });

      // 4. Create the Parent record, or check if there is an existing placeholder parent with the same phone
      let parent = await prisma.parent.findFirst({
        where: { phone: data.phone }
      });

      if (parent) {
        // If a placeholder parent exists, update it to point to the new registered user
        parent = await prisma.parent.update({
          where: { id: parent.id },
          data: { userId: user.id }
        });
      } else {
        parent = await prisma.parent.create({
          data: {
            userId: user.id,
            phone: data.phone
          }
        });
      }

      // 5. Link the student to this parent
      await prisma.student.update({
        where: { id: student.id },
        data: { parentId: parent.id }
      });

      // Link any other siblings that might be under placeholder accounts with this phone
      const siblingPlaceholderUsers = await prisma.user.findMany({
        where: {
          email: {
            startsWith: `parent.${data.phone.replace(/[^0-9]/g, '')}@`
          }
        }
      });

      for (const placeholderUser of siblingPlaceholderUsers) {
        const siblingParent = await prisma.parent.findUnique({ where: { userId: placeholderUser.id } });
        if (siblingParent) {
          await prisma.student.updateMany({
            where: { parentId: siblingParent.id },
            data: { parentId: parent.id }
          });
        }
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        roleDetails: {
          ...parent,
          user,
          students: [student]
        }
      };
    }

    // Showcase/Mock DB mode
    const store = loadMockDB();

    // 1. Find if email already exists
    const existingUser = store.users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (existingUser) {
      throw new Error('Email is already registered');
    }

    // 2. Find the student by class and roll number
    const student = store.students.find(s => s.classId === data.classId && s.rollNumber === data.rollNumber);
    if (!student) {
      throw new Error('Student not found with this Class and Roll Number');
    }

    // 3. Create parent user
    const newUserId = `user-parent-${Date.now()}`;
    const newUser: MockUser = {
      id: newUserId,
      email: data.email,
      name: data.name,
      role: 'PARENT',
      passwordHash: data.passwordHash
    };
    store.users.push(newUser);

    // 4. Create or update Parent record
    let parent = store.parents.find(p => p.phone === data.phone);
    if (parent) {
      const oldUserId = parent.userId;
      parent.userId = newUserId;
      store.users = store.users.filter(u => u.id !== oldUserId);
    } else {
      parent = {
        id: `parent-${Date.now()}`,
        userId: newUserId,
        phone: data.phone,
        studentId: student.id
      };
      store.parents.push(parent);
    }

    // 5. Link student
    student.parentId = parent.id;

    // Link any other students that were linked to placeholder parents with this same phone number
    store.students.forEach(s => {
      if (s.parentId) {
        const p = store.parents.find(parentRec => parentRec.id === s.parentId);
        if (p && p.phone === data.phone) {
          s.parentId = parent!.id;
        }
      }
    });

    saveMockDB(store);

    const mappedStudents = store.students
      .filter(s => s.parentId === parent!.id)
      .map(s => ({
        ...s,
        class: store.classes.find(c => c.id === s.classId)
      }));

    return {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      roleDetails: {
        ...parent,
        user: newUser,
        students: mappedStudents
      }
    };
  },

  // --- NOTIFICATIONS ---
  async getNotifications(): Promise<any[]> {
    if (prisma) {
      return prisma.notification.findMany({
        include: { student: true }
      });
    }
    const store = loadMockDB();
    return store.notifications.map(n => ({
      ...n,
      student: store.students.find(s => s.id === n.studentId)
    }));
  },

  async getNotificationsByStudent(studentId: string): Promise<any[]> {
    if (prisma) {
      return prisma.notification.findMany({
        where: { studentId }
      });
    }
    const store = loadMockDB();
    return store.notifications.filter(n => n.studentId === studentId);
  },

  async createNotification(data: { type: 'SMS' | 'WHATSAPP'; phone: string; message: string; studentId: string; attendanceId?: string }): Promise<any> {
    if (prisma) {
      return prisma.notification.create({
        data: {
          type: data.type,
          status: 'SENT',
          phone: data.phone,
          message: data.message,
          studentId: data.studentId,
          attendanceId: data.attendanceId || null
        }
      });
    }

    const store = loadMockDB();
    const newNotif: MockNotification = {
      id: `notif-${Date.now()}`,
      type: data.type,
      status: 'SENT',
      phone: data.phone,
      message: data.message,
      studentId: data.studentId,
      attendanceId: data.attendanceId || '',
      createdAt: new Date().toISOString()
    };

    store.notifications.push(newNotif);
    saveMockDB(store);
    return newNotif;
  }
};
