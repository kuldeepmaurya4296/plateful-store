import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { ForecastItem } from '@/lib/db/models/ForecastItem';
import { Expense } from '@/lib/db/models/Expense';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;

    const item = await ForecastItem.findOne({ id });
    if (!item) {
      return NextResponse.json({ error: 'Forecast item not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== item.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    item.isPurchased = true;
    await item.save();

    // Auto-create expense entry
    await Expense.create({
      id: `e_${Date.now()}`,
      restaurantId: item.restaurantId,
      itemName: item.itemName,
      quantity: item.quantityNeeded,
      cost: item.estimatedCost,
      category: 'Raw Material',
      date: new Date().toISOString().split('T')[0],
      notes: 'Purchased from forecast'
    });

    return NextResponse.json(item);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
