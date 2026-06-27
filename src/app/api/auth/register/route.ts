import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, password, classId, rollNumber, employeeId, role } = body;

    // Default to PARENT if role is not specified
    const userRole = role || 'PARENT';

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { message: 'Name, Email, Mobile Number, and Password are required' },
        { status: 400 }
      );
    }

    let result;

    if (userRole === 'ADMIN') {
      result = await db.registerAdmin({
        name,
        email,
        phone,
        passwordHash: password
      });
      return NextResponse.json({
        message: 'Admin registered successfully',
        user: result
      }, { status: 201 });
    }

    if (userRole === 'TEACHER') {
      if (!classId || !employeeId) {
        return NextResponse.json(
          { message: 'Class and Employee ID are required for Teachers' },
          { status: 400 }
        );
      }
      result = await db.registerTeacher({
        name,
        email,
        phone,
        passwordHash: password,
        classId,
        employeeId
      });
      return NextResponse.json({
        message: 'Teacher registered successfully',
        user: result
      }, { status: 201 });
    }

    if (userRole === 'PARENT') {
      if (!classId || !rollNumber) {
        return NextResponse.json(
          { message: 'Class and Roll Number are required for Parents' },
          { status: 400 }
        );
      }
      result = await db.registerParent({
        name,
        email,
        phone,
        passwordHash: password,
        classId,
        rollNumber
      });
      return NextResponse.json({
        message: 'Parent registered successfully',
        user: result
      }, { status: 201 });
    }

    return NextResponse.json(
      { message: 'Invalid role provided' },
      { status: 400 }
    );

  } catch (e: any) {
    console.error('Registration error:', e);
    return NextResponse.json(
      { message: e.message || 'An error occurred during registration' },
      { status: 400 }
    );
  }
}
