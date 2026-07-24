/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { Loan } from '../../types';
import { TrendingUp, Calendar, BookOpen, Smartphone } from 'lucide-react';
import { isRoleAllowed } from '../../utils/permission';

type TimeRange = 'Daily' | 'Weekly' | 'Monthly';

interface ChartProps {
  role?: string;
  loans?: Loan[];
}

export default function BorrowTrendsChart({ role, loans = [] }: ChartProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager'])) return null;

  const [timeRange, setTimeRange] = useState<TimeRange>('Daily');

  // AGGREGATE DATA BASED ON TIME RESOLUTION
  const trendData = useMemo(() => {
    // Helper to get week index from date
    const getWeekNumber = (d: Date) => {
      const onejan = new Date(d.getFullYear(), 0, 1);
      return Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
    };

    // Formatter
    const formatDateKey = (isoStr: string) => {
      const date = new Date(isoStr);
      if (timeRange === 'Daily') {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      } else if (timeRange === 'Weekly') {
        return `Wk ${getWeekNumber(date)}`;
      } else {
        return date.toLocaleDateString('en-US', { month: 'short' });
      }
    };

    const aggregation: Record<string, { label: string; physical: number; digital: number; timestamp: number }> = {};

    // Seed data structure
    if (timeRange === 'Daily') {
      // Seed last 10 days
      for (let i = 9; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        aggregation[key] = {
          label: key,
          physical: 0,
          digital: 0,
          timestamp: d.getTime(),
        };
      }
    } else if (timeRange === 'Weekly') {
      // Seed last 5 weeks
      for (let i = 4; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i * 7);
        const key = `Wk ${getWeekNumber(d)}`;
        aggregation[key] = {
          label: key,
          physical: 0,
          digital: 0,
          timestamp: d.getTime(),
        };
      }
    } else {
      // Seed last 3 months
      const months = ['Apr', 'May', 'Jun', 'Jul'];
      months.forEach((m, idx) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (3 - idx));
        const key = d.toLocaleDateString('en-US', { month: 'short' });
        aggregation[key] = {
          label: key,
          physical: 0,
          digital: 0,
          timestamp: d.getTime(),
        };
      });
    }

    // Populate data
    loans.forEach((l) => {
      const key = formatDateKey(l.borrowedDate);
      if (aggregation[key]) {
        if (l.isDigital) {
          aggregation[key].digital += 1;
        } else {
          aggregation[key].physical += 1;
        }
      }
    });

    return Object.values(aggregation).sort((a, b) => a.timestamp - b.timestamp);
  }, [timeRange, loans]);

  // Aggregate totals
  const totals = useMemo(() => {
    let physicalTotal = 0;
    let digitalTotal = 0;
    trendData.forEach((item) => {
      physicalTotal += item.physical;
      digitalTotal += item.digital;
    });
    return {
      physical: physicalTotal,
      digital: digitalTotal,
      grandTotal: physicalTotal + digitalTotal,
    };
  }, [trendData]);

  return (
    <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 flex flex-col space-y-4 text-left shadow-xs h-full" id="borrow-trends-chart-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-xs font-black text-stone-900 uppercase tracking-wider font-serif flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            Lending Distribution & Demand Trends
          </h3>
          <p className="text-[10px] text-stone-500 font-medium">Lending demand volume comparing physical vs digital formats.</p>
        </div>

        {/* Time range toggle */}
        <div className="bg-[#FAF7F2] border border-[#EAE3D5] p-0.5 rounded-lg flex items-center self-start sm:self-auto font-mono text-[9px] font-bold">
          {(['Daily', 'Weekly', 'Monthly'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-2.5 py-1 rounded-md transition-all ${timeRange === range ? 'bg-[#C85A32] text-white shadow-xs' : 'text-stone-500 hover:text-stone-800'}`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Summary widgets */}
      <div className="grid grid-cols-3 gap-2 bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-amber-100 text-amber-700 flex items-center justify-center">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[7.5px] font-black text-stone-400 uppercase tracking-widest block leading-none">Physical</span>
            <span className="text-xs font-black text-stone-800 font-mono">{totals.physical} books</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-100 text-blue-700 flex items-center justify-center">
            <Smartphone className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[7.5px] font-black text-stone-400 uppercase tracking-widest block leading-none">E-Version</span>
            <span className="text-xs font-black text-stone-800 font-mono">{totals.digital} views</span>
          </div>
        </div>
        <div className="border-l border-stone-200/60 pl-2">
          <span className="text-[7.5px] font-black text-[#C85A32] uppercase tracking-widest block leading-none">Total Circulation</span>
          <span className="text-xs font-black text-stone-800 font-mono">{totals.grandTotal} borrowings</span>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={trendData}
            margin={{ top: 10, right: 10, left: -30, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE3D5" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 9, fill: '#6b7280', fontWeight: 'bold', fontFamily: 'monospace' }}
              axisLine={{ stroke: '#EAE3D5' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 9, fill: '#6b7280', fontWeight: 'bold', fontFamily: 'monospace' }}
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
              formatter={(value: any, name: string) => {
                if (name === 'physical') return [`${value} books`, 'Physical Borrows'];
                if (name === 'digital') return [`${value} access sessions`, 'E-Version Access'];
                return [value, name];
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={20}
              iconSize={8}
              iconType="circle"
              wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase' }}
            />
            <Line
              type="monotone"
              dataKey="physical"
              name="physical"
              stroke="#d97706" // Amber-600
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="digital"
              name="digital"
              stroke="#2563eb" // Blue-600
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
