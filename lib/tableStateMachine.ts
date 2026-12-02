import { TableStatus } from './types';

const VALID_TRANSITIONS: Record<TableStatus, TableStatus[]> = {
  available: ['occupied', 'booked_soon', 'booked_later'],
  booked_later: ['booked_soon', 'available', 'occupied'],
  booked_soon: ['occupied', 'available', 'booked_later'],
  occupied: ['billing', 'available'],
  billing: ['settling', 'occupied', 'available'],
  settling: ['available', 'billing']
};

export function validateTableTransition(
  fromStatus: TableStatus,
  toStatus: TableStatus
): { isValid: boolean; errorMessage?: string } {
  if (fromStatus === toStatus) {
    return { isValid: true };
  }

  const allowed = VALID_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
    return { isValid: true };
  }

  return {
    isValid: false,
    errorMessage: `Invalid table state transition from '${fromStatus}' to '${toStatus}'.`
  };
}
