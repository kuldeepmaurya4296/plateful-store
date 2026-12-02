import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Table } from '@/lib/db/models/Table';
import { validateTableTransition } from '@/lib/tableStateMachine';
import { sseManager } from '@/lib/realtime/sseManager';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'captain', 'cashier', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { status, activeSession } = body;

    const table = await Table.findOne({ id });
    if (!table) {
      return NextResponse.json({ error: 'Table not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== table.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { isValid, errorMessage } = validateTableTransition(table.status, status);
    if (!isValid) {
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    table.status = status;
    if (status === 'available') {
      table.activeSession = null;
    } else if (activeSession !== undefined) {
      table.activeSession = activeSession;
    }

    await table.save();

    if (table.restaurantId) {
      sseManager.broadcast(table.restaurantId, {
        type: 'table:status',
        data: table.toObject ? table.toObject() : table,
        timestamp: new Date().toISOString()
      });
    }

    return NextResponse.json(table);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
