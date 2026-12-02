'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, Info, Check, Shield, Users, BellRing, Droplet, Sparkles, Receipt } from 'lucide-react';
import Link from 'next/link';

export const QRMenuView: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const tableId = params?.tableId as string;
  const { tables, menuItems, restaurants, updateTableStatus, addOrder } = useApp();
  const { toast } = useToast();

  const [isAdmin, setIsAdmin] = useState(false);
  const [showJoinRequest, setShowJoinRequest] = useState(false);
  const [incomingJoinRequest, setIncomingJoinRequest] = useState<{ requestId: string; participantName: string } | null>(null);
  const [joinStatus, setJoinStatus] = useState<'idle' | 'pending' | 'accepted' | 'denied'>('idle');
  const [cart, setCart] = useState<{ [itemId: string]: number }>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderSent, setOrderSent] = useState(false);
  const [showCallCaptainModal, setShowCallCaptainModal] = useState(false);
  const [callReason, setCallReason] = useState<'call_captain' | 'water' | 'clean_table' | 'bill' | 'other'>('call_captain');
  const [callCustomNote, setCallCustomNote] = useState('');
  const [isCallingCaptain, setIsCallingCaptain] = useState(false);
  const orderSeqRef = useRef(100);

  const table = tables.find(t => t.id === tableId || t.qrToken === tableId);
  const restaurant = table ? restaurants.find(r => r.id === table.restaurantId) : null;
  const items = restaurant ? menuItems.filter(m => m.restaurantId === restaurant.id) : [];

  useEffect(() => {
    if (!table) return;
    let active = true;

    const initSession = async () => {
      if (!active) return;
      if (!table.activeSession) {
        setIsAdmin(true);
        setJoinStatus('accepted');
        await fetch(`/api/tables/${table.id}/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create_session', participantName: 'Table Host' })
        }).catch(console.error);

        toast({
          type: 'info',
          title: 'Table Session Initialized',
          description: `You are now the Session Admin for Table ${table.number}.`
        });
      } else {
        setIsAdmin(false);
        setShowJoinRequest(true);
        setJoinStatus('pending');
      }
    };
    initSession();
    return () => { active = false; };
  }, [table, toast]);

  // Connect to SSE stream for real-time join events
  useEffect(() => {
    if (!restaurant?.id) return;
    const eventSource = new EventSource(`/api/realtime/stream?restaurantId=${restaurant.id}`);

    eventSource.addEventListener('table:join_request', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.tableId === table?.id && isAdmin) {
          setIncomingJoinRequest({
            requestId: data.requestId,
            participantName: data.participantName
          });
        }
      } catch (err) {
        console.error('Failed to parse join_request event:', err);
      }
    });

    eventSource.addEventListener('table:join_response', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.tableId === table?.id && !isAdmin) {
          if (data.accepted) {
            setJoinStatus('accepted');
            setShowJoinRequest(false);
            toast({
              type: 'success',
              title: 'Join Request Approved!',
              description: `You can now add items to Table ${table?.number || ''}'s order.`
            });
          } else {
            setJoinStatus('denied');
            setShowJoinRequest(false);
            toast({
              type: 'error',
              title: 'Join Request Denied',
              description: 'The session admin has denied your join request.'
            });
          }
        }
      } catch (err) {
        console.error('Failed to parse join_response event:', err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [restaurant?.id, table?.id, isAdmin, toast]);

  const handleRequestJoin = async () => {
    if (!table) return;
    try {
      const name = customerName.trim() || 'Guest Diner';
      await fetch(`/api/tables/${table.id}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_join',
          participantName: name,
          participantPhone: customerPhone
        })
      });
      toast({
        type: 'info',
        title: 'Request Sent',
        description: 'Waiting for the session admin to accept your request...'
      });
    } catch (err) {
      console.error('Error sending join request:', err);
    }
  };

  const handleAdminRespondJoin = async (accepted: boolean) => {
    if (!table || !incomingJoinRequest) return;
    try {
      await fetch(`/api/tables/${table.id}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'respond_join',
          requestId: incomingJoinRequest.requestId,
          accepted
        })
      });
      setIncomingJoinRequest(null);
      toast({
        type: accepted ? 'success' : 'warning',
        title: accepted ? 'User Accepted' : 'User Denied',
        description: accepted ? 'Participant can now contribute to this order.' : 'Join request was denied.'
      });
    } catch (err) {
      console.error('Error responding to join:', err);
    }
  };

  const handleJoinAccept = () => {
    handleRequestJoin();
  };

  const handleJoinDeny = () => {
    setShowJoinRequest(false);
    toast({
      type: 'warning',
      title: 'Join Request Cancelled',
      description: 'You are browsing in view-only mode.'
    });
    router.push('/explore');
  };

  const addToCart = (itemId: string) => {
    setCart(prev => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const updated = { ...prev };
      if (updated[itemId] > 1) {
        updated[itemId] -= 1;
      } else {
        delete updated[itemId];
      }
      return updated;
    });
  };

  const handlePlaceOrder = () => {
    if (!table || !restaurant) return;
    if (!customerPhone.trim()) {
      toast({
        type: 'error',
        title: 'Phone Number Required',
        description: 'Customer phone number is required for self-placed orders.'
      });
      return;
    }

    const orderItems = Object.keys(cart).map(id => {
      const item = items.find(m => m.id === id);
      return {
        menuItemId: id,
        quantity: cart[id],
        name: item?.name || '',
        price: item?.price || 0
      };
    });

    const total = orderItems.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);

    orderSeqRef.current += 1;
    const newOrder = {
      id: `o_${orderSeqRef.current}`,
      restaurantId: restaurant?.id || '',
      type: 'dine-in' as const,
      items: orderItems,
      total: total,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
      customerName: customerName || 'Self Order Guest',
      customerPhone: customerPhone,
      tableNumber: table?.number || 1
    };

    const activeSession = {
      customerName: customerName || 'Self Order Guest',
      customerPhone: customerPhone,
      startedBy: 'customer',
      startedAt: new Date().toISOString(),
      items: orderItems,
      total: total,
      preparationNote: 'Self-placed order'
    };

    addOrder(newOrder);
    updateTableStatus(table.id, 'occupied', activeSession);
    setOrderSent(true);
    setCart({});

    toast({
      type: 'success',
      title: 'Order Sent to Kitchen',
      description: 'Your order has been queued. Plating will begin shortly.'
    });
  };

  const handleCallCaptainSubmit = async () => {
    if (!table) return;
    setIsCallingCaptain(true);
    try {
      const res = await fetch('/api/tables/calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: restaurant?.id || 'r1',
          tableId: table.id,
          tableNumber: table.number,
          reason: callReason,
          customNote: callCustomNote.trim(),
        }),
      });

      if (res.ok) {
        toast({
          type: 'success',
          title: 'Captain Notified!',
          description: `Floor staff alerted for Table ${table.number} (${callReason.replace('_', ' ')}).`
        });
        setShowCallCaptainModal(false);
        setCallCustomNote('');
      } else {
        toast({ type: 'error', title: 'Error', description: 'Failed to notify captain. Please wave to staff.' });
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Network error calling captain.' });
    } finally {
      setIsCallingCaptain(false);
    }
  };

  const cartTotal = Object.keys(cart).reduce((acc, id) => {
    const item = items.find(m => m.id === id);
    return acc + ((item?.price || 0) * cart[id]);
  }, 0);

  return (
    <div className="max-w-xl mx-auto px-4 py-6 pb-24 space-y-6 min-h-screen relative">
      {/* Real-time Join Request Modal for Admin */}
      {isAdmin && incomingJoinRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-bg-card border border-line rounded-lg p-6 shadow-2xl text-center space-y-4"
          >
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <Users className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-ink">
                {incomingJoinRequest.participantName} wants to join Table {table?.number || ''}
              </h3>
              <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                Another guest scanned Table {table?.number || ''}&apos;s QR code and requested permission to contribute to this order.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => handleAdminRespondJoin(false)}
                className="flex-1 py-2 text-xs font-semibold text-ink-soft border border-line rounded-md hover:bg-bg-alt cursor-pointer"
              >
                Deny
              </button>
              <button
                onClick={() => handleAdminRespondJoin(true)}
                className="flex-1 py-2 text-xs font-semibold bg-primary text-bg rounded-md hover:bg-primary-hover cursor-pointer"
              >
                Accept Join
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Shared Order Join Prompt Overlay for non-admin scanners */}
      {!isAdmin && showJoinRequest && joinStatus !== 'accepted' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-bg-card border border-line rounded-lg p-6 shadow-2xl text-center space-y-4"
          >
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <Users className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-ink">Join Table {table?.number || ''} Order?</h3>
              <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                An active ordering session exists for this table. Request permission from the host to add items.
              </p>
            </div>
            <div className="space-y-2 text-left">
              <input
                type="text"
                placeholder="Your Name"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full text-xs p-2 border border-line rounded"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleJoinDeny}
                className="flex-1 py-2 text-xs font-semibold text-ink-soft border border-line rounded-md hover:bg-bg-alt cursor-pointer"
              >
                Browse Only
              </button>
              <button
                onClick={handleJoinAccept}
                disabled={joinStatus === 'pending' && Boolean(customerName)}
                className="flex-1 py-2 text-xs font-semibold bg-primary text-bg rounded-md hover:bg-primary-hover cursor-pointer"
              >
                Request Join
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-line">
        <div className="flex items-center gap-3">
          <Link href="/explore">
            <Button variant="ghost" size="sm" className="!p-1.5 rounded-full border border-line bg-bg">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-base font-serif font-bold text-ink leading-tight">
              {restaurant?.name || 'Restaurant'}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-ink-soft mt-1 font-medium">
              <Shield className="w-3.5 h-3.5 text-primary" />
              <span>Table {table?.number || ''} · {isAdmin ? 'You are Admin' : 'Shared Session'}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowCallCaptainModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition active:scale-95 shadow-xs"
        >
          <BellRing className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          <span>Call Captain</span>
        </button>
      </div>

      {/* Plating visual items */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
          Visual Menu
        </h3>

        {items.map(item => (
          <Card key={item.id} className="overflow-hidden !p-0">
            <div className="p-4 flex justify-between items-start gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">{item.name}</span>
                  <Badge variant={item.isVeg ? 'success' : 'danger'}>
                    {item.isVeg ? 'Veg' : 'Non-Veg'}
                  </Badge>
                </div>
                <p className="text-xs text-ink-soft leading-normal">{item.description}</p>
                <div className="flex items-center gap-1.5 text-[10px] text-primary font-medium bg-primary-soft/30 px-2 py-0.5 rounded w-fit mt-1">
                  <Info className="w-3 h-3" />
                  <span>Plating: {item.presentationNote}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className="text-sm font-bold text-ink">₹{item.price}</span>
                {item.isAvailable ? (
                  <div className="mt-3">
                    {cart[item.id] ? (
                      <div className="flex items-center gap-2 border border-line rounded p-1 bg-bg text-xs">
                        <button onClick={() => removeFromCart(item.id)} className="w-5 h-5 font-bold cursor-pointer">-</button>
                        <span className="font-semibold">{cart[item.id]}</span>
                        <button onClick={() => addToCart(item.id)} className="w-5 h-5 font-bold cursor-pointer">+</button>
                      </div>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => addToCart(item.id)}>
                        Add
                      </Button>
                    )}
                  </div>
                ) : (
                  <Badge variant="neutral" className="mt-3">Sold Out</Badge>
                )}
              </div>
            </div>

            <div className="bg-bg-alt/25 aspect-video w-full border-t border-line flex flex-col justify-center items-center text-center p-8">
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-2">
                <UtensilsIcon className="w-6 h-6" />
              </div>
              <span className="text-xs font-medium text-ink-soft max-w-[280px]">
                Plating reference: Served with cutlery and house dressings as shown in the plating guidelines.
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* Cart Drawer Panel */}
      {Object.keys(cart).length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-bg-card border-t border-line shadow-2xl p-4 space-y-4 max-w-xl mx-auto rounded-t-xl">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-ink-soft uppercase tracking-wider">
              Shared Order Build ({Object.keys(cart).reduce((a, b) => a + cart[b], 0)} items)
            </span>
            <span className="text-base font-bold text-primary">₹{cartTotal}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Your Name"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              className="text-xs"
            />
            <input
              type="text"
              placeholder="Your Phone (Required)"
              value={customerPhone}
              onChange={e => setCustomerPhone(e.target.value)}
              className="text-xs"
              required
            />
          </div>

          <Button variant="primary" fullWidth className="py-3" onClick={handlePlaceOrder}>
            Send Order to Kitchen
          </Button>
        </div>
      )}

      {/* Order Sent confirmation state */}
      {orderSent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-ink/40 backdrop-blur-sm">
          <Card className="text-center max-w-sm space-y-4">
            <div className="w-12 h-12 bg-success-bg text-success rounded-full flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-ink">Order In Preparation</h3>
              <p className="text-xs text-ink-soft mt-1 leading-relaxed">
                Table {table?.number || ''}&apos;s order has been synced. The kitchen is preparing your dishes. Enjoy your dining experience!
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <Button variant="outline" size="sm" onClick={() => setOrderSent(false)}>
                Order More
              </Button>
              <Link href="/explore">
                <Button variant="primary" size="sm">
                  Back to Discovery
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {/* Call Captain Assistance Modal */}
      {showCallCaptainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-bg-card border border-line rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-serif font-bold text-ink">Call Table Captain</h3>
              </div>
              <button
                onClick={() => setShowCallCaptainModal(false)}
                className="text-ink-soft hover:text-ink text-sm p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-ink-soft">
              Select your request for Table {table?.number || ''}. Your assigned captain will be alerted immediately.
            </p>

            {/* Quick Reason Badges */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'water' as const, label: 'Drinking Water', icon: Droplet },
                { key: 'clean_table' as const, label: 'Clean Table', icon: Sparkles },
                { key: 'bill' as const, label: 'Bring the Bill', icon: Receipt },
                { key: 'call_captain' as const, label: 'General Help', icon: BellRing }
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCallReason(key)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${callReason === key
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-bg text-ink-soft border-line hover:text-ink'
                    }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div>
              <label className="text-[11px] font-bold text-ink-soft block mb-1">
                Optional note for captain
              </label>
              <input
                type="text"
                placeholder="e.g. Extra napkins, warm water, UPI QR bill..."
                value={callCustomNote}
                onChange={(e) => setCallCustomNote(e.target.value)}
                className="w-full text-xs p-2.5 border border-line rounded-xl bg-bg text-ink"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1 text-xs"
                onClick={() => setShowCallCaptainModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1 text-xs"
                onClick={handleCallCaptainSubmit}
                disabled={isCallingCaptain}
              >
                {isCallingCaptain ? 'Dispatching...' : 'Dispatch Request'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const UtensilsIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
    <path d="M7 2v20" />
    <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Z" />
    <path d="M19 15v7" />
  </svg>
);
