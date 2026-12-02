'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/context/AuthContext';
import { RoleGuard } from '@/components/shared/RoleGuard';

export const ManagerLayoutClient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isRestrictedRoute = () => {
    if (!user) return false;

    if (user.role === 'manager') {
      const ownerOnlyRoutes = [
        '/manager/users',
        '/manager/staff'
      ];
      return pathname === '/manager' || ownerOnlyRoutes.some(route => pathname.startsWith(route));
    }

    if (user.role === 'cashier') {
      const cashierAllowed = [
        '/manager/billing',
        '/manager/tables',
        '/manager/calendar',
        '/manager/account'
      ];
      return !cashierAllowed.some(route => pathname.startsWith(route));
    }

    if (user.role === 'head_chef') {
      const chefAllowed = [
        '/manager/menu',
        '/manager/expenses',
        '/manager/account'
      ];
      return !chefAllowed.some(route => pathname.startsWith(route));
    }

    return false;
  };

  useEffect(() => {
    if (!user) return;
    if (isRestrictedRoute()) {
      if (user.role === 'manager') router.replace('/manager/tables');
      else if (user.role === 'cashier') router.replace('/manager/billing');
      else if (user.role === 'head_chef') router.replace('/kitchen');
    }
  }, [user, pathname, router]);

  return (
    <RoleGuard allowedRoles={['owner', 'manager', 'cashier', 'head_chef', 'superadmin']}>
      {isRestrictedRoute() ? (
        <div className="flex h-screen w-screen items-center justify-center bg-bg">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-sm font-medium text-ink-soft">Redirecting to authorized workspace...</p>
          </div>
        </div>
      ) : (
        children
      )}
    </RoleGuard>
  );
};
