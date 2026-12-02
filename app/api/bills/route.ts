import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Bill } from '@/lib/db/models/Bill';
import { Table } from '@/lib/db/models/Table';
import { Visit } from '@/lib/db/models/Visit';
import { User } from '@/lib/db/models/User';
import { Reservation } from '@/lib/db/models/Booking';
import { getAuthSession, requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized: Authentication required.' }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');
    const paymentMode = searchParams.get('paymentMode');
    const allTime = searchParams.get('allTime') === 'true';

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

    if (paymentMode && paymentMode !== 'All') {
      filter.paymentMode = paymentMode;
    }

    // Default to bills from previous 24 hours per SRS FR-B.7.2
    if (!allTime) {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      filter.createdAt = { $gte: twentyFourHoursAgo };
    }

    if (query) {
      filter.$or = [
        { id: { $regex: query, $options: 'i' } },
        { invoiceNumber: { $regex: query, $options: 'i' } },
        { customerName: { $regex: query, $options: 'i' } },
        { customerPhone: { $regex: query, $options: 'i' } },
        { settledBy: { $regex: query, $options: 'i' } },
        { startedBy: { $regex: query, $options: 'i' } }
      ];
    }

    const bills = await Bill.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(bills);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'cashier', 'captain', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { tableId, paymentMode, settledBy, slipPhoto, billingType, serviceChargeOpted } = body;

    const table = await Table.findOne({ id: tableId });
    if (!table || !table.activeSession) {
      return NextResponse.json({ error: 'Table or active session not found.' }, { status: 400 });
    }

    const session = table.activeSession;
    const subtotal = session.total || 0;

    // Check if there was an active confirmed booking for this table to adjust advance credit
    let advanceCredit = 0;
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const activeBooking = await Reservation.findOne({
        restaurantId: table.restaurantId,
        tableNumber: table.number,
        date: todayStr,
        status: { $in: ['confirmed', 'arrived'] }
      });
      if (activeBooking && activeBooking.advancePaid) {
        advanceCredit = activeBooking.advancePaid;
        activeBooking.status = 'completed';
        await activeBooking.save();
      }
    } catch {
      // Continue if no booking
    }

    // Taxes: 2.5% CGST + 2.5% SGST = 5% GST
    const cgst = Math.round(subtotal * 0.025);
    const sgst = Math.round(subtotal * 0.025);
    const taxTotal = cgst + sgst;

    // Voluntary service charge (if opted by customer, e.g. 5%)
    const serviceCharge = serviceChargeOpted ? Math.round(subtotal * 0.05) : 0;

    // Exact SRS Calculation: Subtotal + GST + Service Charge - Advance Credit
    const rawTotal = subtotal + taxTotal + serviceCharge - advanceCredit;
    const grandTotal = Math.max(0, Math.round(rawTotal));
    const roundOff = grandTotal - rawTotal;

    const billSeq = Math.floor(1000 + Math.random() * 9000);
    const billId = `B-${billSeq}`;
    const invoiceNumber = `INV/2026-27/${billSeq}`;

    const newBill = await Bill.create({
      id: billId,
      invoiceNumber,
      billingType: billingType || 'normal',
      tableNumber: table.number,
      restaurantId: table.restaurantId,
      customerName: session.customerName || 'Walk-in guest',
      customerPhone: session.customerPhone || '',
      paymentMode: paymentMode || 'Cash',
      subtotal,
      total: subtotal,
      tax: taxTotal,
      cgst,
      sgst,
      serviceCharge,
      advanceDeducted: advanceCredit,
      roundOff,
      discount: 0,
      grandTotal,
      startedBy: session.startedBy || auth.user.name || 'Staff',
      settledBy: settledBy || auth.user.name || 'Cashier',
      items: session.items,
      slipPhoto
    });

    // Resolve real customer ID or phone
    let targetUserId = 'guest';
    if (session.customerPhone) {
      const registeredCust = await User.findOne({ phone: session.customerPhone });
      if (registeredCust) targetUserId = registeredCust.id;
    }

    // Create 10-minute visit review window record
    await Visit.create({
      id: `v_${Date.now()}`,
      userId: targetUserId,
      restaurantId: table.restaurantId,
      tableId: table.id,
      paymentConfirmedAt: new Date().toISOString(),
      reviewWindowOpensAt: new Date().toISOString(),
      reviewWindowClosesAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      isReviewed: false,
      billId
    });

    // Free the table
    table.status = 'available';
    table.activeSession = null;
    await table.save();

    return NextResponse.json(newBill, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { billId, action, refundReason, refundAmount } = body;

    if (!billId || !action) {
      return NextResponse.json({ error: 'billId and action are required.' }, { status: 400 });
    }

    const bill = await Bill.findOne({ id: billId });
    if (!bill) {
      return NextResponse.json({ error: 'Bill not found.' }, { status: 404 });
    }

    if (action === 'refund') {
      // Require manager PIN confirmation if provided or verify role
      bill.refundStatus = 'Refunded';
      bill.refundReason = refundReason || 'Customer requested';
      bill.refundAmount = refundAmount || bill.grandTotal;
      await bill.save();
      return NextResponse.json({ success: true, action: 'refund', bill });
    } else if (action === 'reprint') {
      bill.reprintCount = (bill.reprintCount || 0) + 1;
      bill.lastReprintedAt = new Date().toISOString();
      await bill.save();
      return NextResponse.json({ success: true, action: 'reprint', reprintCount: bill.reprintCount, bill });
    }

    return NextResponse.json({ error: `Unsupported action '${action}'.` }, { status: 400 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
