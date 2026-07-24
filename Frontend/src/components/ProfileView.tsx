/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, Phone, Mail, Save, CheckCircle2, ShieldAlert, Award, FileText, Bookmark, LogOut, CreditCard, Sun, Moon } from 'lucide-react';
import { Book } from '../types';
import BookCover from './BookCover';

interface ProfileViewProps {
  userEmail: string;
  defaultPhone: string;
  onUpdatePhone: (newPhone: string) => void;
  fullName: string;
  nationalId?: string;
  memberId: string;
  stats: {
    totalBorrowed: number;       // Lifetime borrows
    activeLoans: number;         // Active borrows
    finesPaidCount: number;
    savingsAmount: number;
    overdueFinesTotal: number;   // Total fines overdue (KSh)
    remainingPenaltiesCount: number; // Penalties that are remaining (Count)
  };
  onSignOut: () => void;
  onPayAllFines?: () => void;
  books: Book[];
  savedBookIds: string[];
  onSelectBook: (book: Book) => void;
  onSwitchToAdmin?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export default function ProfileView({
  userEmail,
  defaultPhone,
  onUpdatePhone,
  stats,
  onSignOut,
  onPayAllFines,
  books,
  savedBookIds = [],
  onSelectBook,
  onSwitchToAdmin,
  darkMode = false,
  onToggleDarkMode,
  fullName,
  nationalId = '',
  memberId,
}: ProfileViewProps) {
  // Identity now comes from the real logged-in user, passed in as props
  // from App.tsx (sourced from the backend), not hardcoded here.
  const derivedName = fullName;

  const [phoneNumber, setPhoneNumber] = useState(defaultPhone);
  const [isSaved, setIsSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'saved'>('profile');

  const savedBooks = books.filter(b => savedBookIds.includes(b.id));

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^(?:254|\+254|0)?(7|1)\d{8}$/.test(phoneNumber)) {
      alert('Please enter a valid M-Pesa phone number (e.g., 0712345678)');
      return;
    }
    onUpdatePhone(phoneNumber);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
    }, 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2] overflow-y-auto px-5 pb-8 space-y-6">
      
      {/* 1. Header Profile Header */}
      <div className="pt-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-[#C85A32] text-white flex items-center justify-center font-serif font-black text-2xl shadow-md">
          C
        </div>
        <div className="space-y-0.5">
          <h2 className="font-serif font-extrabold text-lg text-stone-900 leading-tight">
            {derivedName}
          </h2>
          <p className="text-xs font-mono font-bold text-[#C85A32] tracking-wider uppercase">
            MEMBER ID: {memberId}
          </p>
        </div>
      </div>

      {/* Dynamic Settle Fines Callout Panel */}
      {stats.overdueFinesTotal > 0 && onPayAllFines && (
        <div className="bg-red-50/45 border border-red-200 rounded-2xl p-4 text-left space-y-3 shadow-xs animate-fadeIn">
          <div className="flex items-center gap-2 text-red-800 font-bold text-xs">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            <span>Borrowing Rights Suspended</span>
          </div>
          <p className="text-[10px] text-stone-600 leading-normal">
            Your account is currently flagged. Settle outstanding fines of <strong>KSh {stats.overdueFinesTotal}</strong> to clear your record and restore instant borrow access.
          </p>
          <button
            onClick={onPayAllFines}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all uppercase tracking-wider font-mono"
          >
            <CreditCard className="w-3.5 h-3.5 text-white" />
            <span>Pay All Fines • KSh {stats.overdueFinesTotal}</span>
          </button>
        </div>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-stone-200/80">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex-1 pb-3 text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'profile'
              ? 'border-b-2 border-[#C85A32] text-[#C85A32]'
              : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          My Profile
        </button>
        <button
          onClick={() => setActiveTab('saved')}
          className={`flex-1 pb-3 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'saved'
              ? 'border-b-2 border-[#C85A32] text-[#C85A32]'
              : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          Saved Books ({savedBooks.length})
        </button>
      </div>

      {activeTab === 'saved' ? (
        <div className="space-y-4 text-left animate-fadeIn">
          {savedBooks.length === 0 ? (
            <div className="bg-white border border-[#EAE3D5] rounded-2xl p-8 text-center flex flex-col items-center gap-2 shadow-sm">
              <Bookmark className="w-10 h-10 text-stone-300" />
              <h4 className="text-xs font-bold text-stone-800">No saved books yet</h4>
              <p className="text-[10px] text-stone-400 max-w-xs leading-normal">
                Tap the bookmark icon on any book's detail page to save it for quick access here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {savedBooks.map((book) => (
                <div
                  key={book.id}
                  onClick={() => onSelectBook(book)}
                  className="bg-white border border-[#EAE3D5] rounded-2xl p-3 flex flex-col gap-2.5 shadow-xs hover:border-[#C85A32]/45 active:scale-[0.97] cursor-pointer transition-all text-left"
                >
                  <div className="flex justify-center py-2 bg-stone-50/50 rounded-xl">
                    <BookCover
                      title={book.title}
                      author={book.author}
                      coverColor={book.coverColor}
                      designType={book.designType}
                      genre={book.genre}
                      size="sm"
                    />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-stone-900 leading-tight line-clamp-1">
                      {book.title}
                    </h4>
                    <p className="text-[10px] text-stone-500 font-medium mt-0.5">
                      by {book.author}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 2. Primary Member Specifications List */}
          <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 shadow-sm space-y-3.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-400">
              Account Identification
            </h3>
            
            <div className="grid grid-cols-1 gap-3.5 divide-y divide-stone-100">
              {/* Full Name */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-stone-500 font-medium flex items-center gap-2">
                  <User className="w-4 h-4 text-stone-400" />
                  Full Name
                </span>
                <span className="font-bold text-stone-800">{derivedName}</span>
              </div>

              {/* National ID */}
              <div className="flex items-center justify-between text-xs pt-3">
                <span className="text-stone-500 font-medium flex items-center gap-2">
                  <FileText className="w-4 h-4 text-stone-400" />
                  National ID Number
                </span>
                <span className="font-mono font-bold text-stone-800">{nationalId}</span>
              </div>

              {/* Email Address */}
              <div className="flex items-center justify-between text-xs pt-3">
                <span className="text-stone-500 font-medium flex items-center gap-2">
                  <Mail className="w-4 h-4 text-stone-400" />
                  Email Address
                </span>
                <span className="font-semibold text-stone-700">{userEmail}</span>
              </div>

              {/* Member ID */}
              <div className="flex items-center justify-between text-xs pt-3">
                <span className="text-stone-500 font-medium flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#C85A32]" />
                  Member ID
                </span>
                <span className="font-mono font-bold text-[#C85A32]">{memberId}</span>
              </div>
            </div>
          </div>

          {/* 3. Account Activity Metrics */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-stone-400 pl-1">
              Activity & Liabilities
            </h3>
            
            <div className="grid grid-cols-2 gap-3">
              {/* Total Fines Overdue */}
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4.5 shadow-sm flex flex-col justify-between gap-1.5 text-left">
                <span className="text-[9px] font-black text-red-500 uppercase tracking-wider">
                  Total Fines Overdue
                </span>
                <div className="text-lg font-serif font-extrabold text-red-600">
                  KSh {stats.overdueFinesTotal}
                </div>
                <p className="text-[9px] text-stone-400 leading-none">Unresolved return penalties</p>
              </div>

              {/* Active Borrows */}
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4.5 shadow-sm flex flex-col justify-between gap-1.5 text-left">
                <span className="text-[9px] font-black text-stone-500 uppercase tracking-wider">
                  Active Borrows
                </span>
                <div className="text-lg font-serif font-extrabold text-stone-800">
                  {stats.activeLoans}
                </div>
                <p className="text-[9px] text-stone-400 leading-none">Currently in hand</p>
              </div>

              {/* Lifetime Borrows */}
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4.5 shadow-sm flex flex-col justify-between gap-1.5 text-left">
                <span className="text-[9px] font-black text-stone-500 uppercase tracking-wider">
                  Lifetime Borrows
                </span>
                <div className="text-lg font-serif font-extrabold text-[#C85A32]">
                  {stats.totalBorrowed}
                </div>
                <p className="text-[9px] text-stone-400 leading-none">Books rented in history</p>
              </div>

              {/* Penalties Remaining */}
              <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4.5 shadow-sm flex flex-col justify-between gap-1.5 text-left">
                <span className="text-[9px] font-black text-stone-500 uppercase tracking-wider">
                  Penalties Remaining
                </span>
                <div className="text-lg font-serif font-extrabold text-stone-800">
                  {stats.remainingPenaltiesCount}
                </div>
                <p className="text-[9px] text-stone-400 leading-none">Unpaid items count</p>
              </div>
            </div>
          </div>

          {/* 4. Checkout M-Pesa Settings */}
          <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 shadow-sm space-y-4">
            <h4 className="font-serif font-bold text-xs text-stone-800 flex items-center gap-2">
              <Phone className="w-4.5 h-4.5 text-[#C85A32]" />
              Checkout Configuration
            </h4>

            <form onSubmit={handleSavePhone} className="space-y-3">
              <div>
                <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
                  M-Pesa Checkout Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 px-3 py-2 bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl font-mono text-xs font-bold text-stone-800 focus:outline-none focus:border-[#C85A32]"
                    placeholder="0712345678"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-[#C85A32] hover:bg-[#B34E29] text-white font-bold text-xs px-4 py-2 rounded-xl active:scale-95 transition-all flex items-center gap-1 shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            </form>

            {isSaved && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 flex items-center gap-2 text-[10px] text-emerald-800 font-semibold animate-fadeIn">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>M-Pesa Number saved successfully!</span>
              </div>
            )}
          </div>

          {/* Appearance — shared with the Admin console, persisted locally */}
          {onToggleDarkMode && (
            <button
              onClick={onToggleDarkMode}
              className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 font-black py-3 px-4 rounded-xl text-xs active:scale-98 transition-all flex items-center justify-between gap-2"
              id="member-dark-mode-toggle"
            >
              <span className="flex items-center gap-2">
                {darkMode ? (
                  <Sun className="w-4 h-4 shrink-0 text-amber-500" />
                ) : (
                  <Moon className="w-4 h-4 shrink-0 text-stone-600" />
                )}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </span>
              <span
                className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${
                  darkMode ? 'bg-[#C85A32]' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
                    darkMode ? 'left-4.5' : 'left-0.5'
                  }`}
                />
              </span>
            </button>
          )}

          {/* 5. Sign Out Button */}
          <button
            onClick={onSignOut}
            className="w-full bg-red-50 border border-red-200 text-red-600 hover:bg-red-100/50 font-black py-3 px-4 rounded-xl text-xs active:scale-98 transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out Account</span>
          </button>

          {/* Switch to Admin link */}
          {onSwitchToAdmin && (
            <div className="flex justify-center pt-2">
              <button
                onClick={onSwitchToAdmin}
                className="text-stone-600 hover:text-[#C85A32] font-semibold text-xs underline decoration-1 underline-offset-4 cursor-pointer transition-colors"
                id="switch-to-admin-link"
              >
                Switch to Admin
              </button>
            </div>
          )}
        </>
      )}

    </div>
  );
}
