import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { TableCall } from '@/lib/db/models/TableCall';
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
    const { status } = await req.json();

    const call = await TableCall.findOne({ id });
    if (!call) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }

    if (status) {
      call.status = status;
      if (status === 'on_my_way' || status === 'done') {
        call.respondedBy = sessionUser.name;
        call.respondedAt = new Date();
      }
    }

    await call.save();
    return NextResponse.json(call);
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
