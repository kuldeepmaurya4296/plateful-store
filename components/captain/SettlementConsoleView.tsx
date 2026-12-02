'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, CreditCard, DollarSign, Camera, CheckCircle } from 'lucide-react';
import { OrderItem } from '@/lib/types';
import Link from 'next/link';
import { useScopedAccess } from '@/lib/hooks/useScopedAccess';

export const SettlementConsoleView: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const tableId = params?.tableId as string;

  const { user } = useAuth();
  const { settleTableBill } = useApp();
  const { toast } = useToast();
  const { checkTableAccess } = useScopedAccess();

  const { isAuthorized, table } = checkTableAccess(tableId);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Online'>('Online');
  const [slipPhotoUrl, setSlipPhotoUrl] = useState<string | null>(null);
  const [isUploadingSlip, setIsUploadingSlip] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [splitCount, setSplitCount] = useState<number>(1);
  const [includeServiceCharge, setIncludeServiceCharge] = useState(true);

  useEffect(() => {
    if (table && !isAuthorized) {
      toast({
        type: 'error',
        title: 'Access Denied',
        description: 'You are not authorized to view or manage this table.'
      });
      router.replace('/captain');
    }
  }, [isAuthorized, table, router, toast]);

  if (!table || !isAuthorized || !table.activeSession) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8 text-center">
        <h3 className="text-sm font-serif font-bold text-ink">Access Denied / No Active Order for Settlement</h3>
        <Link href="/captain">
          <Button variant="primary" className="mt-4">Back to Grid</Button>
        </Link>
      </div>
    );
  }

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSlip(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setSlipPhotoUrl(data.url);
        toast({
          type: 'success',
          title: 'Payment Proof Uploaded',
          description: 'Receipt photo attached and verified.'
        });
      } else {
        toast({
          type: 'error',
          title: 'Upload Failed',
          description: data.error || 'Could not upload screenshot.'
        });
      }
    } catch {
      toast({
        type: 'error',
        title: 'Upload Error',
        description: 'Failed to reach upload service.'
      });
    } finally {
      setIsUploadingSlip(false);
    }
  };

  const handleSettle = async () => {
    if (paymentMode === 'Online' && !slipPhotoUrl) {
      toast({
        type: 'error',
        title: 'Screenshot Required',
        description: 'For Online payments, captains must capture a success screenshot.'
      });
      return;
    }

    setIsSettling(true);

    const settledBill = await settleTableBill(
      table.id,
      paymentMode,
      user?.name || 'Aman Joshi',
      paymentMode === 'Online' ? slipPhotoUrl || undefined : undefined
    );

    if (settledBill) {
      toast({
        type: 'success',
        title: 'Table Settled',
        description: `Table ${table.number} has been settled. Bill: ${settledBill.id}.`
      });
      router.push('/captain');
    } else {
      setIsSettling(false);
      toast({
        type: 'error',
        title: 'Settlement Failed',
        description: 'Error closing table session.'
      });
    }
  };

  const subtotal = table.activeSession.total;
  const gst = Math.round(subtotal * 0.05);
  const serviceCharge = includeServiceCharge ? Math.round(subtotal * 0.05) : 0;
  const advanceDeducted = 0; // Or from reservation credit if linked
  const grandTotal = Math.max(0, subtotal + gst + serviceCharge - advanceDeducted);

  return (
    <div className="max-w-xl mx-auto px-4 py-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-line">
        <Link href={`/captain/order/${table.id}`}>
          <Button variant="ghost" size="sm" className="!p-1.5 rounded-full border border-line bg-bg">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-base font-serif font-bold text-ink leading-tight">
            Table {table.number} · Settlement
          </h2>
          <p className="text-[10px] text-ink-soft mt-0.5 font-medium">Session Total: ₹{grandTotal}</p>
        </div>
      </div>

      {/* Bill summary details */}
      <Card className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-soft">Order Summary</h3>
          <div className="flex gap-1 text-[10px] font-bold">
            <button
              onClick={() => setSplitCount(1)}
              className={`px-2 py-0.5 rounded cursor-pointer ${splitCount === 1 ? 'bg-primary text-bg' : 'bg-bg-alt text-ink-soft'}`}
            >
              Full
            </button>
            {[2, 3, 4].map(num => (
              <button
                key={num}
                onClick={() => setSplitCount(num)}
                className={`px-2 py-0.5 rounded cursor-pointer ${splitCount === num ? 'bg-primary text-bg' : 'bg-bg-alt text-ink-soft'}`}
              >
                Split {num}x
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2 border-b border-line pb-3">
          {table.activeSession.items.map((item: OrderItem, idx: number) => (
            <div key={idx} className="flex justify-between items-center text-xs text-ink">
              <span>{item.name} × {item.quantity}</span>
              <span className="font-medium text-ink-soft">₹{item.price * item.quantity}</span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5 text-xs text-ink-soft">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{subtotal}</span>
          </div>
          <div className="flex justify-between">
            <span>GST (5% CGST+SGST)</span>
            <span>₹{gst}</span>
          </div>
          <div className="flex justify-between items-center py-0.5">
            <span className="flex items-center gap-1.5">
              <span>Voluntary Service Charge (5%)</span>
              <button
                type="button"
                onClick={() => setIncludeServiceCharge(!includeServiceCharge)}
                className="text-[10px] text-primary underline font-bold"
              >
                {includeServiceCharge ? 'Remove' : 'Add'}
              </button>
            </span>
            <span>₹{serviceCharge}</span>
          </div>
          {advanceDeducted > 0 && (
            <div className="flex justify-between text-success font-medium">
              <span>Booking Advance Credit</span>
              <span>-₹{advanceDeducted}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-ink pt-1 border-t border-line">
            <span>Grand Total</span>
            <span className="text-primary">₹{grandTotal}</span>
          </div>
          {splitCount > 1 && (
            <div className="flex justify-between text-xs font-bold text-success bg-success-bg/30 p-2 rounded mt-2 border border-success/20">
              <span>Per Person ({splitCount}-way split)</span>
              <span>₹{Math.ceil(grandTotal / splitCount)}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Payment Selector */}
      <Card className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-soft">Payment Mode</h3>
        
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setPaymentMode('Online')}
            className={`py-3 px-4 border rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
              paymentMode === 'Online'
                ? 'bg-primary text-bg border-primary'
                : 'bg-bg-card border-line text-ink hover:bg-bg-alt'
            }`}
          >
            <CreditCard className="w-4.5 h-4.5" />
            <span>Online</span>
          </button>

          <button
            onClick={() => setPaymentMode('Cash')}
            className={`py-3 px-4 border rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
              paymentMode === 'Cash'
                ? 'bg-primary text-bg border-primary'
                : 'bg-bg-card border-line text-ink hover:bg-bg-alt'
            }`}
          >
            <DollarSign className="w-4.5 h-4.5" />
            <span>Cash</span>
          </button>
        </div>

        {/* Screenshot capture for Online payment */}
        {paymentMode === 'Online' && (
          <div className="space-y-3 pt-2">
            <span className="text-xs font-semibold text-ink-soft block">Capture Payment Proof</span>
            {slipPhotoUrl ? (
              <div className="border border-success/30 bg-success-bg p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between text-success">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    <span className="text-xs font-bold">Payment Slip Verified &amp; Attached</span>
                  </div>
                  <button
                    onClick={() => setSlipPhotoUrl(null)}
                    className="text-[10px] text-danger hover:underline font-bold cursor-pointer"
                  >
                    Retake
                  </button>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slipPhotoUrl}
                  alt="Captured Payment Receipt"
                  className="max-h-36 mx-auto rounded-lg border border-line object-contain"
                />
              </div>
            ) : (
              <label className="border-1.5 border-dashed border-line rounded-lg p-6 text-center cursor-pointer hover:bg-bg-alt/25 transition-all space-y-2 block relative">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={isUploadingSlip}
                  onChange={handleSlipUpload}
                  className="hidden"
                />
                <Camera className="w-6 h-6 text-ink-soft mx-auto" />
                <div>
                  <span className="text-xs font-bold text-ink block">
                    {isUploadingSlip ? 'Uploading Proof...' : 'Capture / Upload Payment Success Screen'}
                  </span>
                  <span className="text-[10px] text-ink-soft block mt-0.5">Tap to open camera or upload UPI/Card success screenshot</span>
                </div>
              </label>
            )}
          </div>
        )}
      </Card>

      {/* Settle button */}
      <div className="pt-2">
        <Button
          variant="primary"
          fullWidth
          className="py-3 font-serif font-bold tracking-wide text-base flex justify-center items-center gap-2"
          onClick={handleSettle}
          disabled={isSettling}
        >
          <span>Complete Settlement</span>
        </Button>
      </div>
    </div>
  );
};
