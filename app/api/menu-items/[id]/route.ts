import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { MenuItem } from '@/lib/db/models/MenuItem';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const existing = await MenuItem.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== existing.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const safeUpdate = { ...body };
    delete safeUpdate.id;
    if (auth.user.role !== 'superadmin') {
      delete safeUpdate.restaurantId;
    }

    const updated = await MenuItem.findOneAndUpdate({ id }, safeUpdate, { new: true }).lean();
    return NextResponse.json(updated);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const existing = await MenuItem.findOne({ id });
    if (!existing) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== existing.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await MenuItem.findOneAndDelete({ id });
    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
