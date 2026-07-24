/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell
} from 'recharts';
import { BarChart3, LineChart as LineIcon, DollarSign, Calendar, Filter } from 'lucide-react';
import { isRoleAllowed } from '../../utils/permission';

type TimeRange = 'Daily' | 'Weekly' | 'Monthly';

interface ChartProps {
  role?: string;
  // Real transaction ledger from App.tsx state (shape: id, customerName,
  // bookId, paymentMethod, amount, date). No payment_type category exists
  // on this real data yet, so the "Penalties/Extensions/..." toggles below
  // only filter by method until a richer payments endpoint is wired.
  transactions?: any[];
}

export default function RevenueChart({ role, transactions = [] }: ChartProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer'])) return null;

  // Chart toggle: 'bar' | 'line'
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  // Time range: Daily | Weekly | Monthly
  const [timeRange, setTimeRange] = useState<TimeRange>('Daily');

  // Source filters - default all active
  const [filters, setFilters] = useState<Record<string, boolean>>({
    'M-Pesa': true,
    'Cash': true,
    'Penalties': true,
    'Extensions': true,
    'E-version purchases': true,
    'Damage fees': true,
    'Borrow': true,
    'Refunds': true,
  });

  const handleToggleFilter = (key: string) => {
    setFilters((prev) => {
      const copy = { ...prev };
      copy[key] = !copy[key];
      // Prevent turning everything off
      const hasAny = Object.values(copy).some(v => v);
      return hasAny ? copy : prev;
    });
  };

  const handleSelectAllFilters = () => {
    setFilters({
      'M-Pesa': true,
      'Cash': true,
      'Penalties': true,
      'Extensions': true,
      'E-version purchases': true,
      'Damage fees': true,
      'Borrow': true,
      'Refunds': true,
    });
  };

  const handleClearFilters = () => {
    setFilters({
      'M-Pesa': true,
      'Cash': false,
      'Penalties': false,
      'Extensions': false,
      'E-version purchases': false,
      'Damage fees': false,
      'Borrow': false,
      'Refunds': false,
    });
  };

  // 1. PROCESS AND FILTER DATA
  const processedData = useMemo(() => {
    // Filter payments — real transaction data only has paymentMethod,
    // no payment_type category yet, so type toggles (Penalties,
    // Extensions, etc.) are inert until a richer endpoint is wired.
    const filteredPayments = transactions.filter((t) => {
      if (t.paymentMethod === 'M-Pesa' && !filters['M-Pesa']) return false;
      if (t.paymentMethod === 'Cash' && !filters['Cash']) return false;
      return true;
    });

    // No refunds-specific state exists on the frontend yet.
    const filteredRefunds: any[] = [];

    // Helper to get helper week index from date
    const getWeekNumber = (d: Date) => {
      const onejan = new Date(d.getFullYear(), 0, 1);
      return Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
    };

    // Helper to format ISO date to readable string
    const formatDateKey = (isoStr: string) => {
      const date = new Date(isoStr);
      if (timeRange === 'Daily') {
        // Return date label (e.g., "Jun 24")
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      } else if (timeRange === 'Weekly') {
        // Return week label (e.g., "Wk 26")
        return `Wk ${getWeekNumber(date)}`;
      } else {
        // Return month label (e.g., "June")
        return date.toLocaleDateString('en-US', { month: 'short' });
      }
    };

    // Map to hold aggregated data
    const aggregation: Record<string, { label: string; income: number; refund: number; net: number; timestamp: number }> = {};

    // Seed recent days to ensure continuous axis for daily views
    if (timeRange === 'Daily') {
      for (let i = 12; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        aggregation[key] = {
          label: key,
          income: 0,
          refund: 0,
          net: 0,
          timestamp: d.getTime(),
        };
      }
    } else if (timeRange === 'Weekly') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i * 7);
        const key = `Wk ${getWeekNumber(d)}`;
        aggregation[key] = {
          label: key,
          income: 0,
          refund: 0,
          net: 0,
          timestamp: d.getTime(),
        };
      }
    } else {
      // Monthly seeds for May and June
      const months = ['Apr', 'May', 'Jun', 'Jul'];
      months.forEach((m, idx) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (3 - idx));
        const key = d.toLocaleDateString('en-US', { month: 'short' });
        aggregation[key] = {
          label: key,
          income: 0,
          refund: 0,
          net: 0,
          timestamp: d.getTime(),
        };
      });
    }

    // Populate payments
    filteredPayments.forEach((t) => {
      const key = formatDateKey(t.date);
      if (aggregation[key]) {
        aggregation[key].income += t.amount;
      } else {
        aggregation[key] = {
          label: key,
          income: t.amount,
          refund: 0,
          net: t.amount,
          timestamp: new Date(t.date).getTime(),
        };
      }
    });

    // Populate refunds as negative outflow
    filteredRefunds.forEach((r) => {
      const key = formatDateKey(r.created_at);
      if (aggregation[key]) {
        aggregation[key].refund += r.amount;
      } else {
        aggregation[key] = {
          label: key,
          income: 0,
          refund: r.amount,
          net: -r.amount,
          timestamp: new Date(r.created_at).getTime(),
        };
      }
    });

    // Recalculate Net
    Object.keys(aggregation).forEach((key) => {
      aggregation[key].net = aggregation[key].income - aggregation[key].refund;
    });

    // Convert to sorted array
    return Object.values(aggregation).sort((a, b) => a.timestamp - b.timestamp);
  }, [timeRange, filters, transactions]);

  // Total Summary values for selected combination
  const summary = useMemo(() => {
    const totalIncome = processedData.reduce((acc, curr) => acc + curr.income, 0);
    const totalRefund = processedData.reduce((acc, curr) => acc + curr.refund, 0);
    const netIncome = totalIncome - totalRefund;

    return {
      income: totalIncome,
      refund: totalRefund,
      net: netIncome,
    };
  }, [processedData]);

  const filterKeys = Object.keys(filters);

  return (
    <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 flex flex-col space-y-4 text-left shadow-xs h-full" id="revenue-chart-panel">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-xs font-black text-stone-900 uppercase tracking-wider font-serif flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            LMS Revenue & Financials
          </h3>
          <p className="text-[10px] text-stone-500 font-medium">Income streams and cash flow tracking over time.</p>
        </div>

        {/* Chart View and Time Resolvers */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          {/* Bar / Line toggle */}
          <div className="bg-[#FAF7F2] border border-[#EAE3D5] p-0.5 rounded-lg flex items-center shrink-0">
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded-md transition-all ${chartType === 'bar' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-400 hover:text-stone-600'}`}
              title="Bar Chart"
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded-md transition-all ${chartType === 'line' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-400 hover:text-stone-600'}`}
              title="Line Chart"
            >
              <LineIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Daily / Weekly / Monthly toggle */}
          <div className="bg-[#FAF7F2] border border-[#EAE3D5] p-0.5 rounded-lg flex items-center font-mono text-[9px] font-bold">
            {(['Daily', 'Weekly', 'Monthly'] as TimeRange[]).map((range) => (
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
      </div>

      {/* Summary Figure Display */}
      <div className="grid grid-cols-3 gap-2.5 bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3 text-left">
        <div>
          <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">Total Inflow</span>
          <span className="text-xs font-bold text-stone-800 font-mono">KES {summary.income.toLocaleString()}</span>
        </div>
        <div>
          <span className="text-[8px] font-black text-stone-400 uppercase tracking-widest block leading-none">Total Outflow</span>
          <span className="text-xs font-bold text-red-600 font-mono">-KES {summary.refund.toLocaleString()}</span>
        </div>
        <div className="border-l border-stone-200/60 pl-2.5">
          <span className="text-[8px] font-black uppercase tracking-widest block leading-none text-[#C85A32]">Net Revenue</span>
          <span className={`text-xs font-black font-mono ${summary.net >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            KES {summary.net.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Interactive Multi-Select Filter Pills */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-black uppercase tracking-wider text-stone-400 flex items-center gap-1">
            <Filter className="w-3 h-3 text-[#C85A32]" />
            Source Filters
          </span>
          <div className="flex gap-1.5 text-[8px] font-bold uppercase tracking-wider font-mono">
            <button onClick={handleSelectAllFilters} className="text-[#C85A32] hover:underline">Select All</button>
            <span className="text-stone-300">|</span>
            <button onClick={handleClearFilters} className="text-stone-500 hover:underline">Clear</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterKeys.map((key) => {
            const isActive = filters[key];
            const isRefund = key === 'Refunds';
            const isMethod = key === 'M-Pesa' || key === 'Cash';

            let activeClass = 'bg-[#C85A32] text-white border-[#C85A32]';
            if (isRefund) activeClass = 'bg-rose-600 text-white border-rose-600';
            else if (isMethod) activeClass = 'bg-zinc-800 text-white border-zinc-800';

            return (
              <button
                key={key}
                onClick={() => handleToggleFilter(key)}
                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all ${
                  isActive
                    ? activeClass
                    : 'bg-white text-stone-400 border-stone-200 hover:border-stone-400'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart
              data={processedData}
              margin={{ top: 10, right: 5, left: -25, bottom: 0 }}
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
                  const numVal = typeof value === 'number' ? value : 0;
                  if (name === 'Inflow') return [`KES ${numVal}`, 'Income'];
                  if (name === 'Outflow') return [`KES ${numVal}`, 'Refund Outflow'];
                  return [`KES ${numVal}`, name];
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={20}
                iconSize={8}
                iconType="circle"
                wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase' }}
              />
              <ReferenceLine y={0} stroke="#78716c" strokeWidth={1} />
              <Bar dataKey="income" name="Inflow" fill="#10b981" radius={[4, 4, 0, 0]} barSize={16} />
              {filters['Refunds'] && (
                <Bar dataKey="refund" name="Outflow" fill="#ef4444" radius={[0, 0, 4, 4]} barSize={16} />
              )}
            </BarChart>
          ) : (
            <LineChart
              data={processedData}
              margin={{ top: 10, right: 5, left: -25, bottom: 0 }}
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
                  const numVal = typeof value === 'number' ? value : 0;
                  if (name === 'Inflow') return [`KES ${numVal}`, 'Income'];
                  if (name === 'Outflow') return [`KES ${numVal}`, 'Refund Outflow'];
                  if (name === 'Net') return [`KES ${numVal}`, 'Net Inflow'];
                  return [`KES ${numVal}`, name];
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={20}
                iconSize={8}
                iconType="circle"
                wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase' }}
              />
              <ReferenceLine y={0} stroke="#78716c" strokeWidth={1} />
              <Line type="monotone" dataKey="income" name="Inflow" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              {filters['Refunds'] && (
                <Line type="monotone" dataKey="refund" name="Outflow" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              )}
              <Line type="monotone" dataKey="net" name="Net" stroke="#C85A32" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
