import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const date = searchParams.get('date');
    const studentId = searchParams.get('studentId');

    if (studentId) {
      const records = await db.getAttendanceByStudent(studentId);
      return NextResponse.json(records);
    }

    if (!classId || !date) {
      return NextResponse.json({ message: 'classId and date (or studentId) are required parameters' }, { status: 400 });
    }

    const records = await db.getAttendance(classId, date);
    return NextResponse.json(records);
  } catch (e: any) {
    console.error('Failed to fetch attendance:', e);
    return NextResponse.json({ message: e.message || 'Error fetching attendance' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Support both single record and array of records (for bulk sync)
    const records = Array.isArray(body) ? body : [body];

    if (records.length === 0) {
      return NextResponse.json({ message: 'No records provided' }, { status: 400 });
    }

    // Validate that each record has required fields
    for (const rec of records) {
      if (!rec.studentId || !rec.status || !rec.date || !rec.markedById) {
        return NextResponse.json({ message: 'studentId, status, date, and markedById are required for all records' }, { status: 400 });
      }
    }

    // Mark attendance in database
    const savedRecords = await db.markAttendance(records);

    // After successfully marking attendance, trigger simulated notifications for absent students
    const students = await db.getStudents();
    
    for (const rec of records) {
      if (rec.status === 'ABSENT') {
        const student = students.find((s: any) => s.id === rec.studentId);
        
        if (student && student.parent && student.parent.phone) {
          const parentPhone = student.parent.phone;
          const parentName = student.parent.user?.name || 'Parent';
          const studentName = student.name;
          const dateStr = rec.date;
          
          // Formulate simulated notification message
          const message = `Dear ${parentName}, your child ${studentName} was absent today (${dateStr}) at school. Please contact the teacher if you have any questions. - EduTrack`;

          // Log in notifications table
          const attendanceRecord = savedRecords.find(a => a.studentId === rec.studentId);
          await db.createNotification({
            type: 'SMS',
            phone: parentPhone,
            message,
            studentId: rec.studentId,
            attendanceId: attendanceRecord?.id || undefined
          });

          // Post to simulation log (server-side print or local notification API trigger)
          console.log(`[SMS SIMULATION] To: ${parentPhone} | Message: "${message}"`);
        }
      }
    }

    return NextResponse.json({
      message: 'Attendance saved successfully',
      count: savedRecords.length,
      records: savedRecords
    });

  } catch (e: any) {
    console.error('Failed to mark attendance:', e);
    return NextResponse.json({ message: e.message || 'Error marking attendance' }, { status: 500 });
  }
}
