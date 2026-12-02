'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Calendar, Clock, Check, X, Flame, PauseCircle, UserCheck } from 'lucide-react';

export const BookingsQueueView: React.FC = () => {
  const { user } = useAuth();
  const { bookings, tables, updateBookingStatus, refreshData } = useApp();
  const { toast } = useToast();

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [assignTableNum, setAssignTableNum] = useState<string>('1');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const restaurantBookings = bookings.filter(b => b.restaurantId === user?.restaurantId);
  const pendingBookings = restaurantBookings.filter(b => b.status === 'pending');
  const activeBookings = restaurantBookings.filter(b => b.status === 'confirmed' || b.status === 'arrived');

  const handleOpenAccept = (bookingId: string) => {
    setSelectedBookingId(bookingId);
    setAssignTableNum('1');
  };

  const handleConfirmAccept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingId) return;

    updateBookingStatus(selectedBookingId, 'confirmed', parseInt(assignTableNum));
    setSelectedBookingId(null);
    toast({
      type: 'success',
      title: 'Reservation Confirmed',
      description: `Table ${assignTableNum} has been locked for this guest.`
    });
  };

  const handleDecline = (bookingId: string) => {
    updateBookingStatus(bookingId, 'declined');
    toast({
      type: 'warning',
      title: 'Reservation Declined',
      description: 'The booking request has been marked as declined.'
    });
  };

  const handleArrivalAction = async (bookingId: string, action: 'arrived' | 'hold_preorder') => {
    setActionLoadingId(bookingId);
    try {
      const payload = action === 'arrived'
        ? { status: 'arrived', preOrderHeld: false }
        : { preOrderHeld: true };

      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast({
          type: 'success',
          title: action === 'arrived' ? 'Guest Seated & Pre-Order Released!' : 'Pre-Order Put On Hold',
          description: action === 'arrived'
            ? 'Table is now Occupied and any pre-order items were dispatched as an urgent KOT to the Kitchen.'
            : 'Friend seated while holding pre-order dishes until the primary booker arrives.'
        });
        await refreshData();
      } else {
        toast({ type: 'error', title: 'Action Failed', description: 'Could not update booking arrival state.' });
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Network error updating booking.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-20 space-y-6">
      <div>
        <h1 className="text-xl font-serif font-bold text-ink">Table Bookings & Arrivals</h1>
        <p className="text-xs text-ink-soft mt-0.5">Manage reservations, mark guest arrivals, and release pre-orders to kitchen.</p>
      </div>

      {/* Pending Queue Section */}
      <div className="space-y-3">
        <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wider block">Pending Requests ({pendingBookings.length})</span>
        {pendingBookings.map(booking => (
          <Card key={booking.id} className="p-4 border-line/60 space-y-3">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary-soft text-primary font-bold text-xs flex items-center justify-center">
                  {booking.userName.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-ink text-xs leading-none">{booking.userName}</h4>
                  <p className="text-[9px] text-ink-soft mt-1 flex items-center gap-0.5">
                    <Calendar className="w-3 h-3 text-primary" />
                    {booking.date} · {booking.timeSlot}
                  </p>
                </div>
              </div>
              <Badge variant="warning">Prepaid ₹{booking.advancePaid}</Badge>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-ink-soft">Guests: <span className="font-bold text-ink">{booking.partySize} People</span></span>
              {booking.specialRequest && (
                <span className="text-[9px] text-primary italic max-w-[60%] truncate">
                  &ldquo;{booking.specialRequest}&rdquo;
                </span>
              )}
            </div>

            <div className="flex gap-2 pt-1 border-t border-line/50">
              <Button 
                variant="outline" 
                size="sm" 
                fullWidth
                onClick={() => handleDecline(booking.id)}
                className="border-danger/20 text-danger hover:bg-danger-bg/25 text-[10px]"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                <span>Decline</span>
              </Button>
              <Button 
                variant="primary" 
                size="sm" 
                fullWidth
                onClick={() => handleOpenAccept(booking.id)}
                className="text-[10px]"
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                <span>Accept &amp; Seat</span>
              </Button>
            </div>
          </Card>
        ))}
        {pendingBookings.length === 0 && (
          <p className="text-xs text-ink-soft text-center py-4 italic">No pending reservation requests.</p>
        )}
      </div>

      {/* Confirmed / Arrival Queue Section */}
      <div className="space-y-3">
        <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wider block">Confirmed &amp; Arriving ({activeBookings.length})</span>
        {activeBookings.map(booking => {
          const hasPreOrder = booking.preOrderItems && booking.preOrderItems.length > 0;
          const isArrived = booking.status === 'arrived';
          return (
            <Card key={booking.id} className="p-4 border-line/60 space-y-3">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ink">{booking.userName}</span>
                    {hasPreOrder && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 border border-amber-500/30">
                        PRE-ORDER ({booking.preOrderItems!.length})
                      </span>
                    )}
                    {booking.preOrderHeld && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 border border-sky-500/30">
                        HELD FOR BOOKER
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-ink-soft">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{booking.timeSlot} · {booking.partySize} guests · Table {booking.tableNumber || '?'}</span>
                  </div>
                </div>
                <Badge variant={isArrived ? 'primary' : 'success'}>
                  {isArrived ? 'Seated' : 'Confirmed'}
                </Badge>
              </div>

              {!isArrived && (
                <div className="flex gap-2 pt-2 border-t border-line/50">
                  {hasPreOrder && !booking.preOrderHeld && (
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      disabled={actionLoadingId === booking.id}
                      onClick={() => handleArrivalAction(booking.id, 'hold_preorder')}
                      className="text-[10px] flex items-center justify-center gap-1"
                    >
                      <PauseCircle className="w-3.5 h-3.5 text-sky-600" />
                      <span>Hold Pre-Order</span>
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    disabled={actionLoadingId === booking.id}
                    onClick={() => handleArrivalAction(booking.id, 'arrived')}
                    className="text-[10px] flex items-center justify-center gap-1"
                  >
                    {hasPreOrder ? <Flame className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                    <span>{hasPreOrder ? 'Arrived & Release KOT' : 'Mark Arrived'}</span>
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
        {activeBookings.length === 0 && (
          <p className="text-xs text-ink-soft text-center py-4 italic">No confirmed reservations for this shift.</p>
        )}
      </div>

      {/* Table Assign Modal */}
      <Modal
        isOpen={selectedBookingId !== null}
        onClose={() => setSelectedBookingId(null)}
        title="Assign Dine-in Table"
      >
        <form onSubmit={handleConfirmAccept} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-ink-soft uppercase tracking-wider">Select Table number</label>
            <select
              value={assignTableNum}
              onChange={e => setAssignTableNum(e.target.value)}
              className="text-xs border border-line rounded p-2 bg-bg-card text-ink"
            >
              {tables
                .filter(t => t.restaurantId === user?.restaurantId && t.status === 'available')
                .map(t => (
                  <option key={t.id} value={t.number}>
                    Table {t.number} (Capacity: {t.capacity} guests)
                  </option>
                ))}
              {tables.filter(t => t.restaurantId === user?.restaurantId && t.status === 'available').length === 0 && (
                <option value="1">Table 1 (Force Override)</option>
              )}
            </select>
          </div>
          <Button type="submit" variant="primary" fullWidth className="py-2.5">
            Confirm Assignment &amp; Notify Guest
          </Button>
        </form>
      </Modal>
    </div>
  );
};
