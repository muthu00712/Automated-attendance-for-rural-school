import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');

    let notifications;
    if (studentId) {
      notifications = await db.getNotificationsByStudent(studentId);
    } else {
      notifications = await db.getNotifications();
    }

    return NextResponse.json(notifications);
  } catch (e: any) {
    console.error('Failed to get notifications:', e);
    return NextResponse.json({ message: e.message || 'Error fetching notifications' }, { status: 500 });
  }
}
