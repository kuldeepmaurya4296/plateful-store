import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Review } from '@/lib/db/models/Review';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner', 'manager']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { responseText } = body;

    const review = await Review.findOne({ id });
    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    if (auth.user.role !== 'superadmin' && auth.user.restaurantId !== review.restaurantId) {
      return NextResponse.json({ error: 'Forbidden: Cannot respond to another restaurant review.' }, { status: 403 });
    }

    review.ownerResponse = responseText;
    await review.save();

    return NextResponse.json(review);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
