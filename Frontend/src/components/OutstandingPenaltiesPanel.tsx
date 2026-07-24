/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ShieldAlert, Search, CheckCircle2 } from 'lucide-react';
import { Penalty } from '../types';
import { settlePenaltyInFull } from '../utils/paymentLogic';

interface OutstandingPenaltiesPanelProps {
  penalties: Penalty[];
  onUpdatePenalties: (updater: (prev: Penalty[]) => Penalty[]) => void;
  onAddSystemLog?: (log: string) => void;
  showToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

/**
 * Library Manager desk settlement. Full payment only — the Manager
 * ticks the book off and records how the member paid. Partial payment
 * is a member-side action only (see PenaltiesView).
 */
export default function OutstandingPenaltiesPanel({
  penalties,
  onUpdatePenalties,
  onAddSystemLog,
  showToast,
}: OutstandingPenaltiesPanelProps) {
  const [search, setSearch] = useState('');
  // Payment method chosen per penalty row before ticking it off
  const [methods, setMethods] = useState<Record<string, 'Cash' | 'M-Pesa'>>({});

  const unpaid = useMemo(() => {
    const list = penalties.filter((p) => p.status === 'Unpaid' && p.amount > 0);
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (p) =>
        p.bookTitle.toLowerCase().includes(q) ||
        (p.memberName || '').toLowerCase().includes(q) ||
        (p.memberId || '').toLowerCase().includes(q)
    );
  }, [penalties, search]);

  const totalOutstanding = unpaid.reduce((sum, p) => sum + p.amount, 0);

  const handleSettle = (penalty: Penalty) => {
    const method = methods[penalty.id] || 'M-Pesa';
    onUpdatePenalties((prev) => settlePenaltyInFull(prev, penalty.id, method));
    onAddSystemLog?.(
      `Penalty settled at desk: ${penalty.bookTitle} — KSh ${penalty.amount} via ${method}`
    );
    showToast?.(`Penalty settled — KSh ${penalty.amount} via ${method}`, 'success');
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-700 p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-600" />
          <h3 className="font-serif font-extrabold text-sm text-stone-900 dark:text-stone-100">
            Outstanding Penalties
          </h3>
        </div>
        <div className="text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
          KSh {totalOutstanding.toLocaleString()}
        </div>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Member name, ID, or book title"
          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-100 placeholder:text-stone-400 outline-none focus:border-[#C85A32]"
        />
      </div>

      {unpaid.length === 0 ? (
        <div className="text-center py-8 text-xs text-stone-400 dark:text-stone-500">
          No outstanding penalties.
        </div>
      ) : (
        <div className="space-y-2">
          {unpaid.map((penalty) => (
            <div
              key={penalty.id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/60 dark:bg-stone-800/60 flex-wrap"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                  {penalty.bookTitle}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5">
                  {penalty.memberName || 'Unknown member'}
                  {penalty.memberId ? ` • ${penalty.memberId}` : ''} • {penalty.type} •{' '}
                  {penalty.accruedDays}d accrued
                </div>
              </div>

              <div className="text-xs font-mono font-extrabold text-red-700 dark:text-red-300 shrink-0">
                KSh {penalty.amount.toLocaleString()}
              </div>

              {/* Method must be chosen before settlement is recorded */}
              <select
                value={methods[penalty.id] || 'M-Pesa'}
                onChange={(e) =>
                  setMethods((prev) => ({
                    ...prev,
                    [penalty.id]: e.target.value as 'Cash' | 'M-Pesa',
                  }))
                }
                className="text-[10px] font-bold px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 outline-none cursor-pointer shrink-0"
              >
                <option value="M-Pesa">M-Pesa</option>
                <option value="Cash">Cash</option>
              </select>

              <label className="flex items-center gap-1.5 cursor-pointer shrink-0 select-none">
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => handleSettle(penalty)}
                  className="w-4 h-4 rounded border-stone-300 dark:border-stone-600 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-[10px] font-bold text-stone-600 dark:text-stone-300">
                  Mark as Paid
                </span>
              </label>
            </div>
          ))}
        </div>
      )}

      <p className="text-[10px] text-stone-400 dark:text-stone-500 flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" />
        Desk settlement records the full penalty amount. Members may pay partially in-app.
      </p>
    </div>
  );
}
