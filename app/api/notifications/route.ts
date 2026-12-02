import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Notification } from '@/lib/db/models/Notification';
import { getAuthSession, requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const requestedUserId = searchParams.get('userId');

    const filter: Record<string, unknown> = {};
    filter.userId = user.role === 'superadmin' && requestedUserId ? requestedUserId : user.id;

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(notifications);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager', 'captain', 'head_chef', 'cashier', 'customer']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const targetUserId = auth.user.role === 'customer' ? auth.user.id : (body.userId || auth.user.id);

    const notification = await Notification.create({
      ...body,
      id: body.id || `n_${Date.now()}`,
      userId: targetUserId
    });
    return NextResponse.json(notification, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
