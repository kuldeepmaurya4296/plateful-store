import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const user = await User.findOne({ id }).select('-passwordHash -pinHash').lean();
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Access check: self, superadmin, or manager/owner of the same restaurant
    const isSelf = sessionUser.id === id;
    const isSuper = sessionUser.role === 'superadmin';
    const isManagerOfSameRestaurant = 
      (sessionUser.role === 'owner' || sessionUser.role === 'manager') && 
      sessionUser.restaurantId === user.restaurantId;

    if (!isSelf && !isSuper && !isManagerOfSameRestaurant) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions.' }, { status: 403 });
    }

    return NextResponse.json(user);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const sessionUser = await getAuthSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const targetUser = await User.findOne({ id });
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isSelf = sessionUser.id === id;
    const isSuper = sessionUser.role === 'superadmin';
    const isOwnerOrManager = 
      (sessionUser.role === 'owner' || sessionUser.role === 'manager') && 
      sessionUser.restaurantId === targetUser.restaurantId;

    if (!isSelf && !isSuper && !isOwnerOrManager) {
      return NextResponse.json({ error: 'Forbidden: Cannot edit this user.' }, { status: 403 });
    }

    const body = await req.json();
    delete body.passwordHash;
    delete body.pinHash;

    // Prevent non-superadmins from changing user role to superadmin
    if (!isSuper && body.role && body.role !== targetUser.role) {
      if (body.role === 'superadmin' || body.role === 'owner') {
        return NextResponse.json({ error: 'Forbidden: Cannot elevate role to admin/owner.' }, { status: 403 });
      }
    }

    const updated = await User.findOneAndUpdate({ id }, body, { new: true })
      .select('-passwordHash -pinHash')
      .lean();

    return NextResponse.json(updated);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
