/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  Cell
} from 'recharts';
import { getAugmentedBooks } from './dashboardData';
import { BookOpen, Calendar, HelpCircle, X, Check, Book } from 'lucide-react';
import { Book as AppBook, Loan } from '../../types';
import { isRoleAllowed } from '../../utils/permission';

interface MostBorrowedBooksChartProps {
  books?: AppBook[];
  loans?: Loan[];
  role?: string;
}

export default function MostBorrowedBooksChart({ books = [], loans = [], role }: MostBorrowedBooksChartProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager'])) return null;

  const [timeRange, setTimeRange] = useState<'Daily' | 'Weekly' | 'Monthly'>('Monthly');
  const [topLimit, setTopLimit] = useState<number>(10);
  const [selectedBookDetail, setSelectedBookDetail] = useState<{
    title: string;
    author: string;
    genre: string;
    physical: number;
    ebook: number;
    borrows: number;
    borrowedCount: number;
    availableCopies: number;
  } | null>(null);

  // 1. FILTER BORROW RECORDS BY SELECTED TIME RANGE
  const chartData = useMemo(() => {
    const now = Date.now();
    let daysToInclude = 30; // Monthly

    if (timeRange === 'Daily') {
      daysToInclude = 3;
    } else if (timeRange === 'Weekly') {
      daysToInclude = 7;
    }

    const cutoffTime = now - daysToInclude * 24 * 3600 * 1000;

    // Count physical vs ebook borrows per book title
    const borrowCounts: Record<string, { bookId: string; title: string; physical: number; ebook: number }> = {};

    loans.forEach((l) => {
      const recordTime = new Date(l.borrowedDate).getTime();
      if (recordTime >= cutoffTime) {
        if (!borrowCounts[l.bookTitle]) {
          borrowCounts[l.bookTitle] = {
            bookId: l.bookId,
            title: l.bookTitle,
            physical: 0,
            ebook: 0,
          };
        }
        if (!l.isDigital) {
          borrowCounts[l.bookTitle].physical += 1;
        } else {
          borrowCounts[l.bookTitle].ebook += 1;
        }
      }
    });

    // Convert to list & sort descending
    const sortedList = Object.values(borrowCounts)
      .map((item) => ({
        bookId: item.bookId,
        title: item.title,
        physical: item.physical,
        ebook: item.ebook,
        borrows: item.physical + item.ebook,
      }))
      .sort((a, b) => b.borrows - a.borrows)
      .slice(0, topLimit);

    return sortedList;
  }, [timeRange, topLimit, loans, books]);

  // Handle bar clicks to display popup details
  const handleBarClick = (data: any) => {
    if (!data) return;
    
    // Find the book in global catalog to get available copies and current borrow counts
    const augmentedCatalog = getAugmentedBooks(books, loans);
    const bk = augmentedCatalog.find((b) => b.title === data.title || b.id === data.bookId);

    setSelectedBookDetail({
      title: data.title,
      author: bk?.author || 'Unknown Author',
      genre: bk?.genre || 'General',
      physical: data.physical || 0,
      ebook: data.ebook || 0,
      borrows: data.borrows,
      borrowedCount: bk?.borrowedCount ?? 2,
      availableCopies: bk?.availableCopies ?? 6,
    });
  };

  return (
    <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 flex flex-col space-y-4 text-left shadow-xs h-full relative" id="most-borrowed-chart-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-xs font-black text-stone-900 uppercase tracking-wider font-serif flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-amber-600" />
            Top {topLimit} Most Borrowed Books
          </h3>
          <p className="text-[10px] text-stone-500 font-medium">Lending demand volume per book title (stacked by borrow channel).</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {/* Limit selector */}
          <select
            value={topLimit}
            onChange={(e) => {
              setTopLimit(Number(e.target.value));
              setSelectedBookDetail(null);
            }}
            className="px-2 py-1 text-[9px] font-bold bg-[#FAF7F2] border border-[#EAE3D5] rounded-lg focus:outline-[#C85A32] text-stone-700"
          >
            <option value={5}>Top 5</option>
            <option value={10}>Top 10</option>
            <option value={20}>Top 20</option>
            <option value={50}>Top 50</option>
          </select>

          {/* Time range toggle */}
          <div className="bg-[#FAF7F2] border border-[#EAE3D5] p-0.5 rounded-lg flex items-center font-mono text-[9px] font-bold">
            {(['Daily', 'Weekly', 'Monthly'] as const).map((range) => (
              <button
                key={range}
                onClick={() => {
                  setTimeRange(range);
                  setSelectedBookDetail(null); // Reset detail popup
                }}
                className={`px-2.5 py-1 rounded-md transition-all ${timeRange === range ? 'bg-[#C85A32] text-white shadow-xs' : 'text-stone-500 hover:text-stone-800'}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Popover Card overlay for selected bar details */}
      {selectedBookDetail && (
        <div className="bg-amber-50/95 border border-amber-200/80 rounded-xl p-3 text-xs shadow-md animate-fadeIn relative flex flex-col space-y-2">
          <button
            onClick={() => setSelectedBookDetail(null)}
            className="absolute top-2 right-2 p-1 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <div className="pr-6">
            <span className="text-[8px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded mb-1 inline-block">
              {selectedBookDetail.genre}
            </span>
            <h4 className="font-serif font-black text-stone-900 leading-tight pr-2">
              {selectedBookDetail.title}
            </h4>
            <p className="text-[10px] text-stone-500 font-bold">by {selectedBookDetail.author}</p>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-amber-200/50 text-left">
            <div>
              <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">Total Borrows</span>
              <span className="text-[10px] font-extrabold text-stone-800 font-mono">{selectedBookDetail.borrows} total</span>
            </div>
            <div>
              <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">Physical</span>
              <span className="text-[10px] font-extrabold text-[#C85A32] font-mono">{selectedBookDetail.physical} times</span>
            </div>
            <div>
              <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">E-Book</span>
              <span className="text-[10px] font-extrabold text-[#3B82F6] font-mono">{selectedBookDetail.ebook} times</span>
            </div>
            <div>
              <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">Active Loans</span>
              <span className="text-[10px] font-extrabold text-stone-600 font-mono">{selectedBookDetail.borrowedCount} out</span>
            </div>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="h-64 w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-stone-400 italic text-[11px] space-y-1">
            <HelpCircle className="w-6 h-6 text-stone-300" />
            <span>No borrowing data found for the selected range.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: -25, bottom: 5 }}
              onClick={(e) => {
                const event = e as any;
                if (event && event.activePayload && event.activePayload.length > 0) {
                  handleBarClick(event.activePayload[0].payload);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EAE3D5" />
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="title"
                width={80}
                tickFormatter={(t) => (t.length > 15 ? t.slice(0, 13) + '...' : t)}
                tick={{ fontSize: 9, fill: '#4b5563', fontWeight: 'bold' }}
                axisLine={{ stroke: '#EAE3D5' }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #EAE3D5',
                  borderRadius: '12px',
                  fontSize: '11px',
                  textAlign: 'left',
                }}
                formatter={(value: any, name: any) => [`${value} Borrows`, name === 'physical' ? 'Physical' : 'E-Book']}
              />
              <Bar
                dataKey="physical"
                stackId="a"
                fill="#C85A32"
                name="physical"
                barSize={12}
                cursor="pointer"
                isAnimationActive={false}
              />
              <Bar
                dataKey="ebook"
                stackId="a"
                fill="#3B82F6"
                name="ebook"
                radius={[0, 4, 4, 0]}
                barSize={12}
                cursor="pointer"
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="borrows"
                  position="right"
                  offset={5}
                  style={{ fontSize: '9px', fontWeight: 'bold', fill: '#44403c', fontFamily: 'monospace' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend below chart */}
      <div className="flex justify-center gap-4 text-[10px] font-black uppercase tracking-wider border-t border-stone-100 pt-3">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#C85A32] block"></span>
          <span className="text-stone-600">Physical Borrows</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#3B82F6] block"></span>
          <span className="text-stone-600">E-Book Borrows</span>
        </div>
      </div>

      <p className="text-[8px] text-center text-stone-400 italic font-medium leading-none">
        Tip: Tap on any bar to inspect exact stock and current catalog circulation specs.
      </p>
    </div>
  );
}
