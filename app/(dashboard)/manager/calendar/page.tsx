import React from 'react';
import { PreBookingCalendarView } from '@/components/manager/PreBookingCalendarView';

export const metadata = {
  title: 'Pre-Booking Calendar | Plateful POS',
  description: 'Timeline view of reservations and table capacity allocations',
};

export default function ManagerCalendarPage() {
  return <PreBookingCalendarView />;
}
