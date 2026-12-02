import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { InventoryItem } from '@/lib/db/models/InventoryItem';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    const { searchParams } = new URL(req.url);

    const restaurantId = sessionUser?.restaurantId || searchParams.get('restaurantId') || 'r1';
    const items = await InventoryItem.find({ restaurantId }).sort({ name: 1 }).lean();

    // Map items with low-stock flag and order recommendation
    const enriched = items.map((item) => {
      const warningThreshold = item.minThreshold * 1.5;
      const isCritical = item.currentStock <= item.minThreshold;
      const isWarning = item.currentStock <= warningThreshold;
      const recommendedOrder = Math.max(0, item.orderUpToLevel - item.currentStock);

      return {
        ...item,
        isWarning,
        isCritical,
        recommendedOrder,
      };
    });

    return NextResponse.json(enriched);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const restaurantId = sessionUser.restaurantId || body.restaurantId || 'r1';

    const item = await InventoryItem.create({
      id: body.id || `inv_${Date.now()}`,
      restaurantId,
      name: body.name,
      category: body.category || 'General',
      currentStock: Number(body.currentStock) || 0,
      unit: body.unit || 'kg',
      minThreshold: Number(body.minThreshold) || 10,
      orderUpToLevel: Number(body.orderUpToLevel) || 50,
      lastClosingStock: Number(body.currentStock) || 0,
      lastUpdatedDate: new Date().toISOString().split('T')[0],
      partnerId: body.partnerId,
      partnerName: body.partnerName,
      costPerUnit: Number(body.costPerUnit) || 0,
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { id, currentStock, closingStock } = body;

    const item = await InventoryItem.findOne({ id });
    if (!item) {
      return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 });
    }

    if (currentStock !== undefined) {
      item.currentStock = Number(currentStock);
    }
    if (closingStock !== undefined) {
      item.lastClosingStock = Number(closingStock);
      item.currentStock = Number(closingStock);
    }
    item.lastUpdatedDate = new Date().toISOString().split('T')[0];

    await item.save();
    return NextResponse.json(item);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
