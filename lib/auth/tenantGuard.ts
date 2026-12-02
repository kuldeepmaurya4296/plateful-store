import { getAuthSession, AuthenticatedUser } from '@/lib/auth/serverAuth';

export type UserRole = 'superadmin' | 'owner' | 'manager' | 'cashier' | 'captain' | 'head_chef' | 'customer';

export interface TenantContext {
  user: AuthenticatedUser;
  restaurantId: string;
}

/**
 * Enforces server-side authentication and tenant isolation boundary.
 * - Superadmins can inspect any tenant by passing ?restaurantId=... or default to their context.
 * - Restaurant staff (owner, manager, cashier, captain, head_chef) are strictly locked to their own restaurantId.
 * - Customers can query public items or their own tenant-bound orders.
 */
export async function requireTenantContext(
  req: Request,
  allowedRoles: UserRole[]
): Promise<{ context: TenantContext } | { error: string; status: number }> {
  const user = await getAuthSession();
  if (!user) {
    return { error: 'Unauthorized: Authentication session required.', status: 401 };
  }

  if (!allowedRoles.includes(user.role)) {
    return { error: `Forbidden: Access restricted for role '${user.role}'.`, status: 403 };
  }

  const { searchParams } = new URL(req.url);
  const queryRestaurantId = searchParams.get('restaurantId');

  // Superadmin has cross-tenant oversight; other roles are strictly locked to their assigned restaurant
  const effectiveRestaurantId = user.role === 'superadmin'
    ? (queryRestaurantId || user.restaurantId || 'r1')
    : user.restaurantId;

  if (!effectiveRestaurantId && user.role !== 'customer') {
    return { error: 'Tenant context (restaurantId) is required.', status: 400 };
  }

  return {
    context: {
      user,
      restaurantId: effectiveRestaurantId || 'r1'
    }
  };
}
