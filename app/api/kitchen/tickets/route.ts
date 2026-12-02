import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { KitchenTicket } from '@/lib/db/models/KitchenTicket';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const restaurantId = sessionUser.role === 'superadmin' 
      ? searchParams.get('restaurantId') || 'r1'
      : sessionUser.restaurantId || 'r1';

    const includeRecalled = searchParams.get('includeRecalled') === 'true';

    // Active tickets: pending, preparing, ready
    const activeTickets = await KitchenTicket.find({
      restaurantId,
      status: { $in: ['pending', 'preparing', 'ready'] }
    }).sort({ isUrgentPreorder: -1, createdAt: 1 }).lean();

    // Recalled / recently completed within 10 minutes
    let recallableTickets: unknown[] = [];
    if (includeRecalled) {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      recallableTickets = await KitchenTicket.find({
        restaurantId,
        $or: [
          { status: 'ready', readyAt: { $gte: tenMinutesAgo } },
          { status: 'completed', completedAt: { $gte: tenMinutesAgo } }
        ]
      }).sort({ updatedAt: -1 }).limit(10).lean();
    }

    return NextResponse.json({
      tickets: activeTickets,
      recalled: recallableTickets
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const restaurantId = sessionUser.role === 'superadmin'
      ? body.restaurantId || 'r1'
      : sessionUser.restaurantId || 'r1';

    const latestTicket = await KitchenTicket.findOne({ restaurantId }).sort({ serialNumber: -1 }).lean();
    const nextSerial = latestTicket ? (latestTicket as { serialNumber?: number }).serialNumber! + 1 : 1;

    const ticket = await KitchenTicket.create({
      id: `kt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      serialNumber: nextSerial,
      restaurantId,
      orderId: body.orderId,
      source: body.source || 'dine_in',
      tableNumber: body.tableNumber,
      customerName: body.customerName,
      items: body.items || [],
      preparationNote: body.preparationNote,
      isUrgentPreorder: Boolean(body.isUrgentPreorder),
      status: 'pending'
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
