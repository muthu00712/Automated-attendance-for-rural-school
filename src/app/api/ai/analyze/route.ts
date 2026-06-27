import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { analyzeStudentAttendanceRisk, generateAttendanceReportSummary } from '@/lib/gemini';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action'); // 'risk' or 'summary'

    if (action === 'risk') {
      const studentId = searchParams.get('studentId');
      if (!studentId) {
        return NextResponse.json({ message: 'studentId is required for risk analysis' }, { status: 400 });
      }

      // Fetch student info
      const students = await db.getStudents();
      const student = students.find((s: any) => s.id === studentId);
      if (!student) {
        return NextResponse.json({ message: 'Student not found' }, { status: 404 });
      }

      // Fetch student attendance history
      const allAttendance = await db.getAllAttendance();
      const history = allAttendance
        .filter((a: any) => a.studentId === studentId)
        .map((a: any) => ({
          date: a.date,
          status: a.status
        }))
        .sort((a, b) => b.date.localeCompare(a.date)); // Sort descending by date

      const riskResult = await analyzeStudentAttendanceRisk(studentId, student.name, history);
      return NextResponse.json(riskResult);

    } else if (action === 'summary') {
      const classId = searchParams.get('classId');
      const date = searchParams.get('date');

      if (!classId || !date) {
        return NextResponse.json({ message: 'classId and date are required for report summary' }, { status: 400 });
      }

      // Fetch class details
      const cls = await db.getClassById(classId);
      if (!cls) {
        return NextResponse.json({ message: 'Class not found' }, { status: 404 });
      }

      // Fetch attendance records for this class on this date
      const attendanceRecords = await db.getAttendance(classId, date);
      const absentees = attendanceRecords
        .filter((a: any) => a.status === 'ABSENT')
        .map((a: any) => a.student?.name || 'Unknown Student');

      // Fetch all historical attendance for this class to compute average attendance rate
      const allAttendance = await db.getAllAttendance();
      const classStudentIds = cls.students.map((s: any) => s.id);
      const classHistoricalAttendance = allAttendance.filter((a: any) => classStudentIds.includes(a.studentId));

      const totalRecords = classHistoricalAttendance.length;
      const presentOrLateRecords = classHistoricalAttendance.filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE').length;
      const avgRate = totalRecords > 0 ? (presentOrLateRecords / totalRecords) * 100 : 90;

      const summaryStats = {
        totalStudents: cls.students.length,
        presentToday: attendanceRecords.filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE').length,
        absentToday: absentees.length,
        avgAttendanceRate: avgRate
      };

      const summaryResult = await generateAttendanceReportSummary(cls.name, summaryStats, absentees);
      return NextResponse.json(summaryResult);

    } else {
      return NextResponse.json({ message: 'Invalid action. Must be "risk" or "summary"' }, { status: 400 });
    }

  } catch (e: any) {
    console.error('AI route error:', e);
    return NextResponse.json({ message: e.message || 'Error processing AI request' }, { status: 500 });
  }
}
