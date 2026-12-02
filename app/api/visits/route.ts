import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Visit } from '@/lib/db/models/Visit';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const filter: Record<string, unknown> = {};

    if (sessionUser.role === 'customer') {
      filter.userId = sessionUser.id;
    } else if (sessionUser.role === 'superadmin') {
      const userId = searchParams.get('userId');
      if (userId) filter.userId = userId;
    } else {
      filter.restaurantId = sessionUser.restaurantId || 'r1';
    }

    const visits = await Visit.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json(visits);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
