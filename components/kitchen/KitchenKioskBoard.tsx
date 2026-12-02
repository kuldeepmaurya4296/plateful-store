'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Flame, 
  Clock, 
  AlertTriangle, 
  RotateCcw, 
  CheckCircle2, 
  UtensilsCrossed, 
  Package, 
  Globe, 
  CalendarClock, 
  ShieldCheck, 
  Volume2, 
  VolumeX, 
  RefreshCw,
  LogOut,
  Boxes,
  CheckSquare,
  Square
} from 'lucide-react';
import { signOut } from 'next-auth/react';

interface TicketItem {
  name: string;
  quantity: number;
  notes?: string;
  isAddOn?: boolean;
  prepared?: boolean;
}

interface Ticket {
  id: string;
  serialNumber: number;
  restaurantId: string;
  orderId?: string;
  source: 'dine_in' | 'parcel' | 'online' | 'preorder';
  tableNumber?: number;
  customerName?: string;
  items: TicketItem[];
  preparationNote?: string;
  isUrgentPreorder?: boolean;
  status: 'pending' | 'preparing' | 'ready' | 'completed' | 'recalled';
  createdAt: string;
  readyAt?: string;
}

interface InventoryOption {
  id: string;
  name: string;
  currentStock: number;
  unit: string;
}

interface KitchenUser {
  id?: string;
  name?: string;
  role?: string;
}

