/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ArrowLeft, Star, Clock, Check, ShieldCheck, ShoppingBag, BookOpen, Bookmark } from 'lucide-react';
import { Book } from '../types';
import BookCover from './BookCover';

interface BookDetailViewProps {
  book: Book;
  onBack: () => void;
  onInitiatePayment: (payload: { amount: number; description: string; book: Book; durationText: string; isPhysical: boolean; days: number }) => void;
  getBookPrice: (book: Book) => number;
  onOpenReader?: (book: Book) => void;
  isSaved?: boolean;
  onToggleSave?: (bookId: string) => void;
}

type DurationOption = '12h' | '1d' | '2d' | '3d' | '1w' | 'custom';

export default function BookDetailView({
  book,
  onBack,
  onInitiatePayment,
  getBookPrice,
  onOpenReader,
  isSaved = false,
  onToggleSave,
}: BookDetailViewProps) {
  // Live timer tick for countdown displays and instant promo expiration updates
  const [tick, setTick] = useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const isDiscountActive = (b: Book) => {
    if (b.discountPercentage <= 0) return false;
    if (!b.discountExpiresAt) return true; // Standard discount with no limit
    return new Date(b.discountExpiresAt).getTime() > Date.now();
  };

  const bookBaseRate = getBookPrice(book);
  const isDiscounted = isDiscountActive(book);
  const discountedRate = isDiscounted
    ? bookBaseRate - (bookBaseRate * book.discountPercentage) / 100
    : bookBaseRate;

  // Selected state for loan type (E-Book/Digital vs Physical Library Copy)
  const isEBookOnly = !!book.eVersionAvailable && (book.isPhysicalAvailable === false || book.availableCopies === 0);
  const isPhysicalSupported = !isEBookOnly && book.isPhysicalAvailable !== false;
  const isDigitalSupported = !!book.eVersionAvailable;

  const [borrowType, setBorrowType] = useState<'digital' | 'physical'>(
    isPhysicalSupported ? 'physical' : 'digital'
  );

  React.useEffect(() => {
    setBorrowType(isPhysicalSupported ? 'physical' : 'digital');
  }, [book, isPhysicalSupported]);

  // Selected duration option (defaults to '1d')
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>('1d');
  const [customDays, setCustomDays] = useState<number>(5);

  // Duration label mapper
  const durationLabels: Record<DurationOption, string> = {
    '12h': '12 Hours',
    '1d': '1 Day',
    '2d': '2 Days',
    '3d': '3 Days',
    '1w': '1 Week',
    'custom': 'Custom',
  };

  // Calculate live days and cost based on dynamic rate
  const { totalDays, totalCost, durationText } = useMemo(() => {
    let days = 1;
    let text = '1 Day';

    switch (selectedDuration) {
      case '12h':
        days = 0.5;
        text = '12 Hours';
        break;
      case '1d':
        days = 1;
        text = '1 Day';
        break;
      case '2d':
        days = 2;
        text = '2 Days';
        break;
      case '3d':
        days = 3;
        text = '3 Days';
        break;
      case '1w':
        days = 7;
        text = '1 Week';
        break;
      case 'custom':
        const safeDays = Math.max(1, customDays || 1);
        days = safeDays;
        text = `${safeDays} Days (Custom)`;
        break;
    }

    const chargeDays = days === 0.5 ? 1 : days;
    let cost = 0;
    if (isDiscounted) {
      if (chargeDays <= 14) {
        cost = Math.round(discountedRate * chargeDays);
      } else {
        const discountedCost = discountedRate * 14;
        const extraDays = chargeDays - 14;
        const standardCost = bookBaseRate * extraDays;
        cost = Math.round(discountedCost + standardCost);
      }
    } else {
      cost = Math.round(bookBaseRate * chargeDays);
    }

    return {
      totalDays: days,
      totalCost: cost,
      durationText: text,
    };
  }, [isDiscounted, discountedRate, bookBaseRate, selectedDuration, customDays]);

  const handleCheckoutSubmit = () => {
    const desc = `Borrow [${book.title}] (${durationText}) - ${borrowType === 'physical' ? 'Physical' : 'Digital'}`;
    onInitiatePayment({
      amount: totalCost,
      description: desc,
      book,
      durationText,
      isPhysical: borrowType === 'physical',
      days: totalDays,
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2]">
      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-6">
        
        {/* Detail Header / Nav back */}
        <div className="flex items-center justify-between gap-2 mt-3 w-full">
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="p-2 bg-white border border-[#EAE3D5] rounded-full text-stone-700 active:scale-95 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Book Specification</span>
          </div>

          <button
            onClick={() => onToggleSave?.(book.id)}
            className="p-2 bg-white border border-[#EAE3D5] rounded-full text-stone-700 active:scale-95 transition-all flex items-center justify-center cursor-pointer hover:bg-stone-50"
            title={isSaved ? "Remove Bookmark" : "Save Book"}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#C85A32] text-[#C85A32]' : 'text-stone-500'}`} />
          </button>
        </div>

        {/* Responsive Layout Grid: Single column on mobile, two columns on desktop (md and up) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          
          {/* Left Column (Book Metadata & Description) */}
          <div className="md:col-span-5 space-y-6">
            {/* Hero Area: Book Cover Showcase */}
            <div className="flex flex-col items-stretch text-center bg-white border border-[#EAE3D5]/80 rounded-3xl overflow-hidden shadow-sm group">
              <div className="relative aspect-[3/3.8] w-full overflow-hidden">
                <BookCover
                  title={book.title}
                  author={book.author}
                  genre={book.genre}
                  coverColor={book.coverColor}
                  designType={book.designType}
                  size="full"
                  coverImage={book.coverImage}
                />
                {isDiscounted && (
                  <span className="absolute top-4 right-4 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg shadow-lg rotate-12 z-20">
                    -{book.discountPercentage}% OFF
                  </span>
                )}
              </div>

              <div className="p-5 pb-6 space-y-1.5 flex flex-col items-center">
                <span className="bg-[#C85A32]/10 text-[#C85A32] text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  {book.genre}
                </span>
                <h1 className="text-base font-serif font-extrabold text-stone-900 leading-snug tracking-tight mt-1.5">
                  {book.title}
                </h1>
                <p className="text-xs text-stone-600 italic">
                  Written by <span className="font-bold text-stone-800 not-italic">{book.author}</span>
                </p>

                {/* Micro Details Row */}
                <div className="flex items-center justify-center gap-3 text-[10px] text-stone-500 font-bold pt-1.5">
                  <span className="truncate max-w-[150px]" title={book.publisher}>Publisher: {book.publisher}</span>
                </div>
              </div>
            </div>

            {/* Description Section */}
            <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-3.5 shadow-sm text-left">
              <div className="space-y-1.5">
                <h3 className="text-[10px] font-black uppercase tracking-wider text-stone-400">Abstract Description</h3>
                <p className="text-xs text-stone-600 leading-relaxed font-sans">
                  {book.description}
                </p>
              </div>

              <div className="pt-3.5 border-t border-stone-100 flex flex-col gap-2 text-xs font-medium text-stone-600">
                <div className="flex justify-between items-center">
                  <span className="text-stone-400">ISBN Number</span>
                  <span className="font-mono font-bold text-stone-800">{book.isbn}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400">Published Date</span>
                  <span className="font-bold text-stone-800">{book.publishedYear > 0 ? book.publishedYear : `${Math.abs(book.publishedYear)} BC`}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400">Physical Pickup</span>
                  <span className={`font-bold ${isPhysicalSupported ? 'text-[#C85A32]' : 'text-stone-400'}`}>
                    {isPhysicalSupported ? 'Central Desk Collection Available' : 'Not Available (Digital Only)'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (Toggles, Pricing, Selectors & Checkout button) */}
          <div className="md:col-span-7 space-y-6">
            {/* Segmented Toggles: Digital vs Physical selection */}
            {isPhysicalSupported && isDigitalSupported ? (
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-1.5 flex gap-1.5 shadow-sm">
                <button
                  onClick={() => setBorrowType('physical')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    borrowType === 'physical'
                      ? 'bg-[#C85A32] text-white shadow-sm'
                      : 'text-stone-500 hover:bg-stone-50'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Physical Pickup</span>
                </button>
                <button
                  onClick={() => setBorrowType('digital')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    borrowType === 'digital'
                      ? 'bg-[#C85A32] text-white shadow-sm'
                      : 'text-stone-500 hover:bg-stone-50'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Digital E-Book</span>
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 text-center shadow-sm">
                <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider block mb-1">Available Format</span>
                <div className="text-xs font-extrabold text-[#C85A32] flex items-center justify-center gap-1.5">
                  {isPhysicalSupported ? (
                    <>
                      <ShoppingBag className="w-4 h-4 animate-pulse" />
                      <span>Physical Copy Only</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-4 h-4 animate-pulse" />
                      <span>Digital E-Book Only</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Borrow Pricing and Selector Details */}
            <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-4 shadow-sm text-left">
              {/* Daily Rate Heading */}
              <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
                <div>
                  <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider block">Rental Cost Rate</span>
                  <div className="text-[10px] text-stone-500 mt-0.5">Assumed KSh {bookBaseRate}/day contract</div>
                </div>
                
                <div className="text-right">
                  {isDiscounted ? (
                    <div>
                      <span className="text-[10px] line-through text-stone-400 font-bold block">
                        KSh {bookBaseRate}/day
                      </span>
                      <span className="text-sm font-extrabold text-emerald-600 font-mono">
                        KSh {discountedRate.toFixed(0)}/day
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm font-extrabold text-stone-800 font-mono">
                      KSh {bookBaseRate}/day
                    </span>
                  )}
                </div>
              </div>

              {/* Borrow Duration Area */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#C85A32]" />
                  Select Duration Period
                </h4>

                {isDiscounted && (
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 px-3.5 space-y-1 text-left">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold text-[11px] justify-between flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded">
                          -{book.discountPercentage}% PROMO
                        </span>
                        <span>Compound Pricing Applies</span>
                      </div>
                      {book.discountExpiresAt && (
                        <span className="text-[#C85A32] font-mono font-bold text-[10px]">
                          Expires in: {(() => {
                            const diff = new Date(book.discountExpiresAt).getTime() - Date.now();
                            if (diff <= 0) return 'Expired';
                            const secs = Math.floor(diff / 1000);
                            const days = Math.floor(secs / 86400);
                            const hours = Math.floor((secs % 86400) / 3600);
                            const mins = Math.floor((secs % 3600) / 60);
                            const remainingSecs = secs % 60;
                            if (days > 0) return `${days}d ${hours}h`;
                            if (hours > 0) return `${hours}h ${mins}m`;
                            return `${mins}m ${remainingSecs}s`;
                          })()}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-stone-600 leading-normal font-sans">
                      The discounted rate of <strong>KSh {discountedRate.toFixed(0)}/day</strong> is guaranteed for the first 14 days. Days past day 14 revert to the standard rate of <strong>KSh {bookBaseRate}/day</strong>. Fines only apply if overdue.
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(durationLabels) as DurationOption[]).map((opt) => {
                      const isSelected = selectedDuration === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedDuration(opt)}
                          className={`py-2 px-1 rounded-xl text-[10px] font-extrabold border transition-all text-center truncate ${
                            isSelected
                              ? 'bg-[#C85A32] border-[#C85A32] text-white shadow-sm'
                              : 'bg-stone-50 border-[#EAE3D5] text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {durationLabels[opt]}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom input panel if selected */}
                  {selectedDuration === 'custom' && (
                    <div className="bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3.5 space-y-2 animate-fadeIn">
                      <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider">
                        Borrow Period in Days
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={customDays}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 1;
                            setCustomDays(Math.min(90, Math.max(1, val)));
                          }}
                          className="w-20 px-2.5 py-1.5 bg-white border border-[#EAE3D5] rounded-lg font-mono font-bold text-xs text-stone-800 focus:outline-none focus:border-[#C85A32]"
                        />
                        <span className="text-xs text-stone-500">Days (Flexible duration)</span>
                      </div>
                      <span className="text-[9px] text-stone-500 block font-medium">
                        {isDiscounted && customDays > 14 ? (
                          <span>
                            Rate Breakdown: 14 days × KSh {discountedRate.toFixed(0)} (Promo) + {customDays - 14} days × KSh {bookBaseRate} (Standard) = <strong>KSh {totalCost.toLocaleString()}</strong>
                          </span>
                        ) : (
                          <span>
                            Calculated Rate: KSh {(isDiscounted ? discountedRate : bookBaseRate).toFixed(0)} × {customDays} Days = <strong>KSh {totalCost.toLocaleString()}</strong>
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Pricing breakdown summary */}
              <div className="pt-3.5 border-t border-stone-100 bg-[#FAF7F2]/50 -mx-5 -mb-5 p-5 rounded-b-2xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-500 font-medium">Borrow Method</span>
                  <span className="font-bold text-stone-800 capitalize">{borrowType === 'physical' ? 'Physical Pickup' : 'Digital E-Book'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-500 font-medium">Selected Duration</span>
                  <span className="font-bold text-stone-800">{durationText}</span>
                </div>
                
                <div className="flex items-center justify-between text-xs pt-2.5 border-t border-stone-200/50">
                  <span className="text-stone-700 font-extrabold">Total Payment Due</span>
                  <span className="text-base font-extrabold text-[#C85A32] font-mono">
                    KSh {totalCost.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Warning/Info notes */}
            <div className="flex items-start gap-2 text-[10px] text-stone-500 bg-white border border-[#EAE3D5] p-3 rounded-xl text-left">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-stone-700">Summer Library Guarantee:</span>
                <p className="mt-0.5 leading-relaxed font-sans">
                  {borrowType === 'physical'
                    ? 'Physical pickup copies are ready in 2 hours. Claim with the M-Pesa generated pickup code within 24 hours.'
                    : 'Digital E-Books are synced directly to your account immediately after payment.'}
                </p>
              </div>
            </div>

            {/* Confirm and Pay trigger button */}
            <button
              onClick={handleCheckoutSubmit}
              className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-bold py-3.5 px-4 rounded-xl text-xs shadow-lg shadow-[#C85A32]/10 active:scale-98 transition-all flex items-center justify-center gap-2"
            >
              <span>Confirm Pay by M-Pesa</span>
              <span className="bg-white/15 px-2 py-0.5 rounded text-[10px] font-mono">KSh {totalCost.toLocaleString()}</span>
            </button>

            {borrowType === 'digital' && onOpenReader && (
              <button
                onClick={() => onOpenReader(book)}
                className="w-full border-2 border-[#C85A32] text-[#C85A32] hover:bg-[#C85A32]/5 font-bold py-3 px-4 rounded-xl text-xs active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Read E-Version Preview (Free)</span>
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
