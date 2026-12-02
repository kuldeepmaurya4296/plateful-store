import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Message } from '@/lib/db/models/Message';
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
      const restaurantId = searchParams.get('restaurantId');
      if (restaurantId) filter.restaurantId = restaurantId;
    } else if (sessionUser.role === 'superadmin') {
      const restaurantId = searchParams.get('restaurantId');
      if (restaurantId) filter.restaurantId = restaurantId;
    } else {
      filter.restaurantId = sessionUser.restaurantId || 'r1';
    }

    const messages = await Message.find(filter).sort({ createdAt: 1 }).lean();
    return NextResponse.json(messages);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    if (!body.id) {
      body.id = `msg_${Date.now()}`;
    }

    if (sessionUser.role === 'customer') {
      body.userId = sessionUser.id;
      body.sender = 'customer';
    } else if (sessionUser.role !== 'superadmin') {
      body.restaurantId = sessionUser.restaurantId || body.restaurantId || 'r1';
      body.sender = 'restaurant';
    }

    const message = await Message.create(body);
    return NextResponse.json(message, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
