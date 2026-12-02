'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useApp } from '@/lib/AppContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { Table } from '@/lib/types';
import { ChevronRight, Grid, BellRing, Check, Clock, Sparkles } from 'lucide-react';
import Link from 'next/link';

interface TableCallItem {
  id: string;
  tableNumber: number;
  reason: string;
  customNote?: string;
  status: 'new' | 'on_my_way' | 'done';
  calledAt: string;
}

export const CaptainTablesView: React.FC = () => {
  const { user } = useAuth();
  const { tables, counters } = useApp();
  const { toast } = useToast();
  const [calls, setCalls] = useState<TableCallItem[]>([]);
  const [activeTab, setActiveTab] = useState<'tables' | 'calls'>('tables');

  const counter = counters.find(c => c.id === user?.counterId) || counters[0];
  const tenantTables = tables.filter(t => t.restaurantId === user?.restaurantId);
  const assignedTables = user?.counterId
    ? tables.filter(t => t.counterId === counter?.id)
    : (tenantTables.length > 0 ? tenantTables : tables);

  const fetchCalls = async () => {
    try {
      const res = await fetch('/api/tables/calls?status=active');
      if (res.ok) {
        const data = await res.json();
        setCalls(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/tables/calls?status=active');
        if (res.ok && active) {
          const data = await res.json();
          setCalls(data);
        }
      } catch {
        // ignore
      }
    };
    load();
    const interval = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleUpdateCall = async (callId: string, status: 'on_my_way' | 'done') => {
    try {
      const res = await fetch(`/api/tables/calls/${callId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await fetchCalls();
      }
    } catch {
      // ignore
    }
  };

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
    if (table.hasBillBadge || table.status === 'billing') return 'border-l-rose-500 ring-2 ring-rose-500/20';
    if (table.status === 'occupied') return 'border-l-rose-500';
    if (table.status === 'booked_soon') return 'border-l-amber-500 bg-amber-50/30 dark:bg-amber-950/10';
    if (table.status === 'booked_later') return 'border-l-neutral-400 opacity-90';
    return 'border-l-emerald-500';
  };

  const pendingCallsCount = calls.filter(c => c.status === 'new').length;

  return (
    <div className="max-w-xl mx-auto px-4 py-6 pb-20 space-y-6">
      {/* Captain Profile Banner */}
      <div className="bg-bg-card border border-line rounded-2xl p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-secondary-soft text-secondary font-bold text-sm flex items-center justify-center border border-secondary/15">
            {user?.avatar}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink leading-tight">{user?.name}</h3>
            <p className="text-[10px] text-ink-soft mt-0.5 font-medium">
              Counter: {counter?.name || 'Counter 1'} ({counter?.tableRange || 'Tables 1-8'})
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              try {
                const res = await fetch('/api/notifications/broadcast', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    restaurantId: user?.restaurantId || 'r1',
                    title: 'SOS / Manager Alert',
                    message: `Captain ${user?.name} requested urgent manager assistance at ${counter?.name || 'Counter 1'}!`
                  })
                });
                if (res.ok) {
                  toast({
                    type: 'warning',
                    title: 'SOS Manager Dispatched',
                    description: 'Reception & floor managers have been alerted.'
                  });
                } else {
                  toast({ type: 'error', title: 'Alert Failed', description: 'Could not notify managers.' });
                }
              } catch {
                toast({ type: 'error', title: 'Network Error', description: 'Unable to send SOS alert.' });
              }
            }}
            className="px-3 py-1.5 text-xs font-bold bg-danger text-white rounded-lg hover:bg-danger/90 cursor-pointer animate-pulse"
          >
            SOS Manager
          </button>
          <Badge variant="success">Active Shift</Badge>
        </div>
      </div>

      {/* Tabs: Grid vs Calls */}
      <div className="flex items-center gap-2 border-b border-line pb-2">
        <button
          onClick={() => setActiveTab('tables')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${activeTab === 'tables'
              ? 'bg-primary text-white shadow-sm'
              : 'text-ink-soft hover:text-ink'
            }`}
        >
          <Grid className="w-4 h-4" />
          <span>Assigned Tables ({assignedTables.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('calls')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition relative ${activeTab === 'calls'
              ? 'bg-primary text-white shadow-sm'
              : 'text-ink-soft hover:text-ink'
            }`}
        >
          <BellRing className="w-4 h-4" />
          <span>Table Requests</span>
          {pendingCallsCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center animate-bounce">
              {pendingCallsCount}
            </span>
          )}
        </button>
      </div>

      {/* VIEW 1: TABLE GRID */}
      {activeTab === 'tables' && (
        <div className="space-y-4">
          {/* Quick Notice if active calls */}
          {calls.length > 0 && (
            <div
              onClick={() => setActiveTab('calls')}
              className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between cursor-pointer hover:bg-amber-500/15 transition"
            >
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-amber-500 animate-pulse" />
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                  {calls.length} Guest request{calls.length > 1 ? 's' : ''} waiting (Table {calls.map(c => c.tableNumber).join(', ')})
                </span>
              </div>
              <span className="text-[11px] font-bold text-amber-600 underline">View Calls →</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3.5">
            {assignedTables.map(table => (
              <Link key={table.id} href={`/captain/order/${table.id}`}>
                <Card hoverEffect className={`!p-4 flex flex-col justify-between h-36 border-l-4 rounded-2xl ${getTableBorderColor(table)}`}>
                  <div className="flex justify-between items-start gap-1">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-lg font-serif font-black text-ink">T{table.number}</h4>
                        {table.section && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-bg-soft text-ink-soft border border-line">
                            {table.section}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-ink-soft mt-0.5">Cap: {table.capacity} guests</p>
                    </div>
                    {getStatusBadge(table)}
                  </div>

                  {/* Table Details / Upcoming / Active */}
                  {table.activeSession ? (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[11px] text-ink-soft">
                        <span className="truncate max-w-[90px] font-medium">{table.activeSession.customerName}</span>
                        <span className="font-bold text-primary">₹{table.activeSession.total}</span>
                      </div>
                      <div className="text-[9px] text-ink-soft flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{table.activeSession.items.length} items ordered</span>
                      </div>
                    </div>
                  ) : table.upcomingBooking ? (
                    <div className="text-[10px] bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20">
                      <div className="font-bold text-amber-800 dark:text-amber-300 truncate">
                        {table.upcomingBooking.customerName}
                      </div>
                      <div className="text-[9px] text-ink-soft">
                        Starts in {table.upcomingBooking.startsInMinutes}m {table.upcomingBooking.hasPreOrder ? '• Has Pre-order' : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center text-[10px] text-ink-soft italic">
                      <span>Ready for guests</span>
                      <ChevronRight className="w-3.5 h-3.5 text-line" />
                    </div>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: TABLE CALLS */}
      {activeTab === 'calls' && (
        <div className="space-y-3">
          {calls.length === 0 ? (
            <div className="text-center py-12 bg-bg-card border border-line rounded-2xl p-6">
              <Check className="w-12 h-12 text-emerald-500/40 mx-auto mb-2" />
              <h4 className="font-bold text-ink">No active table calls</h4>
              <p className="text-xs text-ink-soft mt-1">When guests tap &apos;Call Captain&apos; at their table, requests will appear here instantly.</p>
            </div>
          ) : (
            calls.map((call) => (
              <div
                key={call.id}
                className={`p-4 rounded-2xl border flex flex-col gap-3 transition shadow-sm ${call.status === 'new'
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-bg-card border-line'
                  }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-ink">Table {call.tableNumber}</span>
                      <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-secondary-soft text-secondary">
                        {call.reason.replace('_', ' ')}
                      </span>
                    </div>
                    {call.customNote && (
                      <p className="text-xs text-ink-soft mt-1 italic">&ldquo;{call.customNote}&rdquo;</p>
                    )}
                  </div>
                  <span className="text-[10px] text-ink-soft">
                    {new Date(call.calledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-line/60">
                  {call.status === 'new' && (
                    <button
                      onClick={() => handleUpdateCall(call.id, 'on_my_way')}
                      className="flex-1 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>On My Way</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleUpdateCall(call.id, 'done')}
                    className="flex-1 py-2 rounded-xl bg-success text-white text-xs font-bold hover:bg-success/90 transition flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Done</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
