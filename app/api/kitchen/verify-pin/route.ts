import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';
import { getAuthSession } from '@/lib/auth/serverAuth';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    await dbConnect();
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { pin } = await req.json();
    if (!pin || pin.length !== 4) {
      return NextResponse.json({ error: 'Please enter a valid 4-digit PIN' }, { status: 400 });
    }

    const restaurantId = sessionUser.restaurantId || 'r1';

    // Find head chef or owner of this restaurant with pinHash
    const chef = await User.findOne({
      restaurantId,
      role: { $in: ['head_chef', 'owner', 'manager'] },
      pinHash: { $exists: true, $ne: null }
    }).lean();

    if (!chef || !chef.pinHash) {
      // Fallback default test pin if not yet configured
      if (pin === '1234') {
        return NextResponse.json({ success: true, authorized: true, verifiedBy: 'Default Kitchen PIN' });
      }
      return NextResponse.json({ error: 'No kitchen PIN configured for this restaurant' }, { status: 400 });
    }

    const isMatch = await bcrypt.compare(pin, chef.pinHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid PIN. Access denied.' }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      authorized: true,
      verifiedBy: chef.name
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Server error' }, { status: 500 });
  }
}
