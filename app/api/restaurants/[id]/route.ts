import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Restaurant } from '@/lib/db/models/Restaurant';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await dbConnect();
    const { id } = await params;
    const restaurant = await Restaurant.findOne({ id }).lean();
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }
    return NextResponse.json(restaurant);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== id) {
      return NextResponse.json({ error: 'Forbidden: Cross-tenant restaurant modification blocked' }, { status: 403 });
    }

    const body = await req.json();
    const safeUpdate = { ...body };
    delete safeUpdate.id;
    // Only superadmin can modify SaaS subscription tier/status
    if (auth.user.role !== 'superadmin') {
      delete safeUpdate.subscriptionPlan;
      delete safeUpdate.subscriptionStatus;
    }

    const updated = await Restaurant.findOneAndUpdate({ id }, safeUpdate, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
