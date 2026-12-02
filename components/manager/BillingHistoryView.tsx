'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Receipt, Search, Printer, RotateCcw } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export const BillingHistoryView: React.FC = () => {
  const { user } = useAuth();
  const { bills, refreshData } = useApp();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPaymentMode, setFilterPaymentMode] = useState<string>('all');
  const [refundTargetId, setRefundTargetId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [managerPin, setManagerPin] = useState('');
  const [isRefunding, setIsRefunding] = useState(false);

  const tenantBills = bills.filter(b => b.restaurantId === user?.restaurantId);
  const filteredBills = tenantBills.filter(bill => {
    const matchesSearch = 
      bill.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (bill.invoiceNumber && bill.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (bill.tableNumber !== undefined && bill.tableNumber.toString().includes(searchQuery)) ||
      bill.customerName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPaymentMode = 
      filterPaymentMode === 'all' || 
      bill.paymentMode.toLowerCase() === filterPaymentMode.toLowerCase();

    return matchesSearch && matchesPaymentMode;
  });

  const handleReprint = async (billId: string) => {
    try {
      const res = await fetch(`/api/bills/${billId}/reprint`, { method: 'POST' });
      if (res.ok) {
        toast({
          type: 'success',
          title: 'Receipt Reprinted',
          description: `Bill #${billId} reprint logged & queued for receipt printer.`
        });
        await refreshData();
      } else {
        toast({ type: 'error', title: 'Error', description: 'Could not log reprint.' });
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Network error' });
    }
  };

  const handleRefund = (billId: string) => {
    setRefundTargetId(billId);
    setRefundReason('');
    setManagerPin('');
  };

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTargetId || !refundReason.trim()) return;
    setIsRefunding(true);
    try {
      const res = await fetch(`/api/bills/${refundTargetId}/refund`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refundReason: refundReason.trim(), managerPin: managerPin.trim() || undefined }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          type: 'warning',
          title: 'Credit Note / Refund Issued',
          description: `Bill #${refundTargetId} marked refunded. Audit record created.`
        });
        setRefundTargetId(null);
        await refreshData();
      } else {
        toast({ type: 'error', title: 'Refund Rejected', description: data.error || 'Failed to process refund.' });
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Network error' });
    } finally {
      setIsRefunding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-serif font-bold text-ink">Billing History &amp; Invoices</h1>
        <p className="text-xs text-ink-soft font-medium mt-0.5">Search tax invoices, audit CGST/SGST breakdowns, reprint copies, or issue refunds.</p>
      </div>

      {/* Filters */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
        <div className="flex-1 max-w-sm relative">
          <Input
            placeholder="Search invoice, bill no, table, name..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 text-xs"
          />
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-3" />
        </div>

        <div className="flex bg-bg-alt p-0.5 rounded-lg border border-line text-xs font-semibold self-start md:self-auto">
          {['all', 'UPI', 'Cash', 'Card', 'Online'].map(mode => (
            <button
              key={mode}
              onClick={() => setFilterPaymentMode(mode)}
              className={`px-3.5 py-1.5 rounded-md capitalize transition-all cursor-pointer ${
                filterPaymentMode === mode
                  ? 'bg-bg-card text-ink shadow-sm'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </Card>

      {/* Billing list */}
      <div className="space-y-4">
        {filteredBills.length > 0 ? (
          filteredBills.map(bill => (
            <Card key={bill.id} className="!p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-line pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-ink">{bill.invoiceNumber || `#${bill.id}`}</span>
                    {bill.tableNumber && <Badge variant="neutral">Table {bill.tableNumber}</Badge>}
                    {(bill.refundStatus === 'refunded' || bill.refundStatus === 'Refunded') && (
                      <Badge variant="danger">REFUNDED</Badge>
                    )}
                    {bill.reprintCount && bill.reprintCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-bg-soft text-ink-soft border border-line">
                        Reprinted ×{bill.reprintCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-ink-soft font-semibold">
                    Settled at: {new Date(bill.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Badge variant="info">{bill.paymentMode}</Badge>
                  <span className="text-base font-bold text-primary font-mono">₹{bill.grandTotal}</span>
                </div>
              </div>

              {/* Items listing, Tax breakdown & Staff details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pr-2">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wider block">Staff &amp; Breakdown</span>
                  <div className="space-y-0.5 leading-tight font-medium text-ink">
                    <div>Opened by: <span className="font-semibold text-ink-soft">{bill.startedBy === 'u4' ? 'Aman Joshi' : (bill.startedBy === 'u3' ? 'Priya Nair' : 'Staff')}</span></div>
                    <div>Closed by: <span className="font-semibold text-ink-soft">{bill.settledBy}</span></div>
                    <div className="pt-1 text-[10px] text-ink-soft">
                      Sub: ₹{bill.subtotal ?? bill.total} · GST: ₹{bill.tax}
                      {bill.serviceCharge ? ` · Svc: ₹${bill.serviceCharge}` : ''}
                      {bill.advanceDeducted ? ` · Adv Credit: -₹${bill.advanceDeducted}` : ''}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wider block">Customer details</span>
                  <p className="font-semibold text-ink leading-tight">{bill.customerName}</p>
                  {bill.customerPhone && <p className="text-ink-soft mt-0.5">{bill.customerPhone}</p>}
                  {bill.refundReason && (
                    <p className="text-[10px] text-danger italic mt-1">Refund note: {bill.refundReason}</p>
                  )}
                </div>

                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wider block">Items</span>
                  {bill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between font-medium">
                      <span>{item.name} × {item.quantity}</span>
                      <span className="text-ink-soft font-mono">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bill actions */}
              <div className="flex gap-2 justify-end pt-3 border-t border-line">
                {bill.refundStatus !== 'refunded' && (
                  <Button variant="ghost" size="sm" onClick={() => handleRefund(bill.id)} className="flex gap-1.5 items-center text-xs text-danger hover:bg-danger-bg/25">
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Issue Refund</span>
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => handleReprint(bill.id)} className="flex gap-1.5 items-center text-xs border-line bg-bg">
                  <Printer className="w-3.5 h-3.5 text-ink-soft" />
                  <span>Print Receipt</span>
                </Button>
              </div>
            </Card>
          ))
        ) : (
          <div className="text-center py-16 bg-bg-card border border-line rounded-lg">
            <Receipt className="w-8 h-8 text-line mx-auto mb-3" />
            <h3 className="text-base font-serif font-semibold text-ink">No bills found</h3>
            <p className="text-xs text-ink-soft mt-1.5">No invoices match your search query.</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(refundTargetId)}
        onClose={() => setRefundTargetId(null)}
        title="Authorize Refund / Credit Note"
      >
        <form onSubmit={submitRefund} className="space-y-4">
          <Input
            label="Reason for Refund / Credit Note"
            placeholder="e.g., Dish returned / Duplicate billing adjustment"
            value={refundReason}
            onChange={e => setRefundReason(e.target.value)}
            required
          />
          <Input
            label={user?.role === 'cashier' ? 'Manager Authorization PIN (Required)' : 'Manager PIN (Optional)'}
            type="password"
            maxLength={6}
            placeholder="4-digit PIN (e.g. 2222)"
            value={managerPin}
            onChange={e => setManagerPin(e.target.value)}
            required={user?.role === 'cashier'}
          />
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setRefundTargetId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isRefunding}>
              {isRefunding ? 'Processing...' : 'Confirm Refund'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
