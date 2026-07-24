/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, ShieldCheck, ShieldAlert } from 'lucide-react';
import { Penalty, Loan } from '../types';

interface PenaltiesViewProps {
  penalties: Penalty[];
  overdueLoans: Loan[];
  onPayPenalty: (penalty: Penalty) => void;
  onPayOverdueLoan: (loanId: string, amount: number) => void;
  onPayAllFines?: () => void;
  onBackToBrowse: () => void;
  onPayPartial?: (amount: number) => void;
  graceDays?: number;
}

export default function PenaltiesView({
  penalties,
  overdueLoans,
  onPayPenalty,
  onPayOverdueLoan,
  onPayAllFines,
  onBackToBrowse,
  onPayPartial,
  graceDays = 14,
}: PenaltiesViewProps) {
  const [partialPaymentInput, setPartialPaymentInput] = React.useState<string>('');

  const unpaidPenalties = penalties.filter((p) => p.status === 'Unpaid');
  const paidPenalties = penalties.filter((p) => p.status === 'Paid');

  // Map overdue loans to simulated outstanding penalties
  const mappedOverduePenalties = overdueLoans.map((l) => {
    const accruedDays = Math.abs(l.daysRemaining);
    const amount = Math.round(l.ratePerDay * accruedDays);
    return {
      id: `overdue-loan-${l.id}`,
      bookTitle: l.bookTitle,
      type: 'Overdue Return',
      amount,
      accruedDays,
      status: 'Unpaid' as const,
      dateAdded: l.dueDate,
      isOverdueLoan: true,
      loanId: l.id,
    };
  });

  const combinedUnpaid = [...unpaidPenalties, ...mappedOverduePenalties];
  const totalUnpaidAmount = combinedUnpaid.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2] overflow-y-auto px-4 pb-6 space-y-5">
      
      {/* Title Header area */}
      <div className="pt-3">
        <h2 className="font-serif font-extrabold text-base text-stone-900 tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-600" />
          Member Penalties Account
        </h2>
        <p className="text-[10px] text-stone-500 mt-0.5">
          Review outstanding liabilities and pay fines to keep your account active.
        </p>
      </div>

      {/* Account Standing Card */}
      <div className={`p-4 rounded-2xl border text-left shadow-sm flex flex-col gap-3.5 transition-all ${
        totalUnpaidAmount > 0
          ? 'bg-red-50/45 border-red-200 text-red-950'
          : 'bg-emerald-50/40 border-emerald-200 text-emerald-950'
      }`}>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Account Standing</span>
            <div className="text-sm font-extrabold font-serif">
              {totalUnpaidAmount > 0 ? 'Suspended borrow rights' : 'Good Standing - Fully Active'}
            </div>
            <p className="text-[10px] text-stone-500 max-w-[210px] leading-tight">
              {totalUnpaidAmount > 0
                ? 'Please settle outstanding fines of KSh ' + totalUnpaidAmount + ' to restore borrow privileges.'
                : 'Keep up the good work! Return books on time to maintain gold membership.'}
            </p>
          </div>
          
          {/* Fine Bubble indicator */}
          <div className="text-right shrink-0">
            <div className={`text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg ${
              totalUnpaidAmount > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
            }`}>
              KSh {totalUnpaidAmount}
            </div>
          </div>
        </div>

        {totalUnpaidAmount > 0 && onPayAllFines && (
          <button
            onClick={onPayAllFines}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all uppercase tracking-wider"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay All Outstanding Fines</span>
          </button>
        )}
      </div>

      {/* Overdue/Suspended Countdown Banner */}
      {totalUnpaidAmount > 0 && (
        <div className="bg-red-500 text-white rounded-2xl p-4 text-left shadow-md flex items-center gap-3.5 animate-pulse">
          <ShieldAlert className="w-6 h-6 text-white shrink-0 animate-bounce" />
          <div className="space-y-0.5">
            <h4 className="text-[10px] font-black uppercase tracking-wider text-red-100">
              Grace Period Countdown
            </h4>
            <div className="text-sm font-black font-serif">
              {graceDays} Days until permanent lock!
            </div>
            <p className="text-[9px] text-red-100 leading-snug">
              Settle any fine amount (including partial payments) to instantly reset this grace countdown back to a full 14 days.
            </p>
          </div>
        </div>
      )}

      {/* Partial Penalty Payment Section */}
      {totalUnpaidAmount > 300 && (
        <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 shadow-sm text-left space-y-3">
          <div className="flex flex-col gap-0.5">
            <h4 className="text-xs font-black text-stone-800 uppercase tracking-wide">
              Flexible Partial Payment
            </h4>
            <p className="text-[10px] text-stone-500 leading-relaxed">
              Fines exceed KSh 300. Settle a smaller custom amount now to instantly restore standing and reset your grace timer.
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 font-mono">
                KSh
              </span>
              <input
                type="text"
                value={partialPaymentInput}
                onChange={(e) => setPartialPaymentInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter amount"
                className="w-full pl-11 pr-3 py-2.5 bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl font-mono text-xs font-bold text-stone-800 focus:outline-none focus:border-[#C85A32]"
              />
            </div>
            <button
              onClick={() => {
                const amt = parseInt(partialPaymentInput, 10);
                if (isNaN(amt) || amt < 10) {
                  alert('Please enter a valid amount (minimum KSh 10).');
                  return;
                }
                if (amt > totalUnpaidAmount) {
                  alert('Partial payment amount cannot exceed the total outstanding amount.');
                  return;
                }
                onPayPartial?.(amt);
                setPartialPaymentInput('');
              }}
              className="bg-[#C85A32] hover:bg-[#B34E29] text-white font-extrabold text-xs px-4 py-2.5 rounded-xl active:scale-95 transition-all flex items-center gap-1 shrink-0 uppercase font-mono tracking-wider cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pay Partial</span>
            </button>
          </div>
        </div>
      )}

      {/* Outstanding list section */}
      <div className="space-y-3">
        <h3 className="font-serif font-bold text-xs text-stone-800 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-[#C85A32]" />
          Outstanding Penalties ({combinedUnpaid.length})
        </h3>

        {combinedUnpaid.length === 0 ? (
          <div className="bg-white border border-[#EAE3D5] rounded-2xl p-6 text-center flex flex-col items-center gap-2 shadow-sm">
            <ShieldCheck className="w-10 h-10 text-emerald-600" />
            <h4 className="text-xs font-bold text-stone-800">No active fines!</h4>
            <p className="text-[10px] text-stone-400 max-w-xs">
              Your account currently has zero unpaid penalties or late returns. Excellent!
            </p>
            <button
              onClick={onBackToBrowse}
              className="mt-2 bg-neutral-800 hover:bg-neutral-900 text-white text-[10px] font-bold px-4 py-1.5 rounded-lg active:scale-95 transition-all"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {combinedUnpaid.map((pen) => (
              <div
                key={pen.id}
                className="bg-white border border-[#EAE3D5] rounded-2xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden"
              >
                {/* Red warning edge decoration */}
                <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-red-600" />

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="bg-red-100 text-red-800 text-[9px] font-black px-1.5 py-0.2 rounded-md uppercase">
                      {pen.type}
                    </span>
                    <h4 className="text-xs font-extrabold text-stone-800 leading-tight">
                      {pen.bookTitle}
                    </h4>
                    <p className="text-[10px] text-stone-400">
                      Reported: {new Date(pen.dateAdded).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                    {pen.accruedDays > 0 && (
                      <p className="text-[9px] text-red-600 font-semibold">
                        Accrued overdue periods: {pen.accruedDays} days
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-red-600 font-mono">
                      KSh {pen.amount}
                    </div>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-stone-100/80 mt-3.5 flex items-center justify-between">
                  <span className="text-[9px] text-stone-400 font-sans uppercase">
                    PAYBILL ID: SUM-PEN-{pen.id.replace('overdue-loan-', '').toUpperCase()}
                  </span>
                  
                  <button
                    onClick={() => {
                      if ('isOverdueLoan' in pen && pen.isOverdueLoan) {
                        onPayOverdueLoan(pen.loanId!, pen.amount);
                      } else {
                        onPayPenalty(pen as Penalty);
                      }
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] px-3.5 py-1.5 rounded-lg shadow-sm flex items-center gap-1 active:scale-95 transition-all uppercase tracking-wider"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay Fine</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Settled History list */}
      {paidPenalties.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="font-serif font-bold text-xs text-stone-600 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Settled Fines History ({paidPenalties.length})
          </h3>

          <div className="space-y-2">
            {paidPenalties.map((pen) => (
              <div
                key={pen.id}
                className="bg-emerald-50/25 border border-emerald-100 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div className="space-y-0.5">
                  <h5 className="font-bold text-stone-700 line-clamp-1">{pen.bookTitle}</h5>
                  <p className="text-[9px] text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Settled • {pen.type}</span>
                  </p>
                </div>
                <div className="text-right font-mono font-bold text-emerald-700">
                  KSh {pen.amount}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
