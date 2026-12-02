import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Table } from '@/lib/db/models/Table';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const restaurantId = searchParams.get('restaurantId');

    const filter: Record<string, unknown> = {};
    if (restaurantId) filter.restaurantId = restaurantId;

    const tables = await Table.find(filter).sort({ number: 1 }).lean();
    return NextResponse.json(tables);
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
      body.id = `t_${Date.now()}`;
    }
    const table = await Table.create({
      ...body,
      restaurantId
    });
    return NextResponse.json(table, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
