import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Order } from '@/lib/db/models/Order';
import { getAuthSession, requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const order = await Order.findOne({ id }).lean();
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (user.role === 'customer') {
      const ownsOrder = order.userId === user.id || order.customerId === user.id;
      if (!ownsOrder) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role !== 'superadmin' && user.restaurantId !== order.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(order);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager', 'cashier', 'captain', 'head_chef']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const existing = await Order.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== existing.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const safeUpdate = { ...body };
    delete safeUpdate.id;
    if (auth.user.role !== 'superadmin') {
      delete safeUpdate.restaurantId;
    }

    const updated = await Order.findOneAndUpdate({ id }, safeUpdate, { new: true }).lean();
    return NextResponse.json(updated);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const existing = await Order.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== existing.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Order.findOneAndDelete({ id });
    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
