import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Order } from '@/lib/db/models/Order';
import { sseManager } from '@/lib/realtime/sseManager';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager', 'cashier', 'captain', 'head_chef']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { status, rejectionReason } = body;

    const order = await Order.findOne({ id });
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Tenant check
    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== order.restaurantId) {
      return NextResponse.json({ error: 'Forbidden: Access to this restaurant order is denied.' }, { status: 403 });
    }

    order.status = status;
    if (rejectionReason) {
      order.rejectionReason = rejectionReason;
    }
    await order.save();

    if (order.restaurantId) {
      sseManager.broadcast(order.restaurantId, {
        type: 'order:status',
        data: { id: order.id, status: order.status, order: order.toObject() },
        timestamp: new Date().toISOString()
      });
    }

    return NextResponse.json(order);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
