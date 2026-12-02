import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Expense } from '@/lib/db/models/Expense';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();

    const existing = await Expense.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }
    if (auth.user.role !== 'superadmin' && existing.restaurantId !== auth.user.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updated = await Expense.findOneAndUpdate({ id }, body, { new: true }).lean();
    return NextResponse.json(updated);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const existing = await Expense.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }
    if (auth.user.role !== 'superadmin' && existing.restaurantId !== auth.user.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Expense.findOneAndDelete({ id });
    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
