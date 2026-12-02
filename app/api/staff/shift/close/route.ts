import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'cashier', 'head_chef', 'captain', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { physicalCash, expectedCash, expectedDigital, discrepancy, notes } = await req.json();

    const restaurantId = auth.user.restaurantId || 'r1';

    await AuditLog.create({
      id: `aud_shift_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      restaurantId,
      userId: auth.user.id,
      userName: auth.user.name || auth.user.username,
      action: 'SHIFT_HANDOVER',
      resource: `shift:${auth.user.id}`,
      details: `Shift closed by ${auth.user.name || auth.user.username} (${auth.user.role}). Physical Cash: ₹${physicalCash || 0}, Expected Cash: ₹${expectedCash || 0}, Digital: ₹${expectedDigital || 0}, Discrepancy: ₹${discrepancy || 0}. Notes: ${notes || 'None'}`,
    });

    return NextResponse.json({ success: true, message: 'Shift handover recorded.' });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
