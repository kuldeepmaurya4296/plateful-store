import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Bill } from '@/lib/db/models/Bill';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'cashier', 'captain', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;

    const bill = await Bill.findOne({ id });
    if (!bill) {
      return NextResponse.json({ error: 'Bill not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== bill.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    bill.reprintCount = (bill.reprintCount || 0) + 1;
    bill.lastReprintedAt = new Date().toISOString();
    await bill.save();

    try {
      await AuditLog.create({
        id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        restaurantId: bill.restaurantId,
        userId: auth.user.id,
        userName: auth.user.name || auth.user.username,
        action: 'BILL_REPRINT',
        resource: `bill:${bill.id}`,
        details: `Reprinted invoice ${bill.invoiceNumber || bill.id} (Reprint #${bill.reprintCount})`,
      });
    } catch {
      // non-fatal
    }

    return NextResponse.json(bill);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
