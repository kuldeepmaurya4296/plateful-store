import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Story } from '@/lib/db/models/Story';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['owner', 'manager', 'superadmin']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const story = await Story.findOne({ id });

    if (!story) {
      return NextResponse.json({ error: 'Story not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== story.restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    story.isPermanent = !story.isPermanent;
    story.expiresAt = story.isPermanent 
      ? null 
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    await story.save();
    return NextResponse.json(story);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
