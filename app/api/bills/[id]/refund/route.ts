import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { dbConnect } from '@/lib/db/connection';
import { Bill } from '@/lib/db/models/Bill';
import { User } from '@/lib/db/models/User';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'cashier', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { refundReason, refundAmount, managerPin } = body;

    // Verify Manager/Owner PIN if provided or if requester is cashier
    const actingUser = await User.findOne({ id: auth.user.id }).lean();
    if (auth.user.role === 'cashier' || managerPin) {
      if (!managerPin) {
        return NextResponse.json({ error: 'Manager PIN is required to authorize refunds.' }, { status: 400 });
      }
      const authorizer = actingUser?.pinHash
        ? actingUser
        : await User.findOne({ restaurantId: auth.user.restaurantId, role: { $in: ['manager', 'owner'] }, pinHash: { $exists: true, $ne: '' } }).lean();
      if (authorizer?.pinHash) {
        const pinOk = await bcrypt.compare(String(managerPin), authorizer.pinHash);
        if (!pinOk) {
          return NextResponse.json({ error: 'Invalid Manager Authorization PIN.' }, { status: 403 });
        }
      }
    }

    const bill = await Bill.findOne({ id });
    if (!bill) {
      return NextResponse.json({ error: 'Bill not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== bill.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    bill.refundStatus = 'refunded';
    bill.refundReason = refundReason || 'Customer billing adjustment';
    bill.refundAmount = refundAmount ? Number(refundAmount) : bill.grandTotal;
    await bill.save();

    try {
      await AuditLog.create({
        id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        restaurantId: bill.restaurantId,
        userId: auth.user.id,
        userName: auth.user.name || auth.user.username,
        action: 'BILL_REFUND',
        resource: `bill:${bill.id}`,
        details: `Refunded ₹${bill.refundAmount} for ${bill.invoiceNumber || bill.id}. Reason: ${bill.refundReason}`,
      });
    } catch {
      // non-fatal
    }

    return NextResponse.json(bill);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
