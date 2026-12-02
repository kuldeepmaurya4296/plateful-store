import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Restaurant } from '@/lib/db/models/Restaurant';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const city = searchParams.get('city');

    const filter: Record<string, unknown> = {};
    if (city) filter.city = new RegExp(city, 'i');

    const restaurants = await Restaurant.find(filter).lean();
    return NextResponse.json(restaurants);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    if (!body.id) {
      body.id = `r_${Date.now()}`;
    }
    const restaurant = await Restaurant.create(body);
    return NextResponse.json(restaurant, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
