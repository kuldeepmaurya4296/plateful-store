import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Notification } from '@/lib/db/models/Notification';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const existing = await Notification.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }
    if (user.role !== 'superadmin' && existing.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const notification = await Notification.findOneAndUpdate(
      { id }, 
      { isRead: true }, 
      { new: true }
    ).lean();

    return NextResponse.json(notification);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
