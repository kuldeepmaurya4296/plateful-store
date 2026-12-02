'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { Table } from '@/lib/types';
import {
  Grid,
  QrCode,
  Plus,
  Minus,
  Receipt,
  User,
  Smartphone,
  Printer,
  SlidersHorizontal,
  RefreshCw,
  UtensilsCrossed,
  ShoppingBag,
  Zap
} from 'lucide-react';
import Link from 'next/link';
import { generateClientId } from '@/lib/utils/clientId';

export const TableGridConsoleView: React.FC = () => {
  const { user } = useAuth();
  const { tables, menuItems, settleTableBill, updateTableStatus, addOrder, refreshData } = useApp();
  const { toast } = useToast();

  const restaurantId = user?.restaurantId || 'r1';
  const tenantTables = tables.filter(t => t.restaurantId === restaurantId);
  const tenantMenu = menuItems.filter(m => m.restaurantId === restaurantId && m.isAvailable !== false);
  const [selectedSection, setSelectedSection] = useState<'All' | 'Indoor' | 'Outdoor' | 'VIP' | 'Hall'>('All');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(tenantTables[0]?.id || null);
  const [sidebarMode, setSidebarMode] = useState<'table' | 'pos'>('table');
  const [posOrderType, setPosOrderType] = useState<'Dine-In' | 'PickUp' | 'Quick Bill'>('Dine-In');
  const [posCart, setPosCart] = useState<Record<string, number>>({});
  const [posPrepNote, setPosPrepNote] = useState('');
  const [posGuestName, setPosGuestName] = useState('');
  const [isPunchingKOT, setIsPunchingKOT] = useState(false);
  const [isRegeneratingQR, setIsRegeneratingQR] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showBulkQRModal, setShowBulkQRModal] = useState(false);
  const [qrTableNumber, setQrTableNumber] = useState<number | null>(null);
  const [settlingPaymentMode, setSettlingPaymentMode] = useState<'Cash' | 'Card' | 'UPI'>('UPI');
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [showManageTablesModal, setShowManageTablesModal] = useState(false);

  // New Table Form state
  const [newTableNumber, setNewTableNumber] = useState<number>(tenantTables.length + 1);
  const [newTableCapacity, setNewTableCapacity] = useState<number>(4);
  const [newTableSection, setNewTableSection] = useState<'Indoor' | 'Outdoor' | 'VIP' | 'Hall'>('Indoor');
  const [newTableIsJoinable, setNewTableIsJoinable] = useState<boolean>(true);
  const [isSubmittingTable, setIsSubmittingTable] = useState(false);

  const selectedTable = tenantTables.find(t => t.id === selectedTableId);

  const filteredTables = tenantTables.filter(t => {
    if (selectedSection === 'All') return true;
    return t.section === selectedSection;
  });

  const getStatusBadge = (table: Table) => {
    if (table.hasBillBadge || table.status === 'billing') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-600 text-white animate-pulse">BILL REQ</span>;
    }
    if (table.status === 'occupied') {
      return <Badge variant="danger">Occupied</Badge>;
    }
    if (table.status === 'booked_soon') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-500 text-black">Starts Soon</span>;
    }
    if (table.status === 'booked_later') {
      return <Badge variant="neutral">Booked Later</Badge>;
    }
    return <Badge variant="success">Available</Badge>;
  };

  const getTableBorderColor = (table: Table) => {
    if (selectedTableId === table.id) return 'border-primary ring-2 ring-primary/30 shadow-lg';
    if (table.hasBillBadge || table.status === 'billing') return 'border-rose-500 ring-2 ring-rose-500/20';
    if (table.status === 'occupied') return 'border-rose-500';
    if (table.status === 'booked_soon') return 'border-amber-500 bg-amber-50/20 dark:bg-amber-950/10';
    if (table.status === 'booked_later') return 'border-neutral-400 opacity-90';
    return 'border-emerald-500/80';
  };

  const handleTableClick = (tableId: string) => {
    setSelectedTableId(tableId);
  };

  const handlePrintQR = (tableNum: number) => {
    setQrTableNumber(tableNum);
    setShowQRModal(true);
  };

  const handleRegenerateQR = async (tableId: string, tableNum: number) => {
    setIsRegeneratingQR(true);
    try {
      const res = await fetch(`/api/tables/${tableId}/qr/regenerate`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        await refreshData();
        toast({
          type: 'success',
          title: 'QR Token Rotated',
          description: `Table #${tableNum} issued fresh QR (${data.qrToken}). Previous QR expired.`
        });
      } else {
        toast({ type: 'error', title: 'Rotation Failed', description: data.error || 'Could not regenerate QR token.' });
      }
    } catch {
      toast({ type: 'error', title: 'Network Error', description: 'Could not reach QR service.' });
    } finally {
      setIsRegeneratingQR(false);
    }
  };

  const updatePosQty = (itemId: string, delta: number) => {
    setPosCart(prev => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const handlePunchPOSOrder = async () => {
    const orderItems = Object.entries(posCart).map(([id, quantity]) => {
      const dish = tenantMenu.find(m => m.id === id);
      return {
        menuItemId: id,
        name: dish?.name || 'Dish',
        quantity,
        price: dish?.price || 0,
      };
    });

    if (orderItems.length === 0) {
      toast({ type: 'error', title: 'Empty KOT', description: 'Add at least one menu item to punch an order.' });
      return;
    }

    if (posOrderType === 'Dine-In' && !selectedTable) {
      toast({ type: 'error', title: 'Select Table', description: 'Pick a floor table first for Dine-In KOT.' });
      return;
    }

    setIsPunchingKOT(true);
    try {
      const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const guestName = posGuestName.trim() || (posOrderType === 'PickUp' ? 'Counter PickUp Guest' : posOrderType === 'Quick Bill' ? 'Quick Bill Walk-in' : selectedTable?.activeSession?.customerName || 'Walk-in Guest');

      await addOrder({
        id: generateClientId('ord'),
        restaurantId,
        type: posOrderType === 'Dine-In' ? 'dine-in' : 'online',
        tableNumber: posOrderType === 'Dine-In' && selectedTable ? selectedTable.number : undefined,
        customerName: guestName,
        customerPhone: selectedTable?.activeSession?.customerPhone || '+91-9876500000',
        deliveryAddress: posOrderType !== 'Dine-In' ? `${posOrderType}${posPrepNote ? ` - ${posPrepNote}` : ''}` : undefined,
        items: orderItems,
        total: subtotal,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      if (posOrderType === 'Dine-In' && selectedTable) {
        const mergedItems = [...(selectedTable.activeSession?.items || []), ...orderItems];
        const mergedTotal = mergedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
        updateTableStatus(selectedTable.id, 'occupied', {
          customerName: guestName,
          customerPhone: selectedTable.activeSession?.customerPhone || '+91-9876500000',
          startedBy: user?.name || 'Manager POS',
          startedAt: selectedTable.activeSession?.startedAt || new Date().toISOString(),
          items: mergedItems,
          total: mergedTotal,
          preparationNote: posPrepNote || selectedTable.activeSession?.preparationNote,
        });
      }

      setPosCart({});
      setPosPrepNote('');
      setPosGuestName('');
      await refreshData();
      toast({
        type: 'success',
        title: `${posOrderType} KOT Sent`,
        description: `${orderItems.length} item line(s) dispatched to Kitchen KDS.`
      });
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Failed to punch POS order.' });
    } finally {
      setIsPunchingKOT(false);
    }
  };

  const handleSaveNewTable = async () => {
    setIsSubmittingTable(true);
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: `t_${newTableNumber}`,
          number: newTableNumber,
          capacity: newTableCapacity,
          status: 'available',
          section: newTableSection,
          isJoinable: newTableIsJoinable,
          counterId: newTableSection === 'Indoor' ? 'c1' : 'c2',
          restaurantId: user?.restaurantId || 'r1',
          qrToken: `qr_t${newTableNumber}`,
        }),
      });

      if (res.ok) {
        toast({
          type: 'success',
          title: 'Table Added',
          description: `Table ${newTableNumber} (${newTableSection}, ${newTableCapacity} seats) configured successfully.`
        });
        setShowManageTablesModal(false);
        window.location.reload();
      } else {
        const err = await res.json();
        toast({ type: 'error', title: 'Error', description: err.error || 'Failed to add table' });
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Network request failed' });
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const handleSettleComplete = async () => {
    if (!selectedTable) return;

    const bill = await settleTableBill(selectedTable.id, settlingPaymentMode, user?.name || 'Vikram Mehta');

    if (bill) {
      toast({
        type: 'success',
        title: 'Bill Settled',
        description: `Bill ${bill.id} generated. Table ${selectedTable.number} is now Available.`
      });
      setShowSettleModal(false);
      setSelectedTableId(null);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-10rem)] min-h-[480px]">
      {/* Left Grid Panel */}
      <div className="flex-1 space-y-4 flex flex-col min-h-0">
        <div className="flex flex-wrap justify-between items-center gap-3 flex-shrink-0">
          <div>
            <h1 className="text-xl font-serif font-bold text-ink">Floor Table Console</h1>
            <p className="text-xs text-ink-soft font-medium">Real-time occupancy, 4-status color codes & PDF QR generators.</p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBulkQRModal(true)}
              className="flex gap-1.5 items-center text-xs"
            >
              <Printer className="w-3.5 h-3.5 text-primary" />
              <span>All QRs (PDF)</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowManageTablesModal(true)}
              className="flex gap-1.5 items-center text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
              <span>Manage Tables</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setNewTableNumber(tenantTables.length + 1);
                setShowManageTablesModal(true);
              }}
              className="flex gap-1 items-center text-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Table</span>
            </Button>
          </div>
        </div>

        {/* Section Filter Tabs */}
        <div className="flex items-center gap-1 border-b border-line pb-2 overflow-x-auto">
          {(['All', 'Indoor', 'Outdoor', 'VIP', 'Hall'] as const).map((sec) => (
            <button
              key={sec}
              onClick={() => setSelectedSection(sec)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${selectedSection === sec
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-soft hover:text-ink hover:bg-bg-alt'
                }`}
            >
              {sec} ({sec === 'All' ? tenantTables.length : tenantTables.filter(t => t.section === sec).length})
            </button>
          ))}
        </div>

        {/* Tables Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 overflow-y-auto pr-1 flex-1">
          {filteredTables.map(table => (
            <Card
              key={table.id}
              onClick={() => handleTableClick(table.id)}
              className={`cursor-pointer transition-all border-2 flex flex-col justify-between p-4 rounded-2xl ${getTableBorderColor(table)}`}
            >
              <div className="flex justify-between items-start gap-1">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif font-black text-lg text-ink">T-{table.number}</span>
                    {table.section && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-bg-soft text-ink-soft border border-line">
                        {table.section}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-ink-soft mt-0.5">Cap: <span className="font-semibold text-ink">{table.capacity} seats</span></p>
                </div>
                {getStatusBadge(table)}
              </div>

              <div className="my-2.5 space-y-1">
                {table.activeSession ? (
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-primary truncate">
                      {table.activeSession.customerName}
                    </p>
                    <p className="text-[10px] text-ink-soft flex items-center justify-between">
                      <span>{table.activeSession.items.length} items</span>
                      <span className="font-bold text-ink">₹{table.activeSession.total}</span>
                    </p>
                  </div>
                ) : table.upcomingBooking ? (
                  <div className="text-[10px] bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20">
                    <p className="font-bold text-amber-800 dark:text-amber-300 truncate">
                      {table.upcomingBooking.customerName}
                    </p>
                    <p className="text-[9px] text-ink-soft">
                      In {table.upcomingBooking.startsInMinutes}m {table.upcomingBooking.hasPreOrder ? '• Pre-order' : ''}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-ink-soft italic flex items-center justify-between">
                    <span>Available</span>
                  </p>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-line/60">
                <span className="text-[10px] text-ink-soft font-mono">
                  {table.counterId ? `Counter ${table.counterId.toUpperCase()}` : 'Floor Area'}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrintQR(table.number);
                  }}
                  className="p-1.5 hover:bg-bg-alt rounded-lg text-ink-soft hover:text-primary transition-colors"
                  title="Print QR Flyer"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Right Sidebar Detail Panel */}
      <div className="w-full lg:w-96 flex-shrink-0">
        <Card className="h-full flex flex-col justify-between space-y-4 rounded-2xl">
          <div className="flex gap-1.5 bg-bg p-1 rounded-xl border border-line">
            <button
              type="button"
              onClick={() => setSidebarMode('table')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                sidebarMode === 'table' ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:text-ink'
              }`}
            >
              Table Details
            </button>
            <button
              type="button"
              onClick={() => setSidebarMode('pos')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                sidebarMode === 'pos' ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:text-ink'
              }`}
            >
              POS / Quick KOT
            </button>
          </div>

          {sidebarMode === 'pos' ? (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { id: 'Dine-In' as const, icon: UtensilsCrossed },
                    { id: 'PickUp' as const, icon: ShoppingBag },
                    { id: 'Quick Bill' as const, icon: Zap }
                  ]).map(mode => {
                    const Icon = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPosOrderType(mode.id)}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                          posOrderType === mode.id
                            ? 'bg-primary/10 border-primary text-primary'
                            : 'bg-bg border-line text-ink-soft hover:text-ink'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{mode.id}</span>
                      </button>
                    );
                  })}
                </div>

                {posOrderType === 'Dine-In' && (
                  <p className="text-[11px] text-ink-soft font-medium">
                    Target Table:{' '}
                    <span className="font-bold text-ink">
                      {selectedTable ? `Table #${selectedTable.number} (${selectedTable.section || 'Floor'})` : 'Select a table on left'}
                    </span>
                  </p>
                )}

                <input
                  type="text"
                  value={posGuestName}
                  onChange={e => setPosGuestName(e.target.value)}
                  placeholder="Guest name (optional)"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-line bg-bg text-ink"
                />

                <div className="max-h-56 overflow-y-auto divide-y divide-line/60 border border-line rounded-xl bg-bg p-2">
                  {tenantMenu.map(dish => (
                    <div key={dish.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate">{dish.name}</p>
                        <p className="text-[10px] text-ink-soft font-mono">₹{dish.price}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => updatePosQty(dish.id, -1)}
                          className="w-6 h-6 rounded border border-line bg-bg-card flex items-center justify-center text-ink hover:bg-bg-alt"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold">{posCart[dish.id] || 0}</span>
                        <button
                          type="button"
                          onClick={() => updatePosQty(dish.id, 1)}
                          className="w-6 h-6 rounded border border-line bg-bg-card flex items-center justify-center text-ink hover:bg-bg-alt"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={posPrepNote}
                  onChange={e => setPosPrepNote(e.target.value)}
                  placeholder="Kitchen prep note (e.g., Less spicy, Jain)"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-line bg-bg text-ink"
                />
              </div>

              <div className="pt-3 border-t border-line space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-ink-soft">POS Cart Subtotal</span>
                  <span className="text-primary font-mono">
                    ₹{Object.entries(posCart).reduce((sum, [id, qty]) => {
                      const d = tenantMenu.find(m => m.id === id);
                      return sum + (d?.price || 0) * qty;
                    }, 0)}
                  </span>
                </div>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handlePunchPOSOrder}
                  disabled={isPunchingKOT}
                >
                  {isPunchingKOT ? 'Sending to KDS...' : `Send ${posOrderType} KOT`}
                </Button>
              </div>
            </div>
          ) : selectedTable ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start border-b border-line pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif font-black text-xl text-ink">Table {selectedTable.number}</h3>
                      {selectedTable.section && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary">
                          {selectedTable.section}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-soft mt-0.5">Capacity: {selectedTable.capacity} guests • QR: {selectedTable.qrToken}</p>
                  </div>
                  {getStatusBadge(selectedTable)}
                </div>

                {/* Session Details */}
                <div className="mt-4 space-y-3">
                  {selectedTable.activeSession ? (
                    <>
                      <div className="bg-bg p-3.5 rounded-xl border border-line space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-ink-soft">Guest Name:</span>
                          <span className="font-bold text-ink">{selectedTable.activeSession.customerName}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-ink-soft">Phone Number:</span>
                          <span className="font-mono text-ink">{selectedTable.activeSession.customerPhone}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-ink-soft">Started At:</span>
                          <span className="text-ink-soft">
                            {new Date(selectedTable.activeSession.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {selectedTable.activeSession.preparationNote && (
                          <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                            <strong>Note:</strong> {selectedTable.activeSession.preparationNote}
                          </div>
                        )}
                      </div>

                      {/* Items List */}
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft mb-2">
                          Ordered Items ({selectedTable.activeSession.items.length})
                        </h4>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 divide-y divide-line/40">
                          {selectedTable.activeSession.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs py-1.5 first:pt-0">
                              <span className="text-ink font-medium">{item.quantity}x {item.name}</span>
                              <span className="font-mono font-bold text-ink">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Total calculation */}
                      <div className="border-t border-line pt-3 flex justify-between items-center text-sm font-bold">
                        <span className="text-ink">Current Subtotal</span>
                        <span className="text-primary font-mono text-base">₹{selectedTable.activeSession.total}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 space-y-2">
                      <Grid className="w-8 h-8 text-ink-soft/40 mx-auto" />
                      <p className="text-xs text-ink-soft">This table is currently available for walk-ins or reservations.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-4 border-t border-line">
                {(selectedTable.status === 'billing' || selectedTable.hasBillBadge) && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => setShowSettleModal(true)}
                    className="flex gap-2 justify-center items-center py-2.5"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>Complete Bill Settlement</span>
                  </Button>
                )}

                {selectedTable.status === 'occupied' && !selectedTable.hasBillBadge && (
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => updateTableStatus(selectedTable.id, 'billing')}
                    className="flex gap-2 justify-center items-center py-2"
                  >
                    <Receipt className="w-4 h-4 text-primary" />
                    <span>Move to Billing Status</span>
                  </Button>
                )}

                {selectedTable.status === 'available' && (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      updateTableStatus(selectedTable.id, 'occupied', {
                        customerName: 'Walk-in Guest',
                        customerPhone: '+91-9876500000',
                        startedBy: user?.name || 'Manager',
                        startedAt: new Date().toISOString(),
                        items: [],
                        total: 0
                      });
                    }}
                    className="flex gap-2 justify-center items-center py-2"
                  >
                    <User className="w-4 h-4" />
                    <span>Occupy Table for Walk-in</span>
                  </Button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => handlePrintQR(selectedTable.number)}
                    className="flex gap-1.5 justify-center items-center py-2 text-xs"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Print QR</span>
                  </Button>
                  <Button
                    variant="outline"
                    fullWidth
                    disabled={isRegeneratingQR}
                    onClick={() => handleRegenerateQR(selectedTable.id, selectedTable.number)}
                    className="flex gap-1.5 justify-center items-center py-2 text-xs"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingQR ? 'animate-spin' : ''}`} />
                    <span>Rotate QR</span>
                  </Button>
                </div>

                {selectedTable.status === 'available' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete Table ${selectedTable.number}?`)) return;
                      const res = await fetch(`/api/tables/${selectedTable.id}`, { method: 'DELETE' });
                      const data = await res.json();
                      if (res.ok) {
                        toast({ type: 'success', title: 'Table Deleted', description: `Table ${selectedTable.number} removed.` });
                        window.location.reload();
                      } else {
                        toast({ type: 'error', title: 'Cannot Delete', description: data.error || 'Table removal failed.' });
                      }
                    }}
                    className="w-full py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-500/10 rounded-lg transition"
                  >
                    Remove Table from Floor Plan
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-20 text-ink-soft text-xs">
              Select a table from the floor layout to inspect status & settle bills.
            </div>
          )}
        </Card>
      </div>

      {/* MANAGE TABLES MODAL */}
      <Modal
        isOpen={showManageTablesModal}
        onClose={() => setShowManageTablesModal(false)}
        title="Manage Tables & Floor Layout"
      >
        <div className="space-y-4">
          <p className="text-xs text-ink-soft">
            Configure restaurant dining tables, capacities, sections (Indoor, Outdoor, VIP, Hall), and table joining rules.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-ink-soft block mb-1">Table Number</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewTableNumber(Math.max(1, newTableNumber - 1))}
                  className="p-2 border border-line rounded-lg hover:bg-bg-alt text-ink"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(Number(e.target.value))}
                  className="w-full text-center py-2 border border-line rounded-lg text-sm font-bold bg-bg text-ink"
                />
                <button
                  type="button"
                  onClick={() => setNewTableNumber(newTableNumber + 1)}
                  className="p-2 border border-line rounded-lg hover:bg-bg-alt text-ink"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-ink-soft block mb-1">Seating Capacity</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewTableCapacity(Math.max(1, newTableCapacity - 1))}
                  className="p-2 border border-line rounded-lg hover:bg-bg-alt text-ink"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  value={newTableCapacity}
                  onChange={(e) => setNewTableCapacity(Number(e.target.value))}
                  className="w-full text-center py-2 border border-line rounded-lg text-sm font-bold bg-bg text-ink"
                />
                <button
                  type="button"
                  onClick={() => setNewTableCapacity(newTableCapacity + 1)}
                  className="p-2 border border-line rounded-lg hover:bg-bg-alt text-ink"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-ink-soft block mb-1">Floor Section</label>
            <div className="grid grid-cols-4 gap-2">
              {(['Indoor', 'Outdoor', 'VIP', 'Hall'] as const).map(sec => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setNewTableSection(sec)}
                  className={`py-2 text-xs font-bold rounded-lg border transition ${newTableSection === sec
                      ? 'bg-primary text-white border-primary'
                      : 'bg-bg text-ink-soft border-line hover:text-ink'
                    }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-bg rounded-xl border border-line">
            <div>
              <span className="text-xs font-bold text-ink block">Joinable Table</span>
              <span className="text-[10px] text-ink-soft block">Can be combined with adjacent tables for large parties</span>
            </div>
            <input
              type="checkbox"
              checked={newTableIsJoinable}
              onChange={(e) => setNewTableIsJoinable(e.target.checked)}
              className="w-4 h-4 text-primary rounded"
            />
          </div>

          <div className="pt-2 flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowManageTablesModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              onClick={handleSaveNewTable}
              disabled={isSubmittingTable}
            >
              {isSubmittingTable ? 'Saving...' : 'Add / Update Table'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Settlement Modal */}
      <Modal
        isOpen={showSettleModal}
        onClose={() => setShowSettleModal(false)}
        title={`Settle Bill - Table ${selectedTable?.number}`}
      >
        <div className="space-y-4">
          <div className="bg-bg p-3.5 rounded-xl border border-line text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink-soft">Guest:</span>
              <span className="font-bold text-ink">{selectedTable?.activeSession?.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-soft">Subtotal:</span>
              <span className="font-mono text-ink">₹{selectedTable?.activeSession?.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-soft">GST (5% CGST+SGST):</span>
              <span className="font-mono text-ink">₹{Math.round((selectedTable?.activeSession?.total || 0) * 0.05)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-primary pt-2 border-t border-line">
              <span>Grand Total:</span>
              <span>₹{Math.round((selectedTable?.activeSession?.total || 0) * 1.05)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-ink-soft">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {(['UPI', 'Card', 'Cash'] as const).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSettlingPaymentMode(mode)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${settlingPaymentMode === mode
                      ? 'border-primary bg-primary-soft text-primary font-bold'
                      : 'border-line bg-bg text-ink-soft hover:text-ink'
                    }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <Button variant="primary" fullWidth onClick={handleSettleComplete} className="py-2.5">
            Confirm & Issue Invoice
          </Button>
        </div>
      </Modal>

      {/* Printable QR Flyer Modal */}
      <Modal
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
        title={`Table ${qrTableNumber} — Digital QR Menu Flyer`}
      >
        <div className="space-y-4 text-center">
          <div className="p-6 bg-gradient-to-b from-bg-card to-bg-alt border-2 border-primary/30 rounded-2xl max-w-xs mx-auto space-y-4 shadow-xl">
            <div className="inline-flex bg-primary/10 text-primary p-2 rounded-xl">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-xl text-ink">Spice Route</h4>
              <p className="text-xs font-bold text-primary uppercase tracking-wider">Table {qrTableNumber}</p>
            </div>

            {/* Simulated QR Code Frame */}
            <div className="w-44 h-44 bg-white border-4 border-ink rounded-xl p-3 flex flex-col items-center justify-center mx-auto shadow-inner relative overflow-hidden">
              <div className="grid grid-cols-5 gap-1.5 w-full h-full p-1 bg-ink/5 rounded">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-xs ${i % 2 === 0 || i % 5 === 0 || i === 12 || i === 24
                        ? 'bg-ink'
                        : 'bg-transparent'
                      }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-[11px] font-semibold text-ink-soft leading-tight">
              Scan with phone camera to view menu, call captain, and place direct orders.
            </p>

            <span className="text-[10px] font-mono text-ink-soft/70 block border-t border-line/60 pt-2">
              URL: http://localhost:3000/menu/t{qrTableNumber}
            </span>
          </div>

          <div className="flex gap-2">
            <Link
              href={`/menu/t${qrTableNumber}`}
              target="_blank"
              className="flex-1 py-2.5 px-3 bg-bg-alt border border-line hover:border-primary/40 rounded-lg text-xs font-bold text-ink transition-all flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-4 h-4 text-primary" />
              <span>Test Menu Link</span>
            </Link>
            <Button variant="primary" className="flex-1" onClick={() => window.print()}>
              Print QR Sticker
            </Button>
          </div>
        </div>
      </Modal>

      {/* Bulk Printable QR Flyer Sheet Modal */}
      <Modal
        isOpen={showBulkQRModal}
        onClose={() => setShowBulkQRModal(false)}
        title="Bulk Table QR Code Sheet (Print / Export PDF)"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-soft">
            <span>All {tenantTables.length} floor tables ready for print-to-PDF.</span>
            <Button variant="primary" size="sm" onClick={() => window.print()} className="flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto p-1">
            {tenantTables.map((tbl) => (
              <div
                key={tbl.id}
                className="p-3 border-2 border-primary/30 rounded-xl bg-bg-card text-center space-y-2"
              >
                <div className="text-xs font-serif font-black text-ink">Spice Route</div>
                <div className="text-[11px] font-bold text-primary uppercase">
                  Table {tbl.number} {tbl.section ? `• ${tbl.section}` : ''}
                </div>
                <div className="w-24 h-24 bg-white border-2 border-ink rounded-lg p-1.5 mx-auto flex items-center justify-center">
                  <QrCode className="w-16 h-16 text-ink" />
                </div>
                <div className="text-[9px] font-mono text-ink-soft truncate">/menu/{tbl.qrToken}</div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
