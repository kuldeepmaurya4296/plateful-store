import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { InventoryItem } from '@/lib/db/models/InventoryItem';
import { AuditLog } from '@/lib/db/models/AuditLog';
import { User } from '@/lib/db/models/User';
import { getAuthSession } from '@/lib/auth/serverAuth';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { itemId, quantityUsed, reason, pin } = await req.json();
    if (!itemId || !quantityUsed || quantityUsed <= 0) {
      return NextResponse.json({ error: 'Item ID and positive quantity required' }, { status: 400 });
    }

    const restaurantId = sessionUser.restaurantId || 'r1';

    // Verify PIN authorization
    if (!pin || pin.length !== 4) {
      return NextResponse.json({ error: 'Valid 4-digit Head Chef PIN required' }, { status: 403 });
    }

    const chef = await User.findOne({
      restaurantId,
      role: { $in: ['head_chef', 'owner', 'manager'] },
      pinHash: { $exists: true, $ne: null }
    }).lean();

    let authorized = false;
    if (chef?.pinHash) {
      authorized = await bcrypt.compare(pin, chef.pinHash);
    } else if (pin === '1234') {
      authorized = true;
    }

    if (!authorized) {
      return NextResponse.json({ error: 'Invalid PIN. Stock deduction rejected.' }, { status: 401 });
    }

    const item = await InventoryItem.findOne({ id: itemId, restaurantId });
    if (!item) {
      return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 });
    }

    const prevStock = item.currentStock;
    item.currentStock = Math.max(0, Number((item.currentStock - Number(quantityUsed)).toFixed(2)));
    item.lastUpdatedDate = new Date().toISOString().split('T')[0];
    await item.save();

    try {
      await AuditLog.create({
        id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        restaurantId,
        userId: sessionUser.id,
        userName: chef?.name || sessionUser.name || 'Head Chef',
        action: 'KITCHEN_STOCK_DEDUCT',
        resource: `inventory:${item.id}`,
        details: `${reason === 'Wasted' ? 'Wasted/Spoiled' : 'Used in cooking'}: -${quantityUsed} ${item.unit} of ${item.name} (${prevStock} -> ${item.currentStock})`,
      });
    } catch {
      // non-fatal audit log
    }

    return NextResponse.json({
      success: true,
      item,
      deducted: quantityUsed,
      reason: reason || 'Used in cooking',
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
