import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, TrendingDown, Package, 
  IndianRupee, ArrowUpRight, ArrowDownLeft,
  Loader2, RefreshCcw, AlertTriangle
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Pie } from 'react-chartjs-2';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const cn = (...inputs) => twMerge(clsx(inputs));

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, chartsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/analytics/stats'),
        axios.get('http://localhost:5000/api/analytics/charts')
      ]);
      setStats(statsRes.data);
      setChartData(chartsRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary-600" />
        <p className="text-slate-500 font-bold animate-pulse">Analyzing business data...</p>
      </div>
    );
  }

  // Process Dates for unified labels
  let labels = [];
  let salesValues = [];
  let purchaseValues = [];

  if (chartData) {
    const datesSet = new Set([
      ...(chartData.sales?.map(s => s.day) || []),
      ...(chartData.purchases?.map(p => p.day) || [])
    ]);
    labels = Array.from(datesSet).sort();

    salesValues = labels.map(day => {
      const match = chartData.sales?.find(s => s.day === day);
      return match ? match.total : 0;
    });

    purchaseValues = labels.map(day => {
      const match = chartData.purchases?.find(p => p.day === day);
      return match ? match.total : 0;
    });
  }

  const lineChartData = {
    labels: labels.length > 0 ? labels : ['No Data'],
    datasets: [
      {
        label: 'Sales Revenue',
        data: labels.length > 0 ? salesValues : [0],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Purchase Cost',
        data: labels.length > 0 ? purchaseValues : [0],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  const pieChartData = {
    labels: stats?.categories?.map(c => c.category) || [],
    datasets: [
      {
        data: stats?.categories?.map(c => c.count) || [],
        backgroundColor: ['#3b82f6', '#8b5cf6', '#f59e0b'],
        borderWidth: 0,
      }
    ]
  };

  return (
    <div className="relative w-full h-full">
      <div className="space-y-10 animate-fade-in-up pb-12">
        {/* Header */}
        <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight font-display">
            Command <span className="text-primary-400">Center</span>
          </h1>
          <p className="text-slate-400 mt-2 font-medium">Global system status & neural business metrics</p>
        </div>
        <button 
          onClick={fetchData}
          className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all text-primary-400 shadow-xl backdrop-blur-md active:scale-95 group"
        >
          <RefreshCcw className="w-6 h-6 group-hover:rotate-180 transition-transform duration-700" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="glass-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group hover:-translate-y-2 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-600 rounded-2xl flex items-center justify-center text-obsidian-950 shadow-lg shadow-primary-500/30 group-hover:rotate-6 transition-transform">
              <TrendingUp className="w-7 h-7" />
            </div>
            <span className="text-[10px] font-black text-primary-400 bg-primary-500/10 px-3 py-1.5 rounded-full uppercase tracking-widest border border-primary-500/20">Sales</span>
          </div>
          <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Total Sales</p>
          <p className="text-2xl font-black text-white tracking-tighter">₹{stats?.totalSales?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>

        <div className="glass-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group hover:-translate-y-2 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 group-hover:rotate-6 transition-transform">
              <TrendingDown className="w-7 h-7" />
            </div>
            <span className="text-[10px] font-black text-indigo-400 bg-indigo-500/10 px-3 py-1.5 rounded-full uppercase tracking-widest border border-indigo-500/20">Purchases</span>
          </div>
          <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Total Purchases</p>
          <p className="text-2xl font-black text-white tracking-tighter">₹{stats?.totalPurchases?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>

        <div className="glass-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group hover:-translate-y-2 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="w-14 h-14 bg-gradient-to-br from-teal-400 to-teal-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-teal-500/30 group-hover:rotate-6 transition-transform">
              <IndianRupee className="w-7 h-7" />
            </div>
            <span className="text-[10px] font-black text-teal-400 bg-teal-500/10 px-3 py-1.5 rounded-full uppercase tracking-widest border border-teal-500/20">Profit</span>
          </div>
          <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Net Profit</p>
          <p className={cn(
            "text-2xl font-black tracking-tighter",
            stats?.netProfit >= 0 ? "text-primary-400" : "text-red-400"
          )}>
            ₹{stats?.netProfit?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="glass-dark p-8 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group hover:-translate-y-2 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center text-obsidian-950 shadow-lg shadow-amber-500/30 group-hover:rotate-6 transition-transform">
              <Package className="w-7 h-7" />
            </div>
            <span className="text-[10px] font-black text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full uppercase tracking-widest border border-amber-500/20">Stock</span>
          </div>
          <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Total Stock</p>
          <p className="text-2xl font-black text-white tracking-tighter">{stats?.totalStockCount} Units</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 glass-dark p-10 rounded-[40px] border border-white/5 shadow-2xl relative overflow-hidden group">
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-primary-500/5 blur-[100px] rounded-full" />
          <div className="flex items-center justify-between mb-12 relative z-10">
            <div>
              <h1 className="text-2xl font-black text-white font-display uppercase tracking-tight">Market Velocity Arc</h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-1">Rolling Financial Trajectory</p>
            </div>
            <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-[0.2em]">
              <span className="flex items-center gap-2 group-hover:scale-110 transition-transform">
                <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" /> <span className="text-emerald-400">Inflow</span>
              </span>
              <span className="flex items-center gap-2 group-hover:scale-110 transition-transform">
                <div className="w-3 h-3 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" /> <span className="text-indigo-400">Drain</span>
              </span>
            </div>
          </div>
          <div className="h-[360px] relative z-10">
            <Line 
              data={lineChartData} 
              options={{ 
                maintainAspectRatio: false, 
                plugins: { 
                  legend: { display: false },
                  tooltip: {
                    backgroundColor: '#0f172a',
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    padding: 12,
                    borderRadius: 12,
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1
                  }
                },
                scales: {
                  y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#64748b', font: { weight: 'bold' } } },
                  x: { grid: { display: false }, ticks: { color: '#64748b', font: { weight: 'bold' } } }
                }
              }} 
            />
          </div>
        </div>

        <div className="glass-dark p-10 rounded-[40px] border border-white/5 shadow-2xl relative overflow-hidden group">
          <h3 className="text-2xl font-black text-white mb-10 font-display uppercase tracking-tight">Entity Weights</h3>
          <div className="h-[280px] flex items-center justify-center relative">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Total Index</span>
              <span className="text-3xl font-black text-white">{stats?.totalStockCount}</span>
            </div>
            <Pie 
              data={{
                ...pieChartData,
                datasets: [{
                  ...pieChartData.datasets[0],
                  backgroundColor: ['#22d3ee', '#818cf8', '#fbbf24', '#f472b6'],
                  borderColor: 'transparent',
                }]
              }} 
              options={{ maintainAspectRatio: false, plugins: { legend: { display: false } }, cutout: '75%' }} 
            />
          </div>
          <div className="mt-12 space-y-5">
            {stats?.categories?.slice(0, 3).map((cat, idx) => (
              <div key={idx} className="flex items-center justify-between group/item">
                <div className="flex items-center gap-4">
                  <div className="w-3 h-3 rounded-full shadow-lg" style={{ backgroundColor: ['#22d3ee', '#818cf8', '#fbbf24', '#f472b6'][idx % 4] }} />
                  <span className="text-sm font-bold text-slate-400 group-hover/item:text-white transition-colors">{cat.category}</span>
                </div>
                <span className="text-xs font-black text-white bg-white/5 px-3 py-1 rounded-xl border border-white/5 tracking-wider">{cat.count} Units</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {stats?.lowStockItems?.length > 0 && (
        <div className="glass-dark p-10 rounded-[40px] border border-red-500/10 shadow-2xl relative overflow-hidden animate-pulse-subtle">
          <div className="absolute inset-0 bg-red-500/5 pointer-events-none" />
          <div className="flex items-center gap-4 mb-10 relative z-10">
            <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-2xl flex items-center justify-center border border-red-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-red-400 font-display uppercase tracking-tight leading-none mb-2">Critical Restock Triggers</h3>
              <p className="text-[10px] font-bold text-red-500/50 uppercase tracking-[0.3em]">Stock levels breaching safety thresholds</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            {stats.lowStockItems.map((item) => (
              <div key={item.id} className="p-6 bg-red-500/5 border border-red-500/10 rounded-2xl flex items-center justify-between group hover:bg-red-500/10 transition-all cursor-crosshair">
                <div>
                  <p className="font-black text-white text-sm tracking-tight group-hover:text-red-400 transition-colors">{item.name}</p>
                  <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mt-1">{item.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-red-500 tracking-tighter">{parseFloat(item.stock_quantity).toFixed(2)}</p>
                  <p className="text-[9px] text-red-500/40 font-black uppercase tracking-widest mt-1">REMAINING</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default Dashboard;
