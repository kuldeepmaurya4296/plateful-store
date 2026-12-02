import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { dbConnect } from '@/lib/db/connection';
import { Table } from '@/lib/db/models/Table';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;

    const table = await Table.findOne({ id });
    if (!table) {
      return NextResponse.json({ error: 'Table not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== table.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const oldToken = table.qrToken;
    const newToken = `qr_${table.restaurantId}_t${table.number}_${crypto.randomBytes(4).toString('hex')}`;
    table.qrToken = newToken;
    await table.save();

    try {
      await AuditLog.create({
        id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        restaurantId: table.restaurantId,
        userId: auth.user.id,
        userName: auth.user.name || auth.user.username,
        action: 'QR_TOKEN_REGENERATED',
        resource: `table:${table.id}`,
        details: `Rotated QR token for Table #${table.number} (${oldToken || 'none'} -> ${newToken})`
      });
    } catch {
      // non-fatal
    }

    return NextResponse.json({
      success: true,
      id: table.id,
      qrToken: newToken,
      table
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
