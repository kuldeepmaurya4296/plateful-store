import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Booking } from '@/lib/db/models/Booking';
import { Table } from '@/lib/db/models/Table';
import { KitchenTicket } from '@/lib/db/models/KitchenTicket';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { status, tableNumber, preOrderHeld, date, timeSlot, preOrderItems } = body;

    const existingBooking = await Booking.findOne({ id });
    if (!existingBooking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const isStaff = ['owner', 'manager', 'captain', 'cashier', 'superadmin'].includes(sessionUser.role);
    if (!isStaff) {
      if (existingBooking.userId !== sessionUser.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      // Customers may only reschedule or update pre-orders on their own pending/confirmed bookings
      if (date) existingBooking.date = date;
      if (timeSlot) existingBooking.timeSlot = timeSlot;
      if (Array.isArray(preOrderItems)) existingBooking.preOrderItems = preOrderItems;
      if (status === 'declined' || status === 'cancelled') {
        existingBooking.status = status;
      }
      await existingBooking.save();
      return NextResponse.json(existingBooking);
    }

    if (sessionUser.role !== 'superadmin' && sessionUser.restaurantId !== existingBooking.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (status) existingBooking.status = status;
    if (tableNumber !== undefined) existingBooking.tableNumber = tableNumber;
    if (preOrderHeld !== undefined) existingBooking.preOrderHeld = preOrderHeld;
    if (date) existingBooking.date = date;
    if (timeSlot) existingBooking.timeSlot = timeSlot;

    await existingBooking.save();

    // If guest arrived, occupy table and release pre-order to Kitchen as Urgent KOT
    if (status === 'arrived') {
      const assignedNum = existingBooking.tableNumber;
      if (assignedNum) {
        const tbl = await Table.findOne({
          restaurantId: existingBooking.restaurantId,
          number: assignedNum,
        });
        if (tbl) {
          tbl.status = 'occupied';
          tbl.upcomingBooking = null;
          tbl.activeSession = {
            customerName: existingBooking.userName,
            customerPhone: '',
            startedBy: sessionUser.id,
            startedAt: new Date().toISOString(),
            items: existingBooking.preOrderItems || [],
            total: (existingBooking.preOrderItems || []).reduce(
              (acc: number, item: { price: number; quantity: number }) => acc + item.price * item.quantity,
              0
            ),
            preparationNote: existingBooking.specialRequest || 'Pre-booked guest arrived',
          };
          await tbl.save();
        }
      }

      if (existingBooking.preOrderItems && existingBooking.preOrderItems.length > 0 && !existingBooking.preOrderHeld) {
        const latestTicket = await KitchenTicket.findOne({
          restaurantId: existingBooking.restaurantId,
        })
          .sort({ serialNumber: -1 })
          .lean();
        const nextSerial = latestTicket ? (latestTicket as { serialNumber?: number }).serialNumber! + 1 : 1;

        await KitchenTicket.create({
          id: `kt_arrived_${Date.now()}`,
          serialNumber: nextSerial,
          restaurantId: existingBooking.restaurantId,
          source: 'preorder',
          tableNumber: existingBooking.tableNumber,
          customerName: existingBooking.userName,
          items: existingBooking.preOrderItems.map((i: { name: string; quantity: number }) => ({
            name: i.name,
            quantity: i.quantity,
            notes: 'RELEASED ON ARRIVAL',
          })),
          preparationNote: `GUEST ARRIVED — TABLE ${existingBooking.tableNumber || '?'} PRE-ORDER RELEASED`,
          isUrgentPreorder: true,
          status: 'pending',
        });
      }
    }

    return NextResponse.json(existingBooking);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