export default function KitchenKioskBoard({ user }: { user: KitchenUser }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [recalledTickets, setRecalledTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [showRecallDrawer, setShowRecallDrawer] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [verifiedPin, setVerifiedPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [chefVerified, setChefVerified] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [inventoryList, setInventoryList] = useState<InventoryOption[]>([]);
  const [selectedInvId, setSelectedInvId] = useState('');
  const [deductQty, setDeductQty] = useState('1');
  const [deductReason, setDeductReason] = useState<'Used in cooking' | 'Wasted'>('Used in cooking');
  const [deductMessage, setDeductMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'preparing' | 'ready'>('all');
  
  const previousTicketCount = useRef(0);

  const playAlertChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch {
      // AudioContext not allowed before user interaction
    }
  };

  const fetchTickets = async () => {
    try {
      const res = await fetch('/api/kitchen/tickets?includeRecalled=true');
      if (res.ok) {
        const data = await res.json();
        const active: Ticket[] = data.tickets || [];
        const recalled: Ticket[] = data.recalled || [];

        if (active.length > previousTicketCount.current && previousTicketCount.current > 0) {
          playAlertChime();
        }
        previousTicketCount.current = active.length;

        setTickets(active);
        setRecalledTickets(recalled);
      }
    } catch (e) {
      console.error('Failed to load tickets', e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInventoryList = async () => {
    try {
      const res = await fetch('/api/inventory');
      if (res.ok) {
        const data = await res.json();
        setInventoryList(data);
        if (data.length > 0 && !selectedInvId) {
          setSelectedInvId(data[0].id);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const res = await fetch('/api/kitchen/tickets?includeRecalled=true');
        if (res.ok && active) {
          const data = await res.json();
          const activeTicketsList: Ticket[] = data.tickets || [];
          const recalledList: Ticket[] = data.recalled || [];
          previousTicketCount.current = activeTicketsList.length;
          setTickets(activeTicketsList);
          setRecalledTickets(recalledList);
        }
      } catch (e) {
        console.error('Failed to load tickets', e);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadInitial();
    const interval = setInterval(() => {
      loadInitial();
      setNow(Date.now());
    }, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleUpdateStatus = async (ticketId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/kitchen/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await fetchTickets();
      }
    } catch (e) {
      console.error('Failed to update ticket status', e);
    }
  };

  const handleToggleItemPrepared = async (ticketId: string, itemIndex: number) => {
    try {
      const res = await fetch(`/api/kitchen/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toggleItemIndex: itemIndex }),
      });
      if (res.ok) {
        await fetchTickets();
      }
    } catch {
      // ignore
    }
  };

  const handleRecall = async (ticketId: string) => {
    await handleUpdateStatus(ticketId, 'recalled');
    setShowRecallDrawer(false);
  };

  const handleVerifyPin = async () => {
    setPinError('');
    try {
      const res = await fetch('/api/kitchen/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: enteredPin }),
      });
      const data = await res.json();
      if (res.ok && data.authorized) {
        setChefVerified(true);
        setVerifiedPin(enteredPin);
        setShowPinModal(false);
        setEnteredPin('');
        await fetchInventoryList();
        setShowStockModal(true);
      } else {
        setPinError(data.error || 'Invalid PIN');
        setEnteredPin('');
      }
    } catch {
      setPinError('Verification request failed');
    }
  };

  const handleDeductInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeductMessage('');
    try {
      const res = await fetch('/api/kitchen/inventory/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedInvId,
          quantityUsed: Number(deductQty),
          reason: deductReason,
          pin: verifiedPin || '1234',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setDeductMessage(`Deducted ${data.deducted} ${data.item.unit} of ${data.item.name}. New stock: ${data.item.currentStock} ${data.item.unit}`);
        await fetchInventoryList();
      } else {
        setDeductMessage(data.error || 'Failed to deduct stock');
      }
    } catch {
      setDeductMessage('Network error updating inventory.');
    }
  };

  const getElapsedMinutes = (createdAt: string) => {
    const elapsedMs = now - new Date(createdAt).getTime();
    return Math.floor(elapsedMs / (1000 * 60));
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'dine_in':
        return <UtensilsCrossed className="w-4 h-4 text-emerald-400" />;
      case 'parcel':
        return <Package className="w-4 h-4 text-sky-400" />;
      case 'online':
        return <Globe className="w-4 h-4 text-purple-400" />;
      case 'preorder':
        return <CalendarClock className="w-4 h-4 text-amber-400" />;
      default:
        return <Flame className="w-4 h-4 text-orange-400" />;
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (statusFilter === 'all') return true;
    return t.status === statusFilter;
  });

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans select-none">
      {/* Top Tablet Kiosk Header */}
      <header className="bg-neutral-900 border-b border-neutral-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600/20 border border-orange-500/30 flex items-center justify-center text-orange-500">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">Kitchen KOT Kiosk</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-medium">
                LIVE SYNC
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Spice Route • {user?.name || 'Chef Station'} ({user?.role?.toUpperCase() || 'HEAD_CHEF'})
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
          {(['all', 'pending', 'preparing', 'ready'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                statusFilter === filter
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {filter} {filter === 'all' ? `(${tickets.length})` : `(${tickets.filter(t => t.status === filter).length})`}
            </button>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border text-sm flex items-center gap-1.5 transition ${
              soundEnabled
                ? 'bg-neutral-800 text-neutral-200 border-neutral-700 hover:bg-neutral-700'
                : 'bg-neutral-900 text-neutral-500 border-neutral-800'
            }`}
            title={soundEnabled ? 'Mute Alert Chimes' : 'Enable Alert Chimes'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowRecallDrawer(true)}
            className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold flex items-center gap-1.5 text-neutral-200 transition"
          >
            <RotateCcw className="w-4 h-4 text-sky-400" />
            <span>Recall ({recalledTickets.length})</span>
          </button>

          <button
            onClick={() => {
              if (chefVerified) {
                fetchInventoryList();
                setShowStockModal(true);
              } else {
                setShowPinModal(true);
              }
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
              chefVerified
                ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800 hover:bg-emerald-900/40'
                : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700'
            }`}
          >
            {chefVerified ? <Boxes className="w-4 h-4 text-emerald-400" /> : <ShieldCheck className="w-4 h-4 text-amber-400" />}
            <span>{chefVerified ? 'Deduct Stock' : 'Head Chef Stock PIN'}</span>
          </button>

          <button
            onClick={() => fetchTickets()}
            className="p-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition"
            title="Refresh Tickets"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="p-2.5 rounded-xl bg-rose-950/30 hover:bg-rose-900/40 border border-rose-900/50 text-rose-300 transition"
            title="Sign out of Kitchen"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Tickets Grid */}
      <main className="flex-1 p-6 overflow-y-auto">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-neutral-500 gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
            <p className="text-sm font-medium">Connecting to Kitchen Ticket Stream...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-neutral-900/30 border border-dashed border-neutral-800 rounded-3xl">
            <CheckCircle2 className="w-16 h-16 text-emerald-500/40 mb-4" />
            <h2 className="text-xl font-bold text-neutral-300">All Kitchen Orders Clear!</h2>
            <p className="text-sm text-neutral-500 max-w-sm mt-1">
              No orders waiting in {statusFilter} queue. Incoming punches from Captains and online pre-orders will pop up here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTickets.map((ticket) => {
              const elapsedMinutes = getElapsedMinutes(ticket.createdAt);
              const isAmber = elapsedMinutes >= 10 && elapsedMinutes < 20;
              const isRed = elapsedMinutes >= 20;

              return (
                <div
                  key={ticket.id}
                  className={`flex flex-col rounded-2xl border transition shadow-xl relative overflow-hidden ${
                    ticket.isUrgentPreorder
                      ? 'bg-neutral-900 border-amber-500/80 shadow-amber-950/30'
                      : isRed
                      ? 'bg-neutral-900 border-rose-600 shadow-rose-950/40 ring-1 ring-rose-500/40'
                      : isAmber
                      ? 'bg-neutral-900 border-amber-600/80 shadow-amber-950/20'
                      : 'bg-neutral-900/90 border-neutral-800'
                  }`}
                >
                  {ticket.isUrgentPreorder && (
                    <div className="bg-amber-500 text-black font-black text-xs px-3 py-1.5 flex items-center justify-center gap-1.5 uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>URGENT PRE-ORDER</span>
                    </div>
                  )}

                  {/* Ticket Header */}
                  <div className="p-4 border-b border-neutral-800 flex items-start justify-between gap-2 bg-neutral-950/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-white tracking-tight">
                          #{ticket.serialNumber}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700 flex items-center gap-1 font-medium">
                          {getSourceIcon(ticket.source)}
                          {ticket.source.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-400 mt-1 font-medium">
                        {ticket.tableNumber ? (
                          <span className="text-amber-400 font-bold text-sm">Table {ticket.tableNumber}</span>
                        ) : (
                          <span>{ticket.customerName || 'Takeaway'}</span>
                        )}
                        {ticket.customerName && ticket.tableNumber ? ` • ${ticket.customerName}` : ''}
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black ${
                        isRed
                          ? 'bg-rose-950 text-rose-300 border border-rose-700 animate-pulse'
                          : isAmber
                          ? 'bg-amber-950 text-amber-300 border border-amber-700'
                          : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{elapsedMinutes}m</span>
                    </div>
                  </div>

                  {ticket.preparationNote && (
                    <div className="px-4 py-2 bg-amber-950/30 border-b border-amber-900/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      <span>{ticket.preparationNote}</span>
                    </div>
                  )}

                  {/* Ticket Items List with tap-to-strikethrough prepared state */}
                  <div className="p-4 flex-1 flex flex-col gap-2.5 divide-y divide-neutral-800/60">
                    {ticket.items.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleToggleItemPrepared(ticket.id, idx)}
                        className="pt-2.5 first:pt-0 flex items-start justify-between gap-3 text-left w-full group cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 flex-1">
                          {item.prepared ? (
                            <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-5 h-5 text-neutral-600 group-hover:text-neutral-400 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`font-bold text-base transition ${
                                  item.prepared ? 'line-through text-neutral-500' : 'text-neutral-100'
                                }`}
                              >
                                {item.name}
                              </span>
                              {item.isAddOn && (
                                <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                                  ADD-ON
                                </span>
                              )}
                            </div>
                            {item.notes && (
                              <p className={`text-xs italic mt-0.5 ${item.prepared ? 'text-neutral-600' : 'text-neutral-400'}`}>
                                Note: {item.notes}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center font-black text-sm shrink-0 ${
                          item.prepared
                            ? 'bg-neutral-900 border-neutral-800 text-neutral-600'
                            : 'bg-neutral-800 text-orange-400 border-neutral-700'
                        }`}>
                          {item.quantity}x
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Bump / Action Footer */}
                  <div className="p-3 bg-neutral-950/80 border-t border-neutral-800 flex items-center gap-2">
                    {ticket.status === 'pending' && (
                      <button
                        onClick={() => handleUpdateStatus(ticket.id, 'preparing')}
                        className="flex-1 py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm tracking-wide transition active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-orange-950/50"
                      >
                        <Flame className="w-4 h-4" />
                        <span>START PREP</span>
                      </button>
                    )}

                    {ticket.status === 'preparing' && (
                      <button
                        onClick={() => handleUpdateStatus(ticket.id, 'ready')}
                        className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm tracking-wide transition active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>MARK READY</span>
                      </button>
                    )}

                    {ticket.status === 'ready' && (
                      <button
                        onClick={() => handleUpdateStatus(ticket.id, 'completed')}
                        className="flex-1 py-3 px-4 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-neutral-200 font-bold text-sm tracking-wide transition active:scale-95 flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>BUMP OUT (SERVED)</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Slide-out 10-Minute Recall Drawer */}
      {showRecallDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-neutral-900 border-l border-neutral-800 h-full p-6 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-sky-400" />
                <h3 className="text-lg font-bold text-white">Recall Tickets (Last 10 Min)</h3>
              </div>
              <button
                onClick={() => setShowRecallDrawer(false)}
                className="text-neutral-400 hover:text-white p-1 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {recalledTickets.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-8">
                  No recently bumped tickets within the 10-minute window.
                </p>
              ) : (
                recalledTickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-white">#{t.serialNumber}</span>
                      <span className="text-xs text-neutral-400">
                        {t.tableNumber ? `Table ${t.tableNumber}` : t.customerName}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-300">
                      {t.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                    </div>
                    <button
                      onClick={() => handleRecall(t.id)}
                      className="mt-2 w-full py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Recall to Active KOT</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Head Chef 4-Digit PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Head Chef PIN Verification</h3>
            <p className="text-xs text-neutral-400 text-center mt-1">
              Enter 4-digit PIN to unlock kitchen raw material deduction (Default: 1234).
            </p>

            <div className="my-6 flex gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xl font-bold ${
                    enteredPin.length > idx
                      ? 'border-orange-500 bg-orange-950/30 text-orange-400'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-600'
                  }`}
                >
                  {enteredPin.length > idx ? '•' : ''}
                </div>
              ))}
            </div>

            {pinError && (
              <p className="text-xs text-rose-400 mb-3 font-medium">{pinError}</p>
            )}

            <div className="grid grid-cols-3 gap-2 w-full max-w-xs mb-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                <button
                  key={digit}
                  onClick={() => enteredPin.length < 4 && setEnteredPin(enteredPin + digit)}
                  className="py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-lg active:scale-95 transition"
                >
                  {digit}
                </button>
              ))}
              <button
                onClick={() => setEnteredPin('')}
                className="py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 font-bold text-sm active:scale-95 transition"
              >
                CLEAR
              </button>
              <button
                onClick={() => enteredPin.length < 4 && setEnteredPin(enteredPin + '0')}
                className="py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-lg active:scale-95 transition"
              >
                0
              </button>
              <button
                onClick={handleVerifyPin}
                disabled={enteredPin.length !== 4}
                className="py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white font-bold text-sm active:scale-95 transition"
              >
                ENTER
              </button>
            </div>

            <button
              onClick={() => {
                setShowPinModal(false);
                setEnteredPin('');
                setPinError('');
              }}
              className="text-xs text-neutral-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Head Chef Inventory Deduction Modal */}
      {showStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <Boxes className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Kitchen Stock Deduction</h3>
              </div>
              <button
                onClick={() => {
                  setShowStockModal(false);
                  setDeductMessage('');
                }}
                className="text-neutral-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDeductInventory} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-neutral-400 block mb-1">Ingredient / Raw Material</label>
                <select
                  value={selectedInvId}
                  onChange={e => setSelectedInvId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white"
                >
                  {inventoryList.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      {inv.name} (Available: {inv.currentStock} {inv.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-400 block mb-1">Quantity Used</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={deductQty}
                    onChange={e => setDeductQty(e.target.value)}
                    required
                    className="w-full p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-400 block mb-1">Reason</label>
                  <select
                    value={deductReason}
                    onChange={e => setDeductReason(e.target.value as 'Used in cooking' | 'Wasted')}
                    className="w-full p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white"
                  >
                    <option value="Used in cooking">Used in cooking</option>
                    <option value="Wasted">Wasted / Spoiled</option>
                  </select>
                </div>
              </div>

              {deductMessage && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 font-medium">
                  {deductMessage}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStockModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-300"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-bold text-white"
                >
                  Confirm Deduction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
