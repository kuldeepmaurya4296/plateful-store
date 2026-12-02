import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Notification } from '@/lib/db/models/Notification';
import { User } from '@/lib/db/models/User';
import { requireAuthRoles } from '@/lib/auth/serverAuth';
import { sseManager } from '@/lib/realtime/sseManager';

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager', 'captain']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { title, message, targetRole, restaurantId } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });
    }

    const effectiveRestaurantId = auth.user.role === 'superadmin' 
      ? (restaurantId || auth.user.restaurantId) 
      : auth.user.restaurantId;

    const userFilter: Record<string, unknown> = {};
    if (auth.user.role !== 'superadmin' && effectiveRestaurantId) {
      userFilter.restaurantId = effectiveRestaurantId;
    }

    if (targetRole && targetRole !== 'all') {
      userFilter.role = targetRole;
    } else if (auth.user.role === 'captain') {
      // Captain SOS alerts target managers, cashiers and owners of the restaurant
      userFilter.role = { $in: ['manager', 'owner', 'cashier'] };
    }

    const targetUsers = await User.find(userFilter, { id: 1 }).lean();

    const notificationsToCreate = targetUsers.map(user => ({
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: user.id,
      title,
      message,
      type: 'broadcast',
      isRead: false,
      createdAt: new Date().toISOString()
    }));

    if (notificationsToCreate.length > 0) {
      await Notification.insertMany(notificationsToCreate);
    }

    // Broadcast in real-time via SSE
    if (effectiveRestaurantId) {
      sseManager.broadcast(effectiveRestaurantId, {
        type: 'notification:new',
        data: { title, message, from: auth.user.name || auth.user.username },
        timestamp: new Date().toISOString()
      });
    }

    return NextResponse.json({
      success: true,
      broadcastCount: notificationsToCreate.length,
      title,
      targetRole: targetRole || 'staff'
    }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
