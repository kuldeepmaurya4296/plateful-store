import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Table } from '@/lib/db/models/Table';
import { Booking } from '@/lib/db/models/Booking';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser || !['owner', 'manager', 'superadmin'].includes(sessionUser.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    await dbConnect();
    const { id } = await params;

    const table = await Table.findOne({ id });
    if (!table) {
      return NextResponse.json({ error: 'Table not found' }, { status: 404 });
    }

    if (sessionUser.role !== 'superadmin' && sessionUser.restaurantId !== table.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (table.activeSession || table.status === 'occupied' || table.status === 'billing') {
      return NextResponse.json(
        { error: 'Cannot remove table with an active dining session or pending bill.' },
        { status: 400 }
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const futureBooking = await Booking.findOne({
      restaurantId: table.restaurantId,
      tableNumber: table.number,
      date: { $gte: todayStr },
      status: { $in: ['pending', 'confirmed'] },
    }).lean();

    if (futureBooking) {
      return NextResponse.json(
        { error: 'Cannot remove table that has upcoming confirmed or pending reservations.' },
        { status: 400 }
      );
    }

    await Table.deleteOne({ id });
    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
