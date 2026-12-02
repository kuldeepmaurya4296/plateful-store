import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Counter } from '@/lib/db/models/Counter';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const restaurantId = searchParams.get('restaurantId');

    const filter: Record<string, unknown> = {};
    if (restaurantId) filter.restaurantId = restaurantId;

    const counters = await Counter.find(filter).lean();
    return NextResponse.json(counters);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const restaurantId = auth.user.role === 'superadmin'
      ? (body.restaurantId || 'r1')
      : (auth.user.restaurantId || 'r1');

    if (!body.id) {
      body.id = `c_${Date.now()}`;
    }
    const counter = await Counter.create({ ...body, restaurantId });
    return NextResponse.json(counter, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
