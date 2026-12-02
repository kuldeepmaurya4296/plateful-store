import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { KitchenTicket } from '@/lib/db/models/KitchenTicket';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, toggleItemIndex } = body;

    const ticket = await KitchenTicket.findOne({ id });
    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    if (sessionUser.role !== 'superadmin' && sessionUser.restaurantId !== ticket.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (typeof toggleItemIndex === 'number' && ticket.items[toggleItemIndex]) {
      ticket.items[toggleItemIndex].prepared = !ticket.items[toggleItemIndex].prepared;
      ticket.markModified('items');
    }

    if (status) {
      ticket.status = status;
      if (status === 'ready') {
        ticket.readyAt = new Date();
      } else if (status === 'completed') {
        ticket.completedAt = new Date();
      } else if (status === 'recalled') {
        ticket.status = 'preparing';
        ticket.recalledAt = new Date();
      }
    }

    await ticket.save();
    return NextResponse.json(ticket);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
