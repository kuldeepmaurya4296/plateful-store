import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';
import { requireAuthRoles } from '@/lib/auth/serverAuth';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthRoles(['superadmin', 'owner']);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;

    const user = await User.findOne({ id });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prevent banning superadmin
    if (user.role === 'superadmin') {
      return NextResponse.json({ error: 'Cannot ban platform superadmin.' }, { status: 403 });
    }

    user.isBanned = !user.isBanned;
    await user.save();

    const userObj = user.toObject();
    delete userObj.passwordHash;
    delete userObj.pinHash;
    return NextResponse.json(userObj);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
