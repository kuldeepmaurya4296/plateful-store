'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { 
  Boxes, 
  Wallet, 
  Plus, 
  AlertTriangle, 
  Calendar, 
  Phone, 
  MessageCircle, 
  Building2
} from 'lucide-react';

interface InventoryItemState {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  minThreshold: number;
  orderUpToLevel: number;
  isWarning: boolean;
  isCritical: boolean;
  recommendedOrder: number;
  partnerName?: string;
  costPerUnit?: number;
}

interface PartnerState {
  id: string;
  name: string;
  category: string;
  mobile: string;
  email?: string;
  shopAddress?: string;
  notes?: string;
}

export const ExpenseTrackerView: React.FC = () => {
  const { user } = useAuth();
  const { expenses, addExpense } = useApp();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'inventory' | 'partners' | 'expenses'>('inventory');
  const [inventoryItems, setInventoryItems] = useState<InventoryItemState[]>([]);
  const [partners, setPartners] = useState<PartnerState[]>([]);

  // Expense modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [expenseItem, setExpenseItem] = useState('');
  const [expenseQuantity, setExpenseQuantity] = useState('');
  const [expenseCost, setExpenseCost] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Raw Material');

  // Stock edit state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingStockVal, setEditingStockVal] = useState<number>(0);
  const [showLowStockPopup, setShowLowStockPopup] = useState(false);

  const fetchInventory = async () => {
    try {
      const res = await fetch('/api/inventory');
      if (res.ok) {
        const data = await res.json();
        setInventoryItems(data);
        if (data.some((i: InventoryItemState) => i.isWarning)) {
          setShowLowStockPopup(true);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!showLowStockPopup) return;
    const timer = setTimeout(() => {
      setShowLowStockPopup(false);
    }, 15000);
    return () => clearTimeout(timer);
  }, [showLowStockPopup]);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      try {
        const [invRes, partRes] = await Promise.all([
          fetch('/api/inventory'),
          fetch('/api/inventory/partners')
        ]);
        if (!active) return;
        if (invRes.ok) {
          const data = await invRes.json();
          setInventoryItems(data);
          if (data.some((i: InventoryItemState) => i.isWarning)) {
            setShowLowStockPopup(true);
          }
        }
        if (partRes.ok) {
          const pData = await partRes.json();
          setPartners(pData);
        }
      } catch {
        // ignore
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateStock = async (id: string, newStock: number) => {
    try {
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, currentStock: newStock, closingStock: newStock }),
      });
      if (res.ok) {
        toast({
          type: 'success',
          title: 'Stock Updated',
          description: 'Closing stock level recorded.'
        });
        setEditingItemId(null);
        await fetchInventory();
      }
    } catch {
      toast({ type: 'error', title: 'Error', description: 'Failed to update stock' });
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseItem || !expenseCost) {
      toast({
        type: 'error',
        title: 'Fields Required',
        description: 'Please enter item name and cost.'
      });
      return;
    }

    const newExpense = {
      id: `e_dyn_${Date.now()}`,
      restaurantId: user?.restaurantId || 'r1',
      itemName: expenseItem,
      quantity: expenseQuantity || '1 unit',
      cost: parseFloat(expenseCost),
      category: expenseCategory,
      date: new Date().toISOString().split('T')[0],
      notes: 'Manually logged expense'
    };

    addExpense(newExpense);
    setShowAddModal(false);

    setExpenseItem('');
    setExpenseQuantity('');
    setExpenseCost('');

    toast({
      type: 'success',
      title: 'Expense Logged',
      description: `Logged ₹${newExpense.cost} for ${newExpense.itemName}.`
    });
  };

  const tenantExpenses = expenses.filter(e => e.restaurantId === (user?.restaurantId || 'r1'));
  const totalLoggedCost = tenantExpenses.reduce((acc, curr) => acc + curr.cost, 0);
  const lowStockCount = inventoryItems.filter(i => i.isWarning).length;

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-xl font-serif font-bold text-ink flex items-center gap-2">
            <Boxes className="w-5 h-5 text-primary" />
            <span>Inventory, Suppliers & Expenses</span>
          </h1>
          <p className="text-xs text-ink-soft">
            3-view system: Daily closing stock alerts, verified vendor directory, and cost tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'expenses' && (
            <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)} className="flex gap-1.5 items-center">
              <Plus className="w-4 h-4" />
              <span>Log Expense</span>
            </Button>
          )}
        </div>
      </div>

      {/* 3-View Tabs */}
      <div className="flex items-center gap-2 border-b border-line pb-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'inventory'
              ? 'bg-primary text-white shadow-xs'
              : 'text-ink-soft hover:text-ink'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Stock & Low-Stock Alerts</span>
          {lowStockCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-amber-500 text-black text-[10px] font-black flex items-center justify-center">
              {lowStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('partners')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'partners'
              ? 'bg-primary text-white shadow-xs'
              : 'text-ink-soft hover:text-ink'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Supplier Partners ({partners.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'expenses'
              ? 'bg-primary text-white shadow-xs'
              : 'text-ink-soft hover:text-ink'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Purchase / Expense Log</span>
        </button>
      </div>

      {/* VIEW 1: INVENTORY & STOCK ALERTS */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Low Stock Warning Banner */}
          {lowStockCount > 0 && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 animate-bounce" />
                <div>
                  <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    {lowStockCount} Raw Material items below 1.5x warning threshold!
                  </h4>
                  <p className="text-[11px] text-ink-soft">
                    Automated purchase orders recommended below to maintain smooth kitchen service.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('partners')}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-xl transition shadow-xs"
              >
                Send Vendor WhatsApp POs →
              </button>
            </div>
          )}

          {/* Stock Table */}
          <Card className="overflow-x-auto p-0 border rounded-2xl shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-bg-soft text-ink-soft font-bold uppercase text-[10px]">
                  <th className="p-3.5">Raw Material</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Current Stock</th>
                  <th className="p-3.5">Min Safe Level</th>
                  <th className="p-3.5">Order-Up-To Level</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Supplier Partner</th>
                  <th className="p-3.5 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {inventoryItems.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-alt/30 transition">
                    <td className="p-3.5 font-bold text-ink">{item.name}</td>
                    <td className="p-3.5 text-ink-soft">{item.category}</td>
                    <td className="p-3.5 font-mono font-bold text-ink">
                      {editingItemId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={editingStockVal}
                            onChange={(e) => setEditingStockVal(Number(e.target.value))}
                            className="w-16 p-1 border border-line rounded text-xs bg-bg"
                          />
                          <button
                            onClick={() => handleUpdateStock(item.id, editingStockVal)}
                            className="p-1 bg-emerald-600 text-white rounded text-xs font-bold"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <span>{item.currentStock} {item.unit}</span>
                      )}
                    </td>
                    <td className="p-3.5 text-ink-soft font-mono">{item.minThreshold} {item.unit}</td>
                    <td className="p-3.5 text-ink-soft font-mono">{item.orderUpToLevel} {item.unit}</td>
                    <td className="p-3.5">
                      {item.isCritical ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-600 text-white">
                          CRITICAL LOW
                        </span>
                      ) : item.isWarning ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-500 text-black">
                          WARNING LOW
                        </span>
                      ) : (
                        <Badge variant="success">Normal</Badge>
                      )}
                    </td>
                    <td className="p-3.5 text-ink-soft">{item.partnerName || '—'}</td>
                    <td className="p-3.5 text-right">
                      {editingItemId !== item.id && (
                        <button
                          onClick={() => {
                            setEditingItemId(item.id);
                            setEditingStockVal(item.currentStock);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold border border-line rounded-lg hover:bg-bg-alt text-ink"
                        >
                          Update Stock
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* VIEW 2: SUPPLIER PARTNERS & WHATSAPP ORDERS */}
      {activeTab === 'partners' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {partners.map((partner) => {
              // Items supplied by this partner that are low on stock
              const partnerLowItems = inventoryItems.filter(
                (i) => i.partnerName === partner.name && i.isWarning
              );

              // Pre-fill WhatsApp PO message
              const orderTextList = partnerLowItems.length > 0
                ? partnerLowItems.map(i => `${i.recommendedOrder} ${i.unit} ${i.name}`).join(', ')
                : 'regular daily supplies';
              const message = encodeURIComponent(
                `Hello ${partner.name}, this is Spice Route Restaurant.\nWe would like to place an order for tomorrow morning:\n• ${orderTextList}\nPlease confirm receipt and delivery time.`
              );
              const waUrl = `https://wa.me/${partner.mobile.replace(/[^0-9]/g, '')}?text=${message}`;

              return (
                <Card key={partner.id} className="p-5 flex flex-col justify-between rounded-2xl border shadow-sm">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-serif font-black text-base text-ink">{partner.name}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary">
                          {partner.category}
                        </span>
                      </div>
                      <Building2 className="w-5 h-5 text-ink-soft" />
                    </div>

                    <div className="space-y-1 text-xs text-ink-soft">
                      <p className="flex items-center gap-1.5 font-mono text-ink">
                        <Phone className="w-3.5 h-3.5 text-primary" />
                        <span>{partner.mobile}</span>
                      </p>
                      {partner.shopAddress && (
                        <p className="text-[11px] text-ink-soft line-clamp-2">📍 {partner.shopAddress}</p>
                      )}
                      {partner.notes && (
                        <p className="text-[10px] italic text-ink-soft pt-1 border-t border-line/60">
                          Note: {partner.notes}
                        </p>
                      )}
                    </div>

                    {/* Low stock alerts for this partner */}
                    {partnerLowItems.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
                        <span className="font-bold block text-[11px]">Recommended Re-order:</span>
                        <span className="text-[10px] block mt-0.5">
                          {partnerLowItems.map(i => `${i.recommendedOrder} ${i.unit} ${i.name}`).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 1-Click WhatsApp Purchase Order Button */}
                  <div className="pt-4 border-t border-line mt-4">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send 1-Click WhatsApp PO</span>
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: LOGGED EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">
              Historical Recorded Expenses
            </span>
            <span className="text-sm font-bold text-primary font-mono">
              Total Logged: ₹{totalLoggedCost.toLocaleString()}
            </span>
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {tenantExpenses.map((e) => (
              <Card key={e.id} className="!p-3.5 flex justify-between items-center rounded-xl">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-ink">{e.itemName} · {e.quantity}</span>
                  <div className="flex items-center gap-1.5 text-[10px] text-ink-soft">
                    <Calendar className="w-3 h-3" />
                    <span>{e.date}</span>
                    <span>·</span>
                    <span className="font-semibold text-primary">{e.category}</span>
                    {e.notes && <span>· &ldquo;{e.notes}&rdquo;</span>}
                  </div>
                </div>
                <span className="text-sm font-bold text-ink font-mono">₹{e.cost.toLocaleString()}</span>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Add Custom Expense Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Expense Record"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <Input
            label="Item name"
            type="text"
            value={expenseItem}
            onChange={e => setExpenseItem(e.target.value)}
            required
            placeholder="e.g. Mutton, LPG refill..."
          />

          <Input
            label="Quantity / details"
            type="text"
            value={expenseQuantity}
            onChange={e => setExpenseQuantity(e.target.value)}
            placeholder="e.g. 12 kg, 1 cylinder"
          />

          <Input
            label="Cost (₹)"
            type="number"
            value={expenseCost}
            onChange={e => setExpenseCost(e.target.value)}
            required
            placeholder="e.g. 4500"
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-ink-soft uppercase tracking-wider">
              Category
            </label>
            <select
              value={expenseCategory}
              onChange={e => setExpenseCategory(e.target.value)}
              className="text-xs p-2 border border-line rounded-lg bg-bg text-ink"
            >
              <option value="Raw Material">Raw Kitchen Material</option>
              <option value="Dairy">Dairy & Milk Products</option>
              <option value="Utilities">Kitchen Utilities (Gas, Water)</option>
              <option value="Salaries">Staff Salaries</option>
              <option value="Miscellaneous">Other expenses</option>
            </select>
          </div>

          <Button type="submit" variant="primary" fullWidth className="py-2.5 flex justify-center items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Log Expense Record</span>
          </Button>
        </form>
      </Modal>

      {/* 15-Second Auto-Dismissing Low Stock Popup Alert */}
      {showLowStockPopup && lowStockCount > 0 && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-neutral-900 text-white border-2 border-amber-500 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 animate-pulse mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">
                  Urgent Stock Alert ({lowStockCount} Items)
                </h4>
                <button
                  onClick={() => setShowLowStockPopup(false)}
                  className="text-neutral-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-neutral-300 leading-snug">
                Critical inventory threshold reached for:{' '}
                <span className="font-bold text-white">
                  {inventoryItems.filter(i => i.isWarning).map(i => `${i.name} (${i.currentStock} ${i.unit})`).join(', ')}
                </span>
              </p>
              <div className="pt-1 flex gap-2">
                <button
                  onClick={() => {
                    setActiveTab('partners');
                    setShowLowStockPopup(false);
                  }}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black rounded-lg transition"
                >
                  Send Vendor WhatsApp PO →
                </button>
                <button
                  onClick={() => setShowLowStockPopup(false)}
                  className="px-2 py-1 text-[10px] text-neutral-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
