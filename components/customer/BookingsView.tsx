'use client';

import React, { useState, useRef } from 'react';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { Table } from '@/lib/types';
import { Sparkles, Check, Calendar, Gift, UtensilsCrossed, Plus, Minus, Clock } from 'lucide-react';

export const BookingsView: React.FC = () => {
  const { user } = useAuth();
  const { tables, bookings, menuItems, addBookingRequest, refreshData } = useApp();
  const { toast: fullToast } = useToast();

  const [activeTab, setActiveTab] = useState<'new' | 'list'>('new');
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('07:00 PM - 10:00 PM');
  const [partySize, setPartySize] = useState(2);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [preOrderCart, setPreOrderCart] = useState<Record<string, number>>({});
  const seqRef = useRef(100);

  // Dynamic next 4 days
  const today = new Date();
  const dates = [0, 1, 2, 3].map((offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    const yyyy = d.toISOString().split('T')[0];
    const label = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
    return { label, value: yyyy };
  });

  const [selectedDate, setSelectedDate] = useState(dates[0].value);

  const timeSlots = [
    { label: 'Lunch Slot (12:00 PM – 03:00 PM)', value: '12:00 PM - 03:00 PM' },
    { label: 'High Tea (03:00 PM – 06:00 PM)', value: '03:00 PM - 06:00 PM' },
    { label: 'Prime Dinner (07:00 PM – 10:00 PM)', value: '07:00 PM - 10:00 PM' },
    { label: 'Late Lounge (10:00 PM – 01:00 AM)', value: '10:00 PM - 01:00 AM' }
  ];

  const [selectedTime, setSelectedTime] = useState(timeSlots[2].value);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  const addOnOptions = [
    { id: 'rose_decor', name: 'Rose Petal Table Setup', price: 300 },
    { id: 'birthday_cake', name: 'Chef Special Belgian Cake & Sparkler', price: 450 },
    { id: 'violinist', name: 'Live Acoustic Musician Serenades', price: 800 }
  ];

  const preOrderMenu = menuItems.filter(m => m.restaurantId === 'r1' && m.isAvailable).slice(0, 6);
  const myBookings = bookings.filter(b => !user || b.userId === user.id);

  const getTableStatus = (table: Table) => {
    if (table.status === 'occupied' || table.status === 'billing') {
      return 'booked';
    }
    if (table.capacity < partySize) {
      return 'locked';
    }

    const tiers = [2, 4, 6, 8, 10];
    const userTierIdx = tiers.findIndex(t => t >= partySize);
    const tableTierIdx = tiers.findIndex(t => t >= table.capacity);

    if (tableTierIdx > userTierIdx + 1) {
      return 'locked';
    }

    return 'bookable';
  };

  const handleTableClick = (table: Table) => {
    const status = getTableStatus(table);
    if (status === 'locked') {
      fullToast({
        type: 'warning',
        title: 'Table Locked (Capacity Policy)',
        description: `Table ${table.number} (${table.capacity} seats) is reserved for larger groups.`
      });
      return;
    }
    if (status === 'booked') {
      fullToast({
        type: 'warning',
        title: 'Table Unavailable',
        description: 'This table has already been booked for this 3-hour slot.'
      });
      return;
    }
    setSelectedTable(table.id);
  };

  const toggleAddOn = (id: string) => {
    setSelectedAddOns(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const updatePreOrderQty = (itemId: string, delta: number) => {
    setPreOrderCart(prev => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const clone = { ...prev };
        delete clone[itemId];
        return clone;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const advanceBookingBase = 300;
  const addOnsTotal = selectedAddOns.reduce((sum, id) => {
    const found = addOnOptions.find(o => o.id === id);
    return sum + (found?.price || 0);
  }, 0);
  const preOrderTotal = Object.entries(preOrderCart).reduce((sum, [id, qty]) => {
    const item = preOrderMenu.find(m => m.id === id);
    return sum + (item?.price || 0) * qty;
  }, 0);
  const totalPayableNow = advanceBookingBase + addOnsTotal;

  const handleConfirmBooking = () => {
    if (!selectedTable) {
      fullToast({
        type: 'error',
        title: 'Select a Table',
        description: 'Please tap a green table on the seat map to proceed.'
      });
      return;
    }

    const tableObj = tables.find(t => t.id === selectedTable);
    const addOnObjects = selectedAddOns.map(id => {
      const found = addOnOptions.find(o => o.id === id);
      return { name: found?.name || '', price: found?.price || 0 };
    });

    const preOrderItems = Object.entries(preOrderCart).map(([id, qty]) => {
      const item = preOrderMenu.find(m => m.id === id);
      return {
        menuItemId: id,
        name: item?.name || 'Dish',
        quantity: qty,
        price: item?.price || 0,
      };
    });

    seqRef.current += 1;
    const newBooking = {
      id: `b_dyn_${seqRef.current}`,
      userId: user?.id || 'u1',
      userName: user?.name || 'Riya Kapoor',
      restaurantId: 'r1',
      restaurantName: 'Spice Route',
      date: selectedDate,
      timeSlot: selectedTime,
      partySize,
      specialRequest: selectedAddOns.length > 0 ? `Add-ons: ${addOnObjects.map(a => a.name).join(', ')}` : '',
      status: 'confirmed' as const,
      advancePaid: totalPayableNow,
      tableNumber: tableObj?.number || 1,
      durationHours: 3,
      addOns: addOnObjects,
      preOrderItems,
      createdAt: new Date().toISOString()
    };

    addBookingRequest(newBooking);
    setBookingConfirmed(true);
    setPreOrderCart({});
    fullToast({
      type: 'success',
      title: 'Booking Confirmed',
      description: `Table ${tableObj?.number} reserved for ${selectedTime}. ₹${totalPayableNow} advance will be credited to your bill.`
    });
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 pb-20 space-y-6">
      {/* Header Switcher */}
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div>
          <h1 className="text-lg font-serif font-bold text-ink">Dine-in Reservations</h1>
          <p className="text-[11px] text-ink-soft">Reserve a 3-hour slot or review your upcoming table passes.</p>
        </div>
        <div className="flex bg-bg-alt p-1 rounded-xl border border-line text-xs font-bold">
          <button
            onClick={() => setActiveTab('new')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeTab === 'new' ? 'bg-primary text-white shadow-xs' : 'text-ink-soft hover:text-ink'}`}
          >
            Book Table
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeTab === 'list' ? 'bg-primary text-white shadow-xs' : 'text-ink-soft hover:text-ink'}`}
          >
            My Bookings ({myBookings.length})
          </button>
        </div>
      </div>

      {activeTab === 'list' ? (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <Card className="text-center py-12 space-y-3">
              <Calendar className="w-10 h-10 text-ink-soft/40 mx-auto" />
              <p className="text-xs text-ink-soft">No reservations yet. Switch to Book Table to reserve a slot!</p>
            </Card>
          ) : (
            myBookings.map((b) => (
              <Card key={b.id} className="space-y-3 rounded-2xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-serif font-bold text-ink">{b.restaurantName}</h4>
                    <p className="text-xs text-ink-soft flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>{b.date} · {b.timeSlot}</span>
                    </p>
                  </div>
                  <Badge variant={b.status === 'confirmed' || b.status === 'arrived' ? 'success' : b.status === 'declined' ? 'danger' : 'warning'}>
                    {b.status}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-line/60">
                  <span className="text-ink-soft">
                    Party of <strong className="text-ink">{b.partySize}</strong> {b.tableNumber ? `· Table ${b.tableNumber}` : ''}
                  </span>
                  <span className="font-bold text-emerald-600">₹{b.advancePaid} Credit</span>
                </div>

                {b.preOrderItems && b.preOrderItems.length > 0 && (
                  <div className="bg-bg p-2.5 rounded-xl border border-line text-[11px] space-y-1">
                    <span className="font-bold text-primary block">Pre-Ordered Starters / Drinks:</span>
                    {b.preOrderItems.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-ink-soft">
                        <span>{item.quantity}x {item.name}</span>
                        <span>₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>
                )}

                {(b.status === 'pending' || b.status === 'confirmed') && (
                  <div className="pt-2 border-t border-line/60">
                    {reschedulingId === b.id ? (
                      <div className="space-y-2 bg-bg p-2.5 rounded-xl border border-line text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={rescheduleDate || b.date}
                            onChange={e => setRescheduleDate(e.target.value)}
                            className="border border-line rounded px-2 py-1.5 bg-bg-card text-ink text-xs"
                          >
                            {dates.map(d => (
                              <option key={d.value} value={d.value}>{d.label} ({d.value})</option>
                            ))}
                          </select>
                          <select
                            value={rescheduleTime}
                            onChange={e => setRescheduleTime(e.target.value)}
                            className="border border-line rounded px-2 py-1.5 bg-bg-card text-ink text-xs"
                          >
                            {timeSlots.map(s => (
                              <option key={s.value} value={s.value}>{s.value}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => setReschedulingId(null)}>Cancel</Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={async () => {
                              const nextDate = rescheduleDate || b.date;
                              const res = await fetch(`/api/bookings/${b.id}/status`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ date: nextDate, timeSlot: rescheduleTime })
                              });
                              if (res.ok) {
                                await refreshData();
                                setReschedulingId(null);
                                fullToast({ type: 'success', title: 'Slot Rescheduled', description: `Moved to ${nextDate} (${rescheduleTime}).` });
                              } else {
                                fullToast({ type: 'error', title: 'Reschedule Failed', description: 'Could not update booking slot.' });
                              }
                            }}
                          >
                            Save Slot
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReschedulingId(b.id);
                            setRescheduleDate(b.date);
                            setRescheduleTime(b.timeSlot);
                          }}
                        >
                          Reschedule Slot
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      ) : (
        <>
          {/* Step 1: Select Date & 3-Hour Slot */}
          <Card className="space-y-4 rounded-2xl">
            <h3 className="text-sm font-serif font-bold text-ink flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span>1. Choose Reservation Date &amp; Slot</span>
            </h3>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink-soft">Reservation Date</span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {dates.map(d => (
                  <button
                    key={d.value}
                    onClick={() => setSelectedDate(d.value)}
                    className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      selectedDate === d.value
                        ? 'bg-primary text-white border-primary shadow-xs'
                        : 'bg-bg-card border-line text-ink hover:bg-bg-alt'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink-soft flex items-center justify-between">
                <span>3-Hour Fixed Dining Slots</span>
                <span className="text-[10px] text-primary font-bold">Guaranteed Unhurried Seating</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {timeSlots.map(t => (
                  <button
                    key={t.value}
                    onClick={() => setSelectedTime(t.value)}
                    className={`py-2.5 px-3 text-xs font-bold rounded-xl border text-left transition-all cursor-pointer ${
                      selectedTime === t.value
                        ? 'bg-primary text-white border-primary shadow-xs'
                        : 'bg-bg-card border-line text-ink hover:bg-bg-alt'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-line">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-ink-soft">Guest Count</span>
                <p className="text-[10px] text-ink-soft leading-normal">Capacity lock automatically prevents under-utilization</p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="!p-1.5 rounded-full"
                  disabled={partySize <= 1}
                  onClick={() => {
                    setPartySize(prev => prev - 1);
                    setSelectedTable(null);
                  }}
                >
                  -
                </Button>
                <span className="text-sm font-bold text-ink w-4 text-center">{partySize}</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="!p-1.5 rounded-full"
                  disabled={partySize >= 10}
                  onClick={() => {
                    setPartySize(prev => prev + 1);
                    setSelectedTable(null);
                  }}
                >
                  +
                </Button>
              </div>
            </div>
          </Card>

          {/* Step 2: Interactive Seat Map */}
          <Card className="space-y-4 rounded-2xl">
            <div className="space-y-1">
              <h3 className="text-sm font-serif font-bold text-ink">2. Interactive Floor Layout</h3>
              <p className="text-[10px] text-ink-soft leading-normal">
                Select an available green table matching your party of {partySize}.
              </p>
            </div>

            <div className="flex gap-4 text-[10px] font-semibold text-ink-soft">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-emerald-500 rounded-sm" />
                <span>Bookable</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-rose-500 rounded-sm" />
                <span>Occupied</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-neutral-300 dark:bg-neutral-700 rounded-sm" />
                <span>Capacity Locked</span>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 p-3 bg-bg rounded-xl border border-line">
              {tables.map(table => {
                const status = getTableStatus(table);
                const isSelected = selectedTable === table.id;

                const bgClasses = {
                  bookable: isSelected
                    ? 'bg-primary text-white ring-2 ring-primary border-primary shadow-md'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:scale-102',
                  booked: 'bg-rose-500/10 text-rose-600 border-rose-500/30 opacity-70 cursor-not-allowed',
                  locked: 'bg-bg-alt text-ink-soft/40 border-line/60 cursor-not-allowed opacity-50'
                };

                return (
                  <button
                    key={table.id}
                    onClick={() => handleTableClick(table)}
                    className={`py-3 px-2 border rounded-xl flex flex-col items-center gap-0.5 text-center transition-all cursor-pointer ${bgClasses[status]}`}
                  >
                    <span className="text-xs font-black">T{table.number}</span>
                    <span className="text-[9px] font-semibold">Cap {table.capacity}</span>
                    {table.section && (
                      <span className="text-[8px] opacity-80">{table.section}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Step 3: Celebration Add-Ons */}
          <Card className="space-y-3 rounded-2xl">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-serif font-bold text-ink">3. Celebration Add-ons (Optional)</h3>
            </div>

            <div className="space-y-2">
              {addOnOptions.map(addOn => {
                const isChecked = selectedAddOns.includes(addOn.id);
                return (
                  <div
                    key={addOn.id}
                    onClick={() => toggleAddOn(addOn.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      isChecked
                        ? 'border-primary bg-primary/5 text-ink'
                        : 'border-line hover:bg-bg-alt text-ink-soft'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="w-4 h-4 text-primary rounded"
                      />
                      <span className="text-xs font-semibold text-ink">{addOn.name}</span>
                    </div>
                    <span className="text-xs font-bold text-primary font-mono">+₹{addOn.price}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Step 4: Pre-Order Welcome Starters */}
          <Card className="space-y-3 rounded-2xl">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-serif font-bold text-ink">4. Pre-Order Starters for Arrival (Optional)</h3>
            </div>
            <p className="text-[11px] text-ink-soft">
              Dishes pre-ordered here are held until you arrive and billed on your final dining check.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {preOrderMenu.map((item) => {
                const qty = preOrderCart[item.id] || 0;
                return (
                  <div key={item.id} className="p-2.5 rounded-xl border border-line bg-bg flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{item.name}</p>
                      <p className="text-[10px] text-ink-soft font-mono">₹{item.price}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {qty > 0 && (
                        <button
                          type="button"
                          onClick={() => updatePreOrderQty(item.id, -1)}
                          className="p-1 rounded-md border border-line hover:bg-bg-alt"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      )}
                      {qty > 0 && <span className="text-xs font-bold w-4 text-center">{qty}</span>}
                      <button
                        type="button"
                        onClick={() => updatePreOrderQty(item.id, 1)}
                        className="p-1 rounded-md border border-line bg-primary/10 text-primary hover:bg-primary/20"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Booking Confirmation checkout */}
          {selectedTable && (
            <Card className="space-y-3 rounded-2xl bg-primary/5 border-primary/20">
              <div className="flex justify-between items-center text-xs">
                <span className="text-ink-soft">Reservation Advance Credit:</span>
                <span className="font-bold text-ink font-mono">₹{advanceBookingBase}</span>
              </div>
              {addOnsTotal > 0 && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-ink-soft">Celebration Add-ons:</span>
                  <span className="font-bold text-ink font-mono">₹{addOnsTotal}</span>
                </div>
              )}
              {preOrderTotal > 0 && (
                <div className="flex justify-between items-center text-xs text-ink-soft">
                  <span>Pre-Order Estimate (Pay at Dining):</span>
                  <span className="font-mono">₹{preOrderTotal}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-sm font-bold text-ink pt-2 border-t border-line">
                <span>Total Payable Now:</span>
                <span className="text-primary font-mono text-base">₹{totalPayableNow}</span>
              </div>

              <Button
                variant="primary"
                fullWidth
                className="py-3 flex items-center justify-center gap-2 font-serif font-bold tracking-wide"
                onClick={handleConfirmBooking}
              >
                <Sparkles className="w-4.5 h-4.5" />
                <span>Pay ₹{totalPayableNow} Advance &amp; Confirm Table</span>
              </Button>
              <p className="text-[10px] text-ink-soft text-center leading-relaxed">
                ₹{totalPayableNow} advance will be fully credited against your final restaurant dining bill.
              </p>
            </Card>
          )}
        </>
      )}

      {/* Confirmation State overlay */}
      {bookingConfirmed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-ink/40 backdrop-blur-sm">
          <Card className="text-center max-w-sm space-y-4 rounded-3xl p-6 shadow-2xl">
            <div className="w-14 h-14 bg-emerald-500/20 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-ink">Booking Confirmed!</h3>
              <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                Your 3-hour reservation for {selectedTime} on {selectedDate} has been confirmed. Your ₹{totalPayableNow} credit will be applied to your final check.
              </p>
            </div>
            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setBookingConfirmed(false);
                  setActiveTab('list');
                }}
              >
                View My Bookings
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
