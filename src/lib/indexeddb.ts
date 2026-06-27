export interface LocalClass {
  id: string;
  name: string;
  grade: string;
  section: string;
}

export interface LocalStudent {
  id: string;
  name: string;
  rollNumber: string;
  classId: string;
  parentId?: string | null;
  parentPhone?: string | null;
  status: string;
}

export interface LocalAttendance {
  id: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  studentId: string;
  studentName: string;
  classId: string;
  markedById: string;
  createdAt: string;
  synced: boolean;
}

export interface SyncQueueItem {
  id: string; // attendance temp id
  studentId: string;
  classId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  markedById: string;
  createdAt: string;
}

const DB_NAME = 'edutrack_local_db';
const DB_VERSION = 1;

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject('IndexedDB is only available in browser');
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = request.result;

      if (!db.objectStoreNames.contains('classes')) {
        db.createObjectStore('classes', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('students')) {
        const studentStore = db.createObjectStore('students', { keyPath: 'id' });
        studentStore.createIndex('classId', 'classId', { unique: false });
      }

      if (!db.objectStoreNames.contains('attendance')) {
        const attendanceStore = db.createObjectStore('attendance', { keyPath: 'id' });
        attendanceStore.createIndex('classIdDate', ['classId', 'date'], { unique: false });
        attendanceStore.createIndex('studentIdDate', ['studentId', 'date'], { unique: true });
      }

      if (!db.objectStoreNames.contains('sync_queue')) {
        db.createObjectStore('sync_queue', { keyPath: 'id' });
      }
    };
  });
}

// Classes operations
export async function saveLocalClasses(classes: LocalClass[]): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('classes', 'readwrite');
    const store = tx.objectStore('classes');
    classes.forEach((cls) => store.put(cls));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalClasses(): Promise<LocalClass[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('classes', 'readonly');
    const store = tx.objectStore('classes');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Students operations
export async function saveLocalStudents(students: LocalStudent[]): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('students', 'readwrite');
    const store = tx.objectStore('students');
    students.forEach((stu) => store.put(stu));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalStudents(classId?: string): Promise<LocalStudent[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('students', 'readonly');
    const store = tx.objectStore('students');
    
    if (classId) {
      const index = store.index('classId');
      const request = index.getAll(classId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    } else {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }
  });
}

// Attendance operations
export async function saveLocalAttendance(records: LocalAttendance[]): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('attendance', 'readwrite');
    const store = tx.objectStore('attendance');
    records.forEach((rec) => store.put(rec));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalAttendance(classId: string, date: string): Promise<LocalAttendance[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('attendance', 'readonly');
    const store = tx.objectStore('attendance');
    const request = store.getAll();
    request.onsuccess = () => {
      // Filter locally since compound index querying can be tricky in vanilla IndexedDB
      const filtered = request.result.filter(
        (rec: LocalAttendance) => rec.classId === classId && rec.date === date
      );
      resolve(filtered);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getLocalAttendanceForStudent(studentId: string): Promise<LocalAttendance[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('attendance', 'readonly');
    const store = tx.objectStore('attendance');
    const request = store.getAll();
    request.onsuccess = () => {
      const filtered = request.result.filter((rec: LocalAttendance) => rec.studentId === studentId);
      resolve(filtered);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getLocalAllAttendance(): Promise<LocalAttendance[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('attendance', 'readonly');
    const store = tx.objectStore('attendance');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Sync Queue operations
export async function queueAttendanceForSync(item: SyncQueueItem): Promise<void> {
  const db = await initDB();
  
  // Write to both sync queue and update local attendance record as unsynced
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['sync_queue', 'attendance', 'students'], 'readwrite');
    const queueStore = tx.objectStore('sync_queue');
    const attStore = tx.objectStore('attendance');
    const studentStore = tx.objectStore('students');

    queueStore.put(item);

    // Get student details to save to local attendance cache
    const studentRequest = studentStore.get(item.studentId);
    studentRequest.onsuccess = () => {
      const student = studentRequest.result as LocalStudent;
      const attRecord: LocalAttendance = {
        id: item.id,
        date: item.date,
        status: item.status,
        studentId: item.studentId,
        studentName: student ? student.name : 'Unknown Student',
        classId: item.classId,
        markedById: item.markedById,
        createdAt: item.createdAt,
        synced: false,
      };
      attStore.put(attRecord);
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('sync_queue', 'readonly');
    const store = tx.objectStore('sync_queue');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function removeFromSyncQueue(id: string): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['sync_queue', 'attendance'], 'readwrite');
    const queueStore = tx.objectStore('sync_queue');
    const attStore = tx.objectStore('attendance');

    queueStore.delete(id);

    // Update the local attendance item as synced
    const attRequest = attStore.get(id);
    attRequest.onsuccess = () => {
      const record = attRequest.result as LocalAttendance;
      if (record) {
        record.synced = true;
        attStore.put(record);
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllLocalData(): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['classes', 'students', 'attendance', 'sync_queue'], 'readwrite');
    tx.objectStore('classes').clear();
    tx.objectStore('students').clear();
    tx.objectStore('attendance').clear();
    tx.objectStore('sync_queue').clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
