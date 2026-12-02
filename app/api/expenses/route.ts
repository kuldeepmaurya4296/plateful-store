import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Expense } from '@/lib/db/models/Expense';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const filter: Record<string, unknown> = {};

    if (auth.user.role === 'superadmin') {
      const qRest = searchParams.get('restaurantId');
      if (qRest) filter.restaurantId = qRest;
    } else {
      filter.restaurantId = auth.user.restaurantId || 'r1';
    }

    const expenses = await Expense.find(filter).sort({ date: -1 }).lean();
    return NextResponse.json(expenses);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const restaurantId = auth.user.role === 'superadmin'
      ? (body.restaurantId || 'r1')
      : (auth.user.restaurantId || 'r1');

    if (!body.id) {
      body.id = `e_${Date.now()}`;
    }
    const expense = await Expense.create({
      ...body,
      restaurantId
    });
    return NextResponse.json(expense, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
