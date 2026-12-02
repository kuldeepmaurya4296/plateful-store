'use client';

import { useAuth } from '@/features/auth/context/AuthContext';
import { useApp } from '@/lib/AppContext';
import { Table, Order, Bill } from '@/lib/types';

export function useScopedAccess() {
  const { user } = useAuth();
  const { tables, orders, bills } = useApp();

  const checkTableAccess = (tableId: string): { isAuthorized: boolean; table: Table | null } => {
    if (!user) return { isAuthorized: false, table: null };
    
    const table = tables.find(t => t.id === tableId);
    if (!table) return { isAuthorized: false, table: null };

    if (user.role === 'superadmin') return { isAuthorized: true, table };

    if (user.role === 'owner' || user.role === 'manager') {
      const authorized = table.restaurantId === user.restaurantId;
      return { isAuthorized: authorized, table };
    }

    if (user.role === 'captain') {
      const isSameRestaurant = table.restaurantId === user.restaurantId;
      const isAssigned = table.counterId === user.counterId || user.assignedTables?.includes(table.id);
      return { isAuthorized: isSameRestaurant && !!isAssigned, table };
    }

    if (user.role === 'customer') {
      return { isAuthorized: table.restaurantId === 'r1', table };
    }

    return { isAuthorized: false, table: null };
  };

  const checkOrderAccess = (orderId: string): { isAuthorized: boolean; order: Order | null } => {
    if (!user) return { isAuthorized: false, order: null };

    const order = orders.find(o => o.id === orderId);
    if (!order) return { isAuthorized: false, order: null };

    if (user.role === 'superadmin') return { isAuthorized: true, order };

    if (user.role === 'owner' || user.role === 'manager' || user.role === 'captain') {
      return { isAuthorized: order.restaurantId === user.restaurantId, order };
    }

    if (user.role === 'customer') {
      const authorized = order.customerPhone === user.phone || order.customerName === user.name;
      return { isAuthorized: authorized, order };
    }

    return { isAuthorized: false, order: null };
  };

  const checkBillAccess = (billId: string): { isAuthorized: boolean; bill: Bill | null } => {
    if (!user) return { isAuthorized: false, bill: null };

    const bill = bills.find(b => b.id === billId);
    if (!bill) return { isAuthorized: false, bill: null };

    if (user.role === 'superadmin') return { isAuthorized: true, bill };

    if (user.role === 'owner' || user.role === 'manager' || user.role === 'captain') {
      return { isAuthorized: bill.restaurantId === user.restaurantId, bill };
    }

    if (user.role === 'customer') {
      const authorized = bill.customerPhone === user.phone || bill.customerName === user.name;
      return { isAuthorized: authorized, bill };
    }

    return { isAuthorized: false, bill: null };
  };

  return {
    checkTableAccess,
    checkOrderAccess,
    checkBillAccess
  };
}
