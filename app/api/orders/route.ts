import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Order } from '@/lib/db/models/Order';
import { KitchenTicket } from '@/lib/db/models/KitchenTicket';
import { sseManager } from '@/lib/realtime/sseManager';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized: Authentication required.' }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const filter: Record<string, unknown> = {};

    if (sessionUser.role === 'customer') {
      filter.$or = [
        { customerPhone: sessionUser.phone || '__none__' },
        { customerName: sessionUser.name || sessionUser.username }
      ];
    } else if (sessionUser.role === 'superadmin') {
      const qRest = searchParams.get('restaurantId');
      if (qRest) filter.restaurantId = qRest;
    } else {
      filter.restaurantId = sessionUser.restaurantId || 'r1';
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(orders);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const sessionUser = await getAuthSession();

    if (!body.restaurantId && sessionUser?.restaurantId) {
      body.restaurantId = sessionUser.restaurantId;
    }

    if (!body.restaurantId) {
      return NextResponse.json({ error: 'restaurantId is required.' }, { status: 400 });
    }

    if (!body.id) {
      body.id = `o_${Date.now()}`;
    }

    const order = await Order.create(body);

    // Automatically push order ticket to Kitchen KOT Kiosk Board
    try {
      const latestTicket = await KitchenTicket.findOne({ restaurantId: order.restaurantId })
        .sort({ serialNumber: -1 })
        .lean();
      const nextSerial = latestTicket ? (latestTicket as { serialNumber?: number }).serialNumber! + 1 : 1;

      await KitchenTicket.create({
        id: `kt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        serialNumber: nextSerial,
        restaurantId: order.restaurantId,
        orderId: order.id,
        source: order.type === 'dine-in' ? 'dine_in' : 'online',
        tableNumber: order.tableNumber,
        customerName: order.customerName,
        items: (order.items || []).map((i: { name: string; quantity: number }) => ({
          name: i.name,
          quantity: i.quantity,
          notes: body.preparationNote || '',
        })),
        preparationNote: body.preparationNote || '',
        isUrgentPreorder: false,
        status: 'pending',
      });
    } catch (ktErr) {
      console.error('Non-fatal KOT sync error:', ktErr);
    }

    if (order.restaurantId) {
      sseManager.broadcast(order.restaurantId, {
        type: 'order:new',
        data: order.toObject ? order.toObject() : order,
        timestamp: new Date().toISOString()
      });
    }

    return NextResponse.json(order, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
