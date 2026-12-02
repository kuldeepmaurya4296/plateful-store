'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useApp } from '@/lib/AppContext';
import { Booking, OrderItem } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { generateClientId } from '@/lib/utils/clientId';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle, 
  XCircle, 
  UtensilsCrossed,
  Info,
  Plus
} from 'lucide-react';

const TIME_SLOTS = [
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM',
  '08:00 PM', '08:30 PM', '09:00 PM', '09:30 PM',
  '10:00 PM', '10:30 PM', '11:00 PM'
];

export const PreBookingCalendarView: React.FC = () => {
  const { user } = useAuth();
  const { tables, bookings, restaurants, updateBookingStatus, addBookingRequest } = useApp();
  const { toast } = useToast();
  
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [slotKind, setSlotKind] = useState<'phone' | 'block'>('phone');
  const [slotGuestName, setSlotGuestName] = useState('');
  const [slotTableNumber, setSlotTableNumber] = useState<number>(1);
  const [slotTime, setSlotTime] = useState('07:00 PM - 10:00 PM');
  const [slotPartySize, setSlotPartySize] = useState<number>(4);
  const [slotReason, setSlotReason] = useState('');

  const restaurantId = user?.restaurantId || 'r1';
  const restaurantName = restaurants.find(r => r.id === restaurantId)?.name || 'Restaurant';
  const tenantTables = tables.filter(t => t.restaurantId === restaurantId);
  const dayBookings = bookings.filter(b => b.restaurantId === restaurantId && b.date === selectedDate);

  const handleCreateManualSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const labelName = slotKind === 'block'
      ? `BLOCKED: ${slotReason.trim() || 'Private / Maintenance'}`
      : `${slotGuestName.trim() || 'Walk-in / Phone Guest'} (Phone)`;

    await addBookingRequest({
      id: generateClientId(slotKind === 'block' ? 'blk' : 'b_mgr'),
      restaurantId,
      restaurantName,
      userId: user?.id || 'u_mgr',
      userName: labelName,
      partySize: slotKind === 'block' ? 0 : slotPartySize,
      date: selectedDate,
      timeSlot: slotTime,
      status: 'confirmed',
      advancePaid: 0,
      specialRequest: slotReason.trim() || (slotKind === 'block' ? 'Table blocked by manager' : 'Manager phone booking'),
      tableNumber: slotTableNumber,
      durationHours: 3,
      createdAt: new Date().toISOString()
    });

    setShowSlotModal(false);
    setSlotGuestName('');
    setSlotReason('');
    toast({
      type: 'success',
      title: slotKind === 'block' ? 'Time Slot Blocked' : 'Phone Booking Confirmed',
      description: `Table ${slotTableNumber} reserved on ${selectedDate} (${slotTime}).`
    });
  };

  const handleDateShift = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header & Date Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif font-bold text-ink flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-primary" />
            <span>Pre-Booking 30-Min Timeline Calendar</span>
          </h1>
          <p className="text-xs text-ink-soft">
            Visual table assignments, 3-hour fixed movie slots & algorithmic party size capacity locks.
          </p>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-2 bg-bg-card p-1.5 rounded-2xl border border-line shadow-xs">
          <button
            onClick={() => handleDateShift(-1)}
            className="p-1.5 rounded-lg hover:bg-bg-alt text-ink-soft hover:text-ink transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2 px-3">
            <CalendarIcon className="w-4 h-4 text-primary" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold bg-transparent text-ink border-0 focus:outline-hidden cursor-pointer"
            />
          </div>

          <button
            onClick={() => handleDateShift(1)}
            className="p-1.5 rounded-lg hover:bg-bg-alt text-ink-soft hover:text-ink transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => setSelectedDate(todayStr)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
              selectedDate === todayStr ? 'bg-primary text-white' : 'text-ink-soft hover:text-ink'
            }`}
          >
            Today
          </button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSlotTableNumber(tenantTables[0]?.number || 1);
              setShowSlotModal(true);
            }}
            className="flex items-center gap-1 ml-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Phone Booking / Block</span>
          </Button>
        </div>
      </div>

      {/* Algorithmic Capacity Lock Rule Banner */}
      <div className="p-3.5 bg-secondary-soft/50 border border-secondary/20 rounded-2xl flex items-center justify-between gap-3 text-xs text-secondary-dark">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-secondary shrink-0" />
          <span>
            <strong>Capacity Allocation Rules:</strong> Party of 1–2 locks 2-seater/4-seater; Party of 3–4 locks 4-seater; Party &ge; 6 requires VIP / Large Table. Slot duration is 3 hours.
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider bg-secondary/15 px-2.5 py-1 rounded-full whitespace-nowrap">
          {dayBookings.length} Bookings on {selectedDate}
        </span>
      </div>

      {/* Timeline Grid Container */}
      <Card className="overflow-x-auto p-0 border rounded-2xl shadow-sm">
        <div className="min-w-[1400px]">
          {/* Header Time Slots Row */}
          <div className="grid grid-cols-[220px_repeat(23,1fr)] border-b border-line bg-bg-soft sticky top-0 z-20">
            <div className="p-3 text-xs font-bold text-ink uppercase tracking-wider border-r border-line bg-bg-soft sticky left-0 z-20">
              Table / Section
            </div>
            {TIME_SLOTS.map((slot) => (
              <div
                key={slot}
                className="p-2.5 text-[10px] font-bold text-center text-ink-soft border-r border-line/60 last:border-0"
              >
                {slot}
              </div>
            ))}
          </div>

          {/* Table Rows */}
          <div className="divide-y divide-line/60">
            {tenantTables.map((table) => {
              // Find bookings assigned to this table on selectedDate
              const tableBookings = dayBookings.filter(
                (b) => b.tableNumber === table.number
              );

              return (
                <div
                  key={table.id}
                  className="grid grid-cols-[220px_repeat(23,1fr)] hover:bg-bg-alt/30 transition relative"
                >
                  {/* Table Info Sticky Cell */}
                  <div className="p-3 border-r border-line bg-bg sticky left-0 z-10 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-serif font-black text-sm text-ink">
                          T-{table.number}
                        </span>
                        {table.section && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-bg-soft text-ink-soft border border-line">
                            {table.section}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-ink-soft">
                        {table.capacity} Seats • {table.isJoinable ? 'Joinable' : 'Single'}
                      </span>
                    </div>

                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        tableBookings.length > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      title={tableBookings.length > 0 ? 'Reserved Today' : 'Available'}
                    />
                  </div>

                  {/* 23 Time Slot Columns */}
                  {TIME_SLOTS.map((slot) => {
                    // Check if a booking starts around this slot
                    const matchedBooking = tableBookings.find((b) => {
                      return b.timeSlot.toLowerCase().includes(slot.toLowerCase().split(' ')[0]);
                    });

                    return (
                      <div
                        key={slot}
                        className="h-16 border-r border-line/40 last:border-0 relative p-1"
                      >
                        {matchedBooking && (
                          <div
                            onClick={() => setSelectedBooking(matchedBooking)}
                            className="absolute inset-y-1 left-1 w-[280px] bg-primary/10 border-2 border-primary rounded-xl p-2 z-10 cursor-pointer shadow-md hover:scale-[1.02] transition overflow-hidden"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-ink truncate">
                                {matchedBooking.userName}
                              </span>
                              <Badge variant={matchedBooking.status === 'confirmed' ? 'success' : 'warning'}>
                                {matchedBooking.status}
                              </Badge>
                            </div>
                            <div className="text-[10px] text-ink-soft mt-0.5 flex items-center gap-2">
                              <span>👥 {matchedBooking.partySize} Guests</span>
                              <span>₹{matchedBooking.advancePaid} Adv</span>
                            </div>
                            {matchedBooking.preOrderItems && matchedBooking.preOrderItems.length > 0 && (
                              <div className="text-[9px] font-bold text-primary flex items-center gap-1 mt-0.5">
                                <UtensilsCrossed className="w-2.5 h-2.5" />
                                <span>Has Pre-Order ({matchedBooking.preOrderItems.length} items)</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <Modal
          isOpen={Boolean(selectedBooking)}
          onClose={() => setSelectedBooking(null)}
          title={`Booking Details — ${selectedBooking.userName}`}
        >
          <div className="space-y-4">
            <div className="bg-bg p-3.5 rounded-xl border border-line space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-ink-soft">Guest Name:</span>
                <span className="font-bold text-ink">{selectedBooking.userName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-soft">Date & Time Slot:</span>
                <span className="font-bold text-ink">{selectedBooking.date} • {selectedBooking.timeSlot}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-soft">Party Size:</span>
                <span className="font-bold text-ink">{selectedBooking.partySize} Guests</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-soft">Assigned Table:</span>
                <span className="font-bold text-primary">Table {selectedBooking.tableNumber || 'Unassigned'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-soft">Advance Paid Credit:</span>
                <span className="font-bold text-emerald-600">₹{selectedBooking.advancePaid}</span>
              </div>
              {selectedBooking.specialRequest && (
                <div className="pt-2 border-t border-line">
                  <span className="text-ink-soft block font-medium">Special Request:</span>
                  <span className="text-ink italic">&ldquo;{selectedBooking.specialRequest}&rdquo;</span>
                </div>
              )}
            </div>

            {/* Add-ons and Pre-orders if any */}
            {selectedBooking.preOrderItems && selectedBooking.preOrderItems.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider mb-2">
                  Pre-Ordered Dishes
                </h4>
                <div className="space-y-1.5 bg-bg p-3 rounded-xl border border-line text-xs">
                  {selectedBooking.preOrderItems.map((item: OrderItem, idx: number) => (
                    <div key={idx} className="flex justify-between items-center">
                      <span>{item.quantity}x {item.name}</span>
                      <span className="font-mono text-ink">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status action buttons */}
            <div className="flex gap-2 pt-2">
              {selectedBooking.status === 'pending' && (
                <>
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => {
                      updateBookingStatus(selectedBooking.id, 'confirmed');
                      setSelectedBooking(null);
                    }}
                  >
                    <CheckCircle className="w-4 h-4 mr-1.5" />
                    <span>Confirm Booking</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 text-danger border-danger/30 hover:bg-danger-bg/20"
                    onClick={() => {
                      updateBookingStatus(selectedBooking.id, 'declined');
                      setSelectedBooking(null);
                    }}
                  >
                    <XCircle className="w-4 h-4 mr-1.5" />
                    <span>Decline</span>
                  </Button>
                </>
              )}
              {selectedBooking.status === 'confirmed' && (
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setSelectedBooking(null)}
                >
                  Close
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
      {/* Manual Phone Booking / Time Block Modal */}
      <Modal
        isOpen={showSlotModal}
        onClose={() => setShowSlotModal(false)}
        title="Add Phone Booking or Block Time"
      >
        <form onSubmit={handleCreateManualSlot} className="space-y-4 text-xs">
          <div className="flex gap-2 bg-bg p-1 rounded-xl border border-line">
            <button
              type="button"
              onClick={() => setSlotKind('phone')}
              className={`flex-1 py-1.5 rounded-lg font-bold transition ${slotKind === 'phone' ? 'bg-primary text-white' : 'text-ink-soft'}`}
            >
              Manager Phone Booking
            </button>
            <button
              type="button"
              onClick={() => setSlotKind('block')}
              className={`flex-1 py-1.5 rounded-lg font-bold transition ${slotKind === 'block' ? 'bg-amber-600 text-white' : 'text-ink-soft'}`}
            >
              Block Table / Event
            </button>
          </div>

          {slotKind === 'phone' ? (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Guest Name"
                value={slotGuestName}
                onChange={e => setSlotGuestName(e.target.value)}
                placeholder="e.g. Meera Deshmukh"
                required
              />
              <Input
                label="Party Size"
                type="number"
                min={1}
                max={30}
                value={slotPartySize}
                onChange={e => setSlotPartySize(Number(e.target.value))}
                required
              />
            </div>
          ) : (
            <Input
              label="Block / Private Event Reason"
              value={slotReason}
              onChange={e => setSlotReason(e.target.value)}
              placeholder="e.g. Corporate Lunch Event / Maintenance"
              required
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-ink-soft uppercase">Table</label>
              <select
                value={slotTableNumber}
                onChange={e => setSlotTableNumber(Number(e.target.value))}
                className="border border-line rounded px-2.5 py-2 bg-bg-card text-ink text-xs"
              >
                {tenantTables.map(t => (
                  <option key={t.id} value={t.number}>Table {t.number} ({t.capacity} seats · {t.section || 'Indoor'})</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-ink-soft uppercase">3-Hour Slot</label>
              <select
                value={slotTime}
                onChange={e => setSlotTime(e.target.value)}
                className="border border-line rounded px-2.5 py-2 bg-bg-card text-ink text-xs"
              >
                <option value="12:00 PM - 03:00 PM">12:00 PM - 03:00 PM</option>
                <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM</option>
                <option value="07:00 PM - 10:00 PM">07:00 PM - 10:00 PM</option>
                <option value="10:00 PM - 01:00 AM">10:00 PM - 01:00 AM</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowSlotModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">
              {slotKind === 'block' ? 'Confirm Block' : 'Save Phone Booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
