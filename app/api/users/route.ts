import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';
import { requireTenantContext } from '@/lib/auth/tenantGuard';
import bcrypt from 'bcryptjs';

export async function GET(req: Request) {
  try {
    const authResult = await requireTenantContext(req, ['superadmin', 'owner', 'manager']);
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user, restaurantId } = authResult.context;
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');

    const filter: Record<string, unknown> = {};
    if (role) filter.role = role;

    // Superadmins can inspect any restaurant; owners/managers are restricted to their own restaurant
    if (user.role !== 'superadmin') {
      filter.restaurantId = restaurantId;
    } else if (searchParams.get('restaurantId')) {
      filter.restaurantId = searchParams.get('restaurantId');
    }

    const users = await User.find(filter).select('-passwordHash -pinHash').lean();
    return NextResponse.json(users);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authResult = await requireTenantContext(req, ['superadmin', 'owner', 'manager']);
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user: creator, restaurantId } = authResult.context;
    await dbConnect();
    const body = await req.json();

    // Prevent non-superadmins from creating superadmin or owner accounts
    if (creator.role !== 'superadmin') {
      if (body.role === 'superadmin' || (creator.role === 'manager' && body.role === 'owner')) {
        return NextResponse.json({ error: 'Forbidden: Insufficient privileges to grant this role.' }, { status: 403 });
      }
      body.restaurantId = restaurantId;
    }

    if (!body.id) {
      body.id = `u_${Date.now()}`;
    }

    if (body.password) {
      body.passwordHash = await bcrypt.hash(body.password, 10);
      delete body.password;
    }

    if (body.pin) {
      body.pinHash = await bcrypt.hash(body.pin, 10);
      delete body.pin;
    }

    const newUser = await User.create(body);
    const userObj = newUser.toObject();
    delete userObj.passwordHash;
    delete userObj.pinHash;
    return NextResponse.json(userObj, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
