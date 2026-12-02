import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { InventoryPartner } from '@/lib/db/models/InventoryPartner';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    const { searchParams } = new URL(req.url);

    const restaurantId = sessionUser?.restaurantId || searchParams.get('restaurantId') || 'r1';
    const partners = await InventoryPartner.find({ restaurantId }).sort({ name: 1 }).lean();

    return NextResponse.json(partners);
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

    const partner = await InventoryPartner.create({
      id: body.id || `partner_${Date.now()}`,
      restaurantId,
      name: body.name,
      category: body.category || 'General Supplies',
      mobile: body.mobile,
      email: body.email,
      shopAddress: body.shopAddress,
      notes: body.notes,
    });

    return NextResponse.json(partner, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
