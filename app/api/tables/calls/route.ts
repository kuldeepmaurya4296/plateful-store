import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { TableCall } from '@/lib/db/models/TableCall';
import { Table } from '@/lib/db/models/Table';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    const { searchParams } = new URL(req.url);

    const restaurantId = sessionUser?.restaurantId || searchParams.get('restaurantId') || 'r1';
    const statusFilter = searchParams.get('status') || 'active'; // 'active' or 'all'

    const query: Record<string, unknown> = { restaurantId };
    if (statusFilter === 'active') {
      query.status = { $in: ['new', 'on_my_way'] };
    }

    const calls = await TableCall.find(query).sort({ createdAt: -1 }).limit(30).lean();
    return NextResponse.json(calls);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const { tableId, tableNumber, reason, customNote, restaurantId } = body;

    if (!tableNumber && !tableId) {
      return NextResponse.json({ error: 'Table identification required' }, { status: 400 });
    }

    let finalRestId = restaurantId || 'r1';
    let finalTableNumber = tableNumber;
    let finalTableId = tableId;

    if (tableId && !tableNumber) {
      const tbl = await Table.findOne({ id: tableId }).lean();
      if (tbl) {
        finalTableNumber = tbl.number;
        finalRestId = tbl.restaurantId;
      }
    } else if (tableNumber && !tableId) {
      const tbl = await Table.findOne({ restaurantId: finalRestId, number: tableNumber }).lean();
      if (tbl) {
        finalTableId = tbl.id;
      } else {
        finalTableId = `t_${tableNumber}`;
      }
    }

    const call = await TableCall.create({
      id: `call_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      restaurantId: finalRestId,
      tableId: finalTableId,
      tableNumber: finalTableNumber,
      reason: reason || 'call_captain',
      customNote: customNote || '',
      status: 'new',
      calledAt: new Date()
    });

    return NextResponse.json(call, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
