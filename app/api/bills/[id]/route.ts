import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Bill } from '@/lib/db/models/Bill';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { getAuthSession, requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const bill = await Bill.findOne({ id }).lean();
    if (!bill) {
      return NextResponse.json({ error: 'Bill not found' }, { status: 404 });
    }

    if (user.role === 'customer') {
      if (bill.userId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role !== 'superadmin' && user.restaurantId !== bill.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(bill);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager']);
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

    await Bill.findOneAndDelete({ id });

    try {
      await AuditLog.create({
        id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        restaurantId: bill.restaurantId,
        userId: auth.user.id,
        userName: auth.user.name || auth.user.username,
        action: 'BILL_DELETED',
        resource: `bill:${id}`,
        details: `Deleted invoice ${bill.invoiceNumber || id}`
      });
    } catch {
      // non-fatal
    }

    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
