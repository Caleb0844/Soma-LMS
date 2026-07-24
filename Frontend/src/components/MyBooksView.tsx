/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, RotateCcw, AlertTriangle, CheckCircle, Info, ChevronRight, Ban, X, Plus, Minus, CreditCard, BookOpen } from 'lucide-react';
import { Loan, PendingPickup, Book } from '../types';
import BookCover from './BookCover';
import { BOOKS_DATA } from '../data';

interface MyBooksViewProps {
  loans: Loan[];
  pickups: PendingPickup[];
  onCancelPickup: (pickupId: string) => void;
  onExtendLoan: (loan: Loan, additionalDays: number, cost: number) => void;
  onPayPenalty: (loanId: string, amount: number) => void;
  onReadEBook?: (bookId: string) => void;
}

export default function MyBooksView({
  loans,
  pickups,
  onCancelPickup,
  onExtendLoan,
  onPayPenalty,
  onReadEBook,
}: MyBooksViewProps) {
  const [activeTab, setActiveTab] = useState<'loans' | 'pickups'>('loans');
  
  // Filter out overdue loans so they are only visible on the Fines page
  const activeLoans = loans.filter((l) => !l.isOverdue);
  
  // Realtime countdown timer state
  const [timeRemaining, setTimeRemaining] = useState<Record<string, string>>({});

  // Loan extension modal states
  const [extendingLoan, setExtendingLoan] = useState<Loan | null>(null);
  const [extensionDays, setExtensionDays] = useState<number>(3);

  // Cancellation modal states
  const [cancellingPickup, setCancellingPickup] = useState<PendingPickup | null>(null);

  // Countdown timer decrement effect
  useEffect(() => {
    const updateTimers = () => {
      const newTimers: Record<string, string> = {};
      pickups.forEach((pickup) => {
        const diffMs = new Date(pickup.expiresAt).getTime() - Date.now();
        if (diffMs <= 0) {
          newTimers[pickup.id] = 'Expired';
        } else {
          const totalSecs = Math.floor(diffMs / 1000);
          const hours = String(Math.floor(totalSecs / 3600)).padStart(2, '0');
          const minutes = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
          const seconds = String(totalSecs % 60).padStart(2, '0');
          newTimers[pickup.id] = `${hours}:${minutes}:${seconds}`;
        }
      });
      setTimeRemaining(newTimers);
    };

    updateTimers(); // Initial run
    const interval = setInterval(updateTimers, 1000);
    return () => clearInterval(interval);
  }, [pickups]);

  // Extension pricing calculation
  const extensionDetails = React.useMemo(() => {
    if (!extendingLoan) return { maxDays: 7, rate: 0, cost: 0, standardRate: 0, isWithinDiscountWindow: true };

    // Standard rate lookup from static books
    const originalBook = BOOKS_DATA.find((b) => b.id === extendingLoan.bookId);
    const standardRate = originalBook ? originalBook.price : extendingLoan.ratePerDay;

    const borrowedTime = new Date(extendingLoan.borrowedDate).getTime();
    const elapsedDays = (Date.now() - borrowedTime) / (1000 * 24 * 3600);
    const isWithinDiscountWindow = elapsedDays <= 14;

    let maxDays = 7;
    let rate = extendingLoan.ratePerDay;

    if (extendingLoan.isDiscountedLoan) {
      if (isWithinDiscountWindow) {
        maxDays = 3;
        rate = standardRate;
      } else {
        maxDays = 7;
        rate = standardRate;
      }
    }

    // Safe extension days guard
    const safeDays = Math.min(maxDays, Math.max(1, extensionDays));
    const cost = rate * safeDays;

    return {
      maxDays,
      rate,
      cost,
      standardRate,
      isWithinDiscountWindow,
    };
  }, [extendingLoan, extensionDays]);

  const handleOpenExtend = (loan: Loan) => {
    setExtendingLoan(loan);
    const borrowedTime = new Date(loan.borrowedDate).getTime();
    const elapsedDays = (Date.now() - borrowedTime) / (1000 * 24 * 3600);
    const isWithinDiscountWindow = elapsedDays <= 14;
    setExtensionDays(loan.isDiscountedLoan && isWithinDiscountWindow ? 3 : 7);
  };

  const handleConfirmExtend = () => {
    if (extendingLoan) {
      onExtendLoan(extendingLoan, extensionDays, extensionDetails.cost);
      setExtendingLoan(null);
    }
  };

  const handleConfirmCancelPickup = () => {
    if (cancellingPickup) {
      onCancelPickup(cancellingPickup.id);
      setCancellingPickup(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2]">
      
      {/* Segmented Control Tabs */}
      <div className="px-4 pt-3 shrink-0">
        <div className="bg-[#EAE3D5] rounded-xl p-1 flex border border-[#DCD3C1] relative shadow-inner">
          <button
            onClick={() => setActiveTab('loans')}
            className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'loans'
                ? 'bg-white text-stone-900 shadow-md scale-[1.01]'
                : 'text-stone-600 hover:text-stone-800'
            }`}
          >
            <span>My Borrowed</span>
            <span className="bg-[#C85A32]/10 text-[#C85A32] text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {activeLoans.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('pickups')}
            className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'pickups'
                ? 'bg-white text-stone-900 shadow-md scale-[1.01]'
                : 'text-stone-600 hover:text-stone-800'
            }`}
          >
            <span>Pending Pickups</span>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-1.5 py-0.2 rounded-full">
              {pickups.length}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-6">
        
        {/* TAB 1: CURRENT ACTIVE LOANS */}
        {activeTab === 'loans' && (
          <div className="space-y-4">
            {activeLoans.length === 0 ? (
              <div className="bg-white border border-[#EAE3D5] rounded-3xl p-10 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-stone-50 flex items-center justify-center text-stone-300">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-sm text-stone-800">No active loans</h4>
                  <p className="text-xs text-stone-400 mt-1 max-w-xs">
                    You do not have any active books borrowed. Go to Browse to select and request loans!
                  </p>
                </div>
              </div>
            ) : (
              activeLoans.map((loan) => {
                const dueDateFormatted = new Date(loan.dueDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <div
                    key={loan.id}
                    className={`bg-white border rounded-2xl p-4.5 shadow-sm space-y-4 transition-all duration-200 ${
                      loan.isOverdue ? 'border-red-200 bg-red-50/10' : 'border-[#EAE3D5]'
                    }`}
                  >
                    <div className="flex gap-4">
                      {/* Left Side cover */}
                      <div className="shrink-0">
                        <BookCover
                          title={loan.bookTitle}
                          author={loan.author}
                          genre=""
                          coverColor={loan.coverColor}
                          designType={loan.designType}
                          size="xs"
                          coverImage={loan.coverImage}
                        />
                      </div>

                      {/* Right Side summary */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-extrabold text-stone-800 leading-snug line-clamp-1">
                          {loan.bookTitle}
                        </h4>
                        <p className="text-[10px] text-stone-500 italic mt-0.5">
                          by {loan.author}
                        </p>

                        <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                          {/* Due Date Indicator */}
                          <div className="flex items-center gap-1 text-[10px] text-stone-500 font-semibold bg-stone-50 px-2 py-0.5 border border-stone-100 rounded">
                            <Calendar className="w-3 h-3 text-stone-400" />
                            <span>Due: {dueDateFormatted}</span>
                          </div>

                          {/* Remaining / Overdue Badge */}
                          {loan.isOverdue ? (
                            <span className="bg-red-100 text-red-800 text-[9px] font-black px-2 py-0.5 rounded border border-red-200 uppercase tracking-wider">
                              Overdue
                            </span>
                          ) : (
                            <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                              {loan.daysRemaining} Days Left
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action strip */}
                    <div className="pt-3.5 border-t border-stone-100/80 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[9px] text-stone-400 font-mono">
                        <span>CONTRACT RATE: KSh {loan.ratePerDay}/day {loan.isDiscountedLoan && '(Discounted)'}</span>
                        {loan.isDigital && <span className="text-emerald-700 font-black tracking-wider uppercase bg-emerald-50 border border-emerald-100 px-1.5 py-0.2 rounded text-[8px]">Digital E-Book</span>}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        {loan.isDigital && onReadEBook && (
                          <button
                            onClick={() => onReadEBook(loan.bookId)}
                            className="bg-stone-800 hover:bg-stone-900 text-amber-400 text-[10px] font-black px-3 py-1.5 rounded-lg shadow-sm active:scale-95 transition-all flex items-center gap-1 uppercase tracking-wider"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Read E-Book</span>
                          </button>
                        )}

                        {loan.isOverdue ? (
                          /* OVERDUE: PAY PENALTY BUTTON ONLY */
                          <button
                            onClick={() => {
                              // Penalty is daily rate * overdue days (e.g. rate * abs(daysRemaining))
                              const fine = Math.round(loan.ratePerDay * Math.abs(loan.daysRemaining));
                              onPayPenalty(loan.id, fine);
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-black px-3.5 py-1.5 rounded-lg shadow-sm active:scale-95 transition-all uppercase tracking-wider"
                          >
                            Pay Penalty
                          </button>
                        ) : (loan.hasExtendedDiscountLoan || loan.hasExtendedNormalLoan) ? (
                          <span className="text-[10px] text-stone-400 font-bold italic uppercase tracking-wider bg-stone-50 border border-stone-100 rounded px-2.5 py-1.5 select-none font-sans">
                            Extension Used
                          </span>
                        ) : (
                          /* NOT OVERDUE: EXTEND BUTTON */
                          <button
                            onClick={() => handleOpenExtend(loan)}
                            className="bg-[#C85A32] hover:bg-[#B34E29] text-white text-[10px] font-black px-3.5 py-1.5 rounded-lg shadow-sm active:scale-95 transition-all uppercase tracking-wider"
                          >
                            Extend Loan
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: PENDING PHYSICAL PICKUPS */}
        {activeTab === 'pickups' && (
          <div className="space-y-4">
            {pickups.length === 0 ? (
              <div className="bg-white border border-[#EAE3D5] rounded-3xl p-10 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-stone-50 flex items-center justify-center text-stone-300">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-serif font-bold text-sm text-stone-800">No pending collections</h4>
                  <p className="text-xs text-stone-400 mt-1 max-w-xs">
                    You have collected all paid physical loans or haven't requested physical pickups yet.
                  </p>
                </div>
              </div>
            ) : (
              pickups.map((pickup) => {
                const timerVal = timeRemaining[pickup.id] || '00:00:00';
                const isExpired = timerVal === 'Expired';

                return (
                  <div
                    key={pickup.id}
                    className="bg-white border border-[#EAE3D5] rounded-2xl p-4.5 shadow-sm space-y-4"
                  >
                    <div className="flex gap-4">
                      {/* Cover Thumbnail */}
                      <div className="shrink-0">
                        <BookCover
                          title={pickup.bookTitle}
                          author={pickup.author}
                          genre=""
                          coverColor={pickup.coverColor}
                          designType={pickup.designType}
                          size="xs"
                          coverImage={pickup.coverImage}
                        />
                      </div>

                      {/* Collection Details */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <h4 className="text-xs font-extrabold text-stone-800 leading-snug line-clamp-1">
                          {pickup.bookTitle}
                        </h4>
                        <span className="text-[10px] text-stone-500 font-bold block">
                          Pickup Code (read to staff):
                        </span>
                        {/* Prominent Monospace Code */}
                        <div className="bg-neutral-900 text-amber-400 font-mono text-xs font-extrabold px-3 py-1.5 rounded-lg inline-block shadow-inner tracking-wider">
                          {pickup.pickupCode}
                        </div>
                      </div>
                    </div>

                    {/* Countdown details + Cancel panel */}
                    <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between">
                      {/* Countdown timer */}
                      <div className="flex items-center gap-1.5">
                        <Clock className={`w-4 h-4 ${isExpired ? 'text-red-500' : 'text-amber-500'}`} />
                        <div>
                          <span className="text-[8px] text-stone-400 uppercase font-bold block leading-none">EXPIRY TIMER</span>
                          <span className={`font-mono text-xs font-extrabold ${isExpired ? 'text-red-600' : 'text-stone-700'}`}>
                            {timerVal}
                          </span>
                        </div>
                      </div>

                      {/* Cancel triggers with -10% deduction warning */}
                      <button
                        onClick={() => setCancellingPickup(pickup)}
                        className="border border-red-200 text-red-600 hover:bg-red-50 text-[10px] font-black px-3 py-1.5 rounded-lg flex items-center gap-1 active:scale-95 transition-all"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Cancel Pickup</span>
                        <span className="bg-red-100 text-red-800 text-[8px] font-black px-1 rounded">
                          -10% penalty
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* LOAN EXTENSION CONFIG MODAL */}
      {extendingLoan && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex flex-col justify-end p-0">
          <div className="bg-white rounded-t-[28px] p-5 pb-7 space-y-4 max-h-[80%] overflow-y-auto">
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <span className="font-serif font-extrabold text-sm text-stone-900">
                Extend Library Loan
              </span>
              <button
                onClick={() => setExtendingLoan(null)}
                className="p-1 rounded-full hover:bg-stone-100 text-stone-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Book Preview summary */}
            <div className="bg-stone-50 border border-stone-100 rounded-xl p-3 flex gap-3">
              <div className="shrink-0">
                <BookCover
                  title={extendingLoan.bookTitle}
                  author={extendingLoan.author}
                  genre=""
                  coverColor={extendingLoan.coverColor}
                  designType={extendingLoan.designType}
                  size="xs"
                  coverImage={extendingLoan.coverImage}
                />
              </div>
              <div className="min-w-0">
                <h5 className="text-xs font-extrabold text-stone-800 truncate">{extendingLoan.bookTitle}</h5>
                <p className="text-[10px] text-stone-500 mt-0.5 truncate">by {extendingLoan.author}</p>
                <span className="inline-block mt-1.5 bg-amber-50 text-amber-800 text-[9px] font-black px-1.5 rounded uppercase">
                  Active Borrow
                </span>
              </div>
            </div>

            {/* Stepper calculator input */}
            <div className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Extend by how many days?
                </label>
                
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setExtensionDays(Math.max(1, extensionDays - 1))}
                    className="p-2 bg-stone-100 hover:bg-stone-200 rounded-lg text-stone-700 active:scale-95 transition-all"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-base font-extrabold text-stone-800 w-8 text-center">
                    {extensionDays}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExtensionDays(Math.min(extensionDetails.maxDays, extensionDays + 1))}
                    className="p-2 bg-stone-100 hover:bg-stone-200 rounded-lg text-stone-700 active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-stone-500">
                    Days (Max: {extensionDetails.maxDays} days allowed)
                  </span>
                </div>
              </div>

              {/* Dynamic Note on pricing rule logic */}
              {extendingLoan.isDiscountedLoan ? (
                <div className="bg-amber-50/70 border border-amber-100 p-3 rounded-xl text-[10px] text-amber-800 space-y-1">
                  <span className="font-bold block">Discounted Book Extension Policy:</span>
                  <p className="leading-relaxed">
                    {extensionDetails.isWithinDiscountWindow ? (
                      <span>
                        Requested within first 14 days (Promo Window). Maximum extension allowed is <strong>3 days</strong>, priced at standard rate (<strong>KSh {extensionDetails.standardRate}/day</strong>).
                      </span>
                    ) : (
                      <span>
                        Requested past 14 days (Normal Window). Maximum extension allowed is <strong>7 days</strong>, priced at standard rate (<strong>KSh {extensionDetails.standardRate}/day</strong>).
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <div className="bg-stone-50 border border-stone-100 p-3 rounded-xl text-[10px] text-stone-500">
                  <span>Regular Loan Rule: Max 7 days total. Charged at original rate (KSh {extendingLoan.ratePerDay}/day).</span>
                </div>
              )}

              {/* Live Cost Display */}
              <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#EAE3D5] flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-stone-400 font-bold block">EXTENSION PRICE</span>
                  <span className="text-xs text-stone-500">KSh {extensionDetails.rate} × {extensionDays} Days</span>
                </div>
                <div className="text-right font-mono text-base font-black text-[#C85A32]">
                  KSh {extensionDetails.cost.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Trigger Button */}
            <button
              onClick={handleConfirmExtend}
              className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-bold py-3 px-4 rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" />
              <span>Pay & Extend with M-Pesa</span>
            </button>
          </div>
        </div>
      )}

      {/* CANCELLATION WARNING DIALOG */}
      {cancellingPickup && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-5">
          <div className="bg-white rounded-3xl p-5 border border-stone-100 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            
            <div className="text-center space-y-1.5">
              <h4 className="font-serif font-extrabold text-sm text-stone-800">
                Confirm Cancellation?
              </h4>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                Cancelling this pickup will refund <strong>90%</strong> of your payment. The remaining <strong>10%</strong> (KSh {(cancellingPickup.amountPaid * 0.1).toFixed(0)}) is a cancellation penalty.
              </p>
            </div>

            {/* Financial Details */}
            <div className="bg-red-50/40 border border-red-100 rounded-xl p-3 text-xs font-mono text-left space-y-1.5">
              <div className="flex justify-between text-stone-600">
                <span>Original Paid:</span>
                <span className="font-bold">KSh {cancellingPickup.amountPaid}</span>
              </div>
              <div className="flex justify-between text-red-700">
                <span>10% Penalty Fee:</span>
                <span className="font-bold">- KSh {(cancellingPickup.amountPaid * 0.1).toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold border-t border-red-200/50 pt-1.5 mt-1">
                <span>Refund amount:</span>
                <span>+ KSh {(cancellingPickup.amountPaid * 0.9).toFixed(0)}</span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setCancellingPickup(null)}
                className="flex-1 border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-bold py-2.5 rounded-xl transition-all"
              >
                Go Back
              </button>
              <button
                onClick={handleConfirmCancelPickup}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 rounded-xl shadow shadow-red-600/10 transition-all"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
