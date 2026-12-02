import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Booking } from '@/lib/db/models/Booking';
import { Table } from '@/lib/db/models/Table';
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
      filter.userId = sessionUser.id;
    } else if (sessionUser.role === 'superadmin') {
      const qRest = searchParams.get('restaurantId');
      if (qRest) filter.restaurantId = qRest;
    } else {
      filter.restaurantId = sessionUser.restaurantId || 'r1';
    }

    const bookings = await Booking.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(bookings);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized: Sign in to book a table.' }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();

    if (!body.id) {
      body.id = `b_${Date.now()}`;
    }
    const isStaff = ['owner', 'manager', 'captain', 'cashier', 'superadmin'].includes(sessionUser.role);
    body.userId = isStaff && body.userId ? body.userId : sessionUser.id;
    body.userName = body.userName || sessionUser.name || sessionUser.username;

    const restaurantId =
      sessionUser.role === 'superadmin'
        ? (body.restaurantId || 'r1')
        : isStaff
          ? (sessionUser.restaurantId || 'r1')
          : (body.restaurantId || 'r1');
    body.restaurantId = restaurantId;

    // Validate capacity lock if tableNumber is specified
    if (body.tableNumber) {
      const table = await Table.findOne({ restaurantId, number: body.tableNumber });
      if (table) {
        const partySize = Number(body.partySize) || 2;
        if (table.capacity < partySize) {
          return NextResponse.json({ error: 'Selected table capacity is smaller than party size.' }, { status: 400 });
        }

        const todayStr = new Date().toISOString().split('T')[0];
        if (body.date === todayStr && table.status === 'available') {
          table.status = 'booked_later';
          table.upcomingBooking = {
            bookingId: body.id,
            customerName: body.userName,
            partySize,
            timeSlot: body.timeSlot,
            startsInMinutes: 60,
            hasPreOrder: Boolean(body.preOrderItems && body.preOrderItems.length > 0),
          };
          await table.save();

          sseManager.broadcast(restaurantId, {
            type: 'table:status',
            data: table.toObject ? table.toObject() : table,
            timestamp: new Date().toISOString()
          });
        }
      }
    }

    const booking = await Booking.create(body);
    sseManager.broadcast(restaurantId, {
      type: 'booking:update',
      data: booking.toObject ? booking.toObject() : booking,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
