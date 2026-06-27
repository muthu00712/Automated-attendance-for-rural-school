import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const teachers = await db.getTeachers();
    return NextResponse.json(teachers);
  } catch (e: any) {
    console.error('Failed to get teachers:', e);
    return NextResponse.json({ message: e.message || 'Error fetching teachers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, employeeId, phone, classIds } = body;

    if (!name || !email || !employeeId || !classIds || classIds.length === 0) {
      return NextResponse.json({ message: 'Name, email, employeeId, and classIds are required' }, { status: 400 });
    }

    const teacher = await db.createTeacher({
      name,
      email,
      employeeId,
      phone,
      classIds
    });

    return NextResponse.json(teacher, { status: 201 });
  } catch (e: any) {
    console.error('Failed to create teacher:', e);
    return NextResponse.json({ message: e.message || 'Error creating teacher' }, { status: 500 });
  }
}
