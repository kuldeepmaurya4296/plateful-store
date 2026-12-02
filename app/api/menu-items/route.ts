import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { MenuItem } from '@/lib/db/models/MenuItem';
import { requireTenantContext } from '@/lib/auth/tenantGuard';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const restaurantId = searchParams.get('restaurantId');
    const category = searchParams.get('category');

    const filter: Record<string, unknown> = {};
    if (restaurantId) filter.restaurantId = restaurantId;
    if (category) filter.category = category;

    const items = await MenuItem.find(filter).lean();
    return NextResponse.json(items);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireTenantContext(req, ['owner', 'manager', 'head_chef', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const photo = typeof body.imageUrl === 'string' && body.imageUrl.trim()
      ? body.imageUrl.trim()
      : typeof body.image === 'string' && body.image.trim()
        ? body.image.trim()
        : '';

    if (!photo) {
      return NextResponse.json(
        { error: 'Photo is required for menu items per SRS FR-B.7.2. Each item must have an original restaurant photo.' }, 
        { status: 400 }
      );
    }

    const restaurantId = auth.context.user.role === 'superadmin' && body.restaurantId
      ? body.restaurantId
      : auth.context.restaurantId;

    const item = await MenuItem.create({
      ...body,
      id: body.id || `m_${Date.now()}`,
      restaurantId,
      image: photo
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
