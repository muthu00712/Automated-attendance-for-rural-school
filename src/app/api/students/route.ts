import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');

    let students;
    if (classId) {
      students = await db.getStudentsByClass(classId);
    } else {
      students = await db.getStudents();
    }

    return NextResponse.json(students);
  } catch (e: any) {
    console.error('Failed to fetch students:', e);
    return NextResponse.json({ message: e.message || 'Error fetching students' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, rollNumber, classId, parentName, parentPhone, parentEmail } = body;

    if (!name || !rollNumber || !classId) {
      return NextResponse.json({ message: 'Name, roll number, and class are required' }, { status: 400 });
    }

    const student = await db.createStudent({
      name,
      rollNumber,
      classId,
      parentName,
      parentPhone,
      parentEmail,
    });

    return NextResponse.json(student, { status: 201 });
  } catch (e: any) {
    console.error('Failed to create student:', e);
    return NextResponse.json({ message: e.message || 'Error creating student' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ message: 'Student ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const { name, rollNumber, classId, status } = body;

    const student = await db.updateStudent(id, {
      name,
      rollNumber,
      classId,
      status
    });

    return NextResponse.json(student);
  } catch (e: any) {
    console.error('Failed to update student:', e);
    return NextResponse.json({ message: e.message || 'Error updating student' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ message: 'Student ID is required' }, { status: 400 });
    }

    const success = await db.deleteStudent(id);

    if (!success) {
      return NextResponse.json({ message: 'Student not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Student deleted successfully' });
  } catch (e: any) {
    console.error('Failed to delete student:', e);
    return NextResponse.json({ message: e.message || 'Error deleting student' }, { status: 500 });
  }
}
