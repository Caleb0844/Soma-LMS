/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  SlidersHorizontal, 
  ChevronUp, 
  ChevronDown, 
  Filter, 
  History, 
  Receipt,
  UserCheck
} from 'lucide-react';

export interface AuditLog {
  id: string;
  action: 'Account Created' | 'Account Deactivated' | 'Account Deleted' | 'Price Changed' | 'Discount Assigned' | 'Book Added' | 'Book Confirmed' | 'Penalty Cleared' | 'Other';
  performedBy: string;
  target: string;
  timestamp: string;
}

interface RecordsPanelProps {
  transactions: any[];
  auditLogs: AuditLog[];
}

export default function RecordsPanel({ transactions = [], auditLogs = [] }: RecordsPanelProps) {
  const [activeTab, setActiveTab] = useState<'transactions' | 'audit'>('transactions');

  // Transactions States
  const [txPaymentMethodFilter, setTxPaymentMethodFilter] = useState<string>('All');
  const [txSearchQuery, setTxSearchQuery] = useState<string>('');
  const [txFromDate, setTxFromDate] = useState<string>('');
  const [txToDate, setTxToDate] = useState<string>('');
  const [txSortBy, setTxSortBy] = useState<string>('date-desc');

  // Audit Log States
  const [auditActionFilter, setAuditActionFilter] = useState<string>('All');
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>('');
  const [auditFromDate, setAuditFromDate] = useState<string>('');
  const [auditToDate, setAuditToDate] = useState<string>('');
  const [auditSortBy, setAuditSortBy] = useState<string>('date-desc');

  // 1. FILTER & SORT TRANSACTIONS
  const processedTransactions = useMemo(() => {
    let filtered = transactions.filter((tx) => {
      // Payment Method Filter
      if (txPaymentMethodFilter !== 'All' && tx.paymentMethod !== txPaymentMethodFilter) {
        return false;
      }
      // Text Search
      if (txSearchQuery.trim()) {
        const q = txSearchQuery.toLowerCase();
        if (
          !tx.id.toLowerCase().includes(q) &&
          !tx.customerName.toLowerCase().includes(q) &&
          !tx.bookId.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      // Date Range Filter
      if (txFromDate || txToDate) {
        const txDate = new Date(tx.date);
        if (txFromDate) {
          const from = new Date(txFromDate);
          from.setHours(0, 0, 0, 0);
          if (txDate < from) return false;
        }
        if (txToDate) {
          const to = new Date(txToDate);
          to.setHours(23, 59, 59, 999);
          if (txDate > to) return false;
        }
      }
      return true;
    });

    // Sorting
    return [...filtered].sort((a, b) => {
      if (txSortBy === 'amount-desc') {
        return b.amount - a.amount;
      } else if (txSortBy === 'amount-asc') {
        return a.amount - b.amount;
      } else if (txSortBy === 'date-desc') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      } else if (txSortBy === 'date-asc') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (txSortBy === 'method') {
        return a.paymentMethod.localeCompare(b.paymentMethod);
      }
      return 0;
    });
  }, [transactions, txPaymentMethodFilter, txSearchQuery, txFromDate, txToDate, txSortBy]);

  const txTotalAmount = useMemo(() => {
    return processedTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  }, [processedTransactions]);

  // 2. FILTER AUDIT LOGS
  const processedAuditLogs = useMemo(() => {
    let filtered = auditLogs.filter((log) => {
      // Action Type Filter
      if (auditActionFilter !== 'All' && log.action !== auditActionFilter) {
        return false;
      }
      // Text Search
      if (auditSearchQuery.trim()) {
        const q = auditSearchQuery.toLowerCase();
        if (
          !log.id.toLowerCase().includes(q) &&
          !log.performedBy.toLowerCase().includes(q) &&
          !log.target.toLowerCase().includes(q) &&
          !log.action.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      // Date Range Filter
      if (auditFromDate || auditToDate) {
        const logDate = new Date(log.timestamp);
        if (auditFromDate) {
          const from = new Date(auditFromDate);
          from.setHours(0, 0, 0, 0);
          if (logDate < from) return false;
        }
        if (auditToDate) {
          const to = new Date(auditToDate);
          to.setHours(23, 59, 59, 999);
          if (logDate > to) return false;
        }
      }
      return true;
    });

    // Sorting
    return [...filtered].sort((a, b) => {
      if (auditSortBy === 'date-desc') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      } else if (auditSortBy === 'date-asc') {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      } else if (auditSortBy === 'action') {
        return a.action.localeCompare(b.action);
      }
      return 0;
    });
  }, [auditLogs, auditActionFilter, auditSearchQuery, auditFromDate, auditToDate, auditSortBy]);

  return (
    <div id="records-panel-container" className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm text-left">
      {/* Panel Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-stone-100 pb-4 mb-5 gap-4">
        <div>
          <h3 className="text-lg font-serif font-black text-stone-900 tracking-tight flex items-center gap-2">
            <span>Unified Audit & Systems Records</span>
          </h3>
          <p className="text-xs text-stone-500">Read-only historical logs of financial transactions and system admin operations.</p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-[#FAF7F2] p-1 rounded-xl border border-[#EAE3D5]">
          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'transactions'
                ? 'bg-white text-[#C85A32] shadow-sm'
                : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Transactions Ledger</span>
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'audit'
                ? 'bg-white text-[#C85A32] shadow-sm'
                : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Systems Audit Log</span>
          </button>
        </div>
      </div>

      {/* TAB 1: TRANSACTIONS */}
      {activeTab === 'transactions' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Running Total & Live Count Stats */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2] p-4 rounded-2xl border border-[#EAE3D5] shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-xs font-serif font-black text-stone-700">Ledger Metrics:</span>
              <span className="text-xs text-stone-500 font-mono">({processedTransactions.length} records shown)</span>
            </div>
            <div className="bg-emerald-50 text-emerald-800 font-mono text-xs font-black px-4 py-2 rounded-xl border border-emerald-100 flex items-center gap-1.5 shadow-sm">
              <span>RUNNING TOTAL:</span>
              <span className="text-sm">KSh {txTotalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2] p-3 rounded-2xl border border-[#EAE3D5]/60">
            <div className="flex flex-wrap items-center gap-3">
              {/* Payment Method Filter */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Method:</span>
                <select
                  value={txPaymentMethodFilter}
                  onChange={(e) => setTxPaymentMethodFilter(e.target.value)}
                  className="bg-white border border-[#EAE3D5] text-xs font-bold text-stone-700 rounded-lg px-2 py-1.5 focus:outline-none focus:border-[#C85A32]"
                >
                  <option value="All">All Methods</option>
                  <option value="Cash">Cash</option>
                  <option value="Mobile Money">Mobile Money</option>
                  <option value="Card">Card</option>
                </select>
              </div>

              {/* Date Range Inputs */}
              <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-[#EAE3D5]">
                <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider">From:</span>
                <input
                  type="date"
                  value={txFromDate}
                  onChange={(e) => setTxFromDate(e.target.value)}
                  className="bg-transparent border-none text-[11px] font-bold text-stone-700 focus:outline-none cursor-pointer"
                />
                <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider ml-1">To:</span>
                <input
                  type="date"
                  value={txToDate}
                  onChange={(e) => setTxToDate(e.target.value)}
                  className="bg-transparent border-none text-[11px] font-bold text-stone-700 focus:outline-none cursor-pointer"
                />
              </div>

              {/* Date & Amount Sorting */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Sort:</span>
                <select
                  value={txSortBy}
                  onChange={(e) => setTxSortBy(e.target.value)}
                  className="bg-white border border-[#EAE3D5] text-xs font-bold text-stone-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#C85A32] cursor-pointer"
                >
                  <option value="date-desc">Date (Newest First)</option>
                  <option value="date-asc">Date (Oldest First)</option>
                  <option value="amount-desc">Amount (High to Low)</option>
                  <option value="amount-asc">Amount (Low to High)</option>
                  <option value="method">Payment Method</option>
                </select>
              </div>
            </div>

            {/* Live Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search Tx ID, customer or book..."
                value={txSearchQuery}
                onChange={(e) => setTxSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white border border-[#EAE3D5] rounded-xl text-xs font-semibold focus:outline-none focus:border-[#C85A32] w-full"
              />
            </div>
          </div>

          {/* Transactions Table */}
          <div className="border border-[#EAE3D5] rounded-2xl overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-medium">
                <thead className="bg-[#FAF7F2] border-b border-[#EAE3D5]">
                  <tr className="text-stone-500 uppercase tracking-wider text-[9px] font-bold">
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Customer Name</th>
                    <th className="px-4 py-3">Book ID</th>
                    <th className="px-4 py-3">Payment Method</th>
                    <th className="px-4 py-3">Date Processed</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {processedTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-stone-400 italic">
                        No transactions match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    processedTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-stone-500 font-medium">{tx.id}</td>
                        <td className="px-4 py-3 font-bold text-stone-800">{tx.customerName}</td>
                        <td className="px-4 py-3 font-mono font-bold text-[#C85A32]">{tx.bookId}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            tx.paymentMethod === 'Cash'
                              ? 'bg-amber-50 text-amber-700 border border-amber-100'
                              : tx.paymentMethod === 'Mobile Money'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-blue-50 text-blue-700 border border-blue-100'
                          }`}>
                            {tx.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-400 font-mono text-[11px]">
                          {new Date(tx.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}{' '}
                          {new Date(tx.date).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="px-4 py-3 text-right font-black text-stone-900">
                          KSh {tx.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2] p-3 rounded-2xl border border-[#EAE3D5]/60">
            <div className="flex flex-wrap items-center gap-3">
              {/* Action Filter */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Action Type:</span>
                <select
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="bg-white border border-[#EAE3D5] text-xs font-bold text-stone-700 rounded-lg px-2 py-1.5 focus:outline-none focus:border-[#C85A32]"
                >
                  <option value="All">All Actions</option>
                  <option value="Account Created">Account Created</option>
                  <option value="Account Deactivated">Account Deactivated</option>
                  <option value="Account Deleted">Account Deleted</option>
                  <option value="Price Changed">Price Changed</option>
                  <option value="Discount Assigned">Discount Assigned</option>
                  <option value="Book Added">Book Added</option>
                  <option value="Book Confirmed">Book Confirmed</option>
                  <option value="Penalty Cleared">Penalty Cleared</option>
                </select>
              </div>

              {/* Date Range Inputs */}
              <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-[#EAE3D5]">
                <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider">From:</span>
                <input
                  type="date"
                  value={auditFromDate}
                  onChange={(e) => setAuditFromDate(e.target.value)}
                  className="bg-transparent border-none text-[11px] font-bold text-stone-700 focus:outline-none cursor-pointer"
                />
                <span className="text-[9px] font-bold text-stone-400 uppercase tracking-wider ml-1">To:</span>
                <input
                  type="date"
                  value={auditToDate}
                  onChange={(e) => setAuditToDate(e.target.value)}
                  className="bg-transparent border-none text-[11px] font-bold text-stone-700 focus:outline-none cursor-pointer"
                />
              </div>

              {/* Sorting Options */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Sort:</span>
                <select
                  value={auditSortBy}
                  onChange={(e) => setAuditSortBy(e.target.value)}
                  className="bg-white border border-[#EAE3D5] text-xs font-bold text-stone-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#C85A32] cursor-pointer"
                >
                  <option value="date-desc">Date (Newest First)</option>
                  <option value="date-asc">Date (Oldest First)</option>
                  <option value="action">Action Type</option>
                </select>
              </div>
            </div>

            {/* Live Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search operators, targets, or details..."
                value={auditSearchQuery}
                onChange={(e) => setAuditSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white border border-[#EAE3D5] rounded-xl text-xs font-semibold focus:outline-none focus:border-[#C85A32] w-full"
              />
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="border border-[#EAE3D5] rounded-2xl overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-medium">
                <thead className="bg-[#FAF7F2] border-b border-[#EAE3D5]">
                  <tr className="text-stone-500 uppercase tracking-wider text-[9px] font-bold">
                    <th className="px-4 py-3">Log ID</th>
                    <th className="px-4 py-3">Action Performed</th>
                    <th className="px-4 py-3">Performed By</th>
                    <th className="px-4 py-3">Target Reference</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {processedAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-stone-400 italic">
                        No audit events match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    processedAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-stone-500 font-medium">{log.id}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${
                            log.action === 'Account Created'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : log.action === 'Account Deactivated'
                              ? 'bg-rose-50 text-rose-700 border-rose-100'
                              : log.action === 'Account Deleted'
                              ? 'bg-stone-100 text-stone-700 border-stone-200'
                              : log.action === 'Price Changed'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-100'
                              : log.action === 'Discount Assigned'
                              ? 'bg-purple-50 text-purple-700 border-purple-100'
                              : log.action === 'Book Added'
                              ? 'bg-blue-50 text-blue-700 border-blue-100'
                              : log.action === 'Book Confirmed'
                              ? 'bg-teal-50 text-teal-700 border-teal-100'
                              : log.action === 'Penalty Cleared'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : 'bg-stone-50 text-stone-600 border-stone-100'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-800">{log.performedBy}</td>
                        <td className="px-4 py-3 font-mono text-[#C85A32] font-semibold text-[10px]">
                          {log.target}
                        </td>
                        <td className="px-4 py-3 text-stone-400 font-mono text-[11px]">
                          {new Date(log.timestamp).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}{' '}
                          {new Date(log.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
