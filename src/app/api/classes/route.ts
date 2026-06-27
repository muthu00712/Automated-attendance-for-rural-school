import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const classes = await db.getClasses();
    return NextResponse.json(classes);
  } catch (e: any) {
    console.error('Failed to get classes:', e);
    return NextResponse.json({ message: e.message || 'Error fetching classes' }, { status: 500 });
  }
}
