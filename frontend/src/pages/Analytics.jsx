import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, IndianRupee, Download, ArrowUpRight, ArrowDownLeft, PieChart, BarChart3, LineChart, Package, Truck } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const cn = (...inputs) => twMerge(clsx(inputs));
const RANGE_MAP = { 'This Week': 'week', 'This Month': 'month', 'Yearly': 'year' };

const Analytics = () => {
  const [stats, setStats] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [turnoverData, setTurnoverData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('This Month');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      const rangeParam = RANGE_MAP[timeRange] || 'month';
      try {
        const [statsRes, chartsRes, monthlyRes, turnoverRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/analytics/stats?range=${rangeParam}`),
          axios.get(`http://localhost:5000/api/analytics/charts?range=${rangeParam}`),
          axios.get('http://localhost:5000/api/analytics/monthly'),
          axios.get('http://localhost:5000/api/analytics/turnover'),
        ]);
        setStats({ ...statsRes.data, charts: chartsRes.data });
        setMonthlyData(monthlyRes.data);
        setTurnoverData(turnoverRes.data);
      } catch (err) {
        console.error('Failed to fetch analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [timeRange]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
    </div>
  );

  const datesSet = new Set([
    ...(stats?.charts?.sales?.map(s => s.day) || []),
    ...(stats?.charts?.purchases?.map(p => p.day) || [])
  ]);
  const labels = Array.from(datesSet).sort();
  const salesValues = labels.map(day => stats?.charts?.sales?.find(s => s.day === day)?.total || 0);
  const purchaseValues = labels.map(day => stats?.charts?.purchases?.find(p => p.day === day)?.total || 0);

  const trendData = {
    labels: labels.length > 0 ? labels : ['No Data'],
    datasets: [
      { label: 'Sales', data: labels.length > 0 ? salesValues : [0], borderColor: '#06b6d4', backgroundColor: 'rgba(6,182,212,0.1)', fill: true, tension: 0.4 },
      { label: 'Purchases', data: labels.length > 0 ? purchaseValues : [0], borderColor: '#94a3b8', backgroundColor: 'rgba(148,163,184,0.1)', fill: true, tension: 0.4 }
    ]
  };

  const catNames = stats?.categories?.map(c => c.category) || ['No Data'];
  const catCounts = stats?.categories?.map(c => c.count) || [1];
  const categoryData = {
    labels: catNames,
    datasets: [{ data: catCounts, backgroundColor: ['rgba(6,182,212,0.8)','rgba(20,184,166,0.8)','rgba(14,165,233,0.8)','rgba(139,92,246,0.8)','rgba(236,72,153,0.8)','rgba(245,158,11,0.8)'], borderWidth: 0 }]
  };

  const monthlyLabels = monthlyData.map(r => {
    const [y, m] = r.month.split('-');
    return new Date(y, parseInt(m) - 1).toLocaleString('default', { month: 'short' });
  });
  const monthlyChartData = {
    labels: monthlyLabels.length > 0 ? monthlyLabels : ['No Data'],
    datasets: [{ label: 'Profit Margin %', data: monthlyLabels.length > 0 ? monthlyData.map(r => r.margin) : [0], backgroundColor: 'rgba(6,182,212,0.8)', borderRadius: 8 }]
  };

  const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { display: false } }, x: { grid: { display: false } } } };
  const maxSold = Math.max(...turnoverData.map(t => t.sold_qty), 1);
  const turnoverColors = ['bg-cyan-500','bg-teal-500','bg-sky-500','bg-indigo-500','bg-purple-500','bg-pink-500'];
  const netProfit = stats?.netProfit || 0;
  const totalSales = stats?.totalSales || 0;
  const margin = totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(2) : '0.00';


  return (
    <div className="relative w-full h-full">
      <div className="space-y-10 pb-12 animate-fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight font-display">
            Business <span className="text-primary-400">Reports</span>
          </h1>
          <p className="text-slate-400 mt-2 font-medium">View your sales, purchases, and profit metrics</p>
        </div>
        <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1.5 shadow-xl backdrop-blur-md">
          {Object.keys(RANGE_MAP).map(range => (
            <button key={range} onClick={() => setTimeRange(range)}
              className={cn(
                "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300", 
                timeRange === range 
                  ? "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/30" 
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              )}>
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <MetricCard title="Gross Revenue" value={`₹${(stats?.totalSales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} subtitle={timeRange} isPositive={true} icon={TrendingUp} color="cyan" />
        <MetricCard title="Total Expenses" value={`₹${(stats?.totalPurchases || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} subtitle={timeRange} isPositive={false} icon={TrendingDown} color="slate" />
        <MetricCard title="Extra Charges" value={`₹${(stats?.totalOtherTaxes || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} subtitle="Transport/Labor" isPositive={true} icon={Truck} color="indigo" />
        <MetricCard title="Total Profit" value={`₹${netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} subtitle={timeRange} isPositive={netProfit >= 0} icon={IndianRupee} color="teal" />
        <MetricCard title="Profit %" value={`${margin}%`} subtitle={timeRange} isPositive={netProfit >= 0} icon={BarChart3} color="sky" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 glass-dark p-10 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/5 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-center justify-between mb-10 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary-500/10 text-primary-400 rounded-2xl flex items-center justify-center border border-primary-500/20"><LineChart className="w-6 h-6" /></div>
              <div><h3 className="text-xl font-bold text-white font-display">Sales & Purchases</h3><p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Movement Trend · {timeRange}</p></div>
            </div>
            <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-[0.2em]">
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-primary-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]"></div><span className="text-slate-300">Sales</span></div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-600"></div><span className="text-slate-500">Purchases</span></div>
            </div>
          </div>
          <div className="h-[380px] relative z-10"><Line data={trendData} options={{...chartOptions, plugins: { ...chartOptions.plugins, tooltip: { backgroundColor: '#0f172a', titleFont: { size: 14, weight: 'bold' }, bodyFont: { size: 13 }, padding: 12, borderRadius: 12 } }}} /></div>
        </div>

        <div className="glass-dark p-10 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-12 h-12 bg-teal-500/10 text-teal-400 rounded-2xl flex items-center justify-center border border-teal-500/20"><PieChart className="w-6 h-6" /></div>
            <div><h3 className="text-xl font-bold text-white font-display">Stock by Category</h3><p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Product Mix</p></div>
          </div>
          <div className="h-[250px] flex items-center justify-center relative">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-sm font-bold text-slate-500 uppercase tracking-tighter">Total</span>
              <span className="text-2xl font-black text-white">{catCounts.reduce((a,b)=>a+b, 0)}</span>
            </div>
            <Doughnut data={categoryData} options={{ ...chartOptions, cutout: '82%', plugins: { legend: { display: false } } }} />
          </div>
          <div className="mt-10 space-y-5">
            {catNames.map((cat, i) => (
              <div key={cat} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shadow-lg" style={{ backgroundColor: categoryData.datasets[0].backgroundColor[i % 6], boxShadow: `0 0 10px ${categoryData.datasets[0].backgroundColor[i % 6]}44` }}></div>
                  <span className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors">{cat}</span>
                </div>
                <span className="text-xs font-black text-white bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">{catCounts[i]} Units</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="glass-dark p-10 rounded-[32px] border border-white/5 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-cyan-500/10 text-cyan-400 rounded-2xl flex items-center justify-center border border-cyan-500/20"><BarChart3 className="w-6 h-6" /></div>
            <div><h3 className="text-xl font-bold text-white font-display">Monthly Profit</h3><p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Profit over the last 6 months</p></div>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-slate-500 text-sm italic">Pending financial data...</div>
          ) : (
            <>
              <div className="h-[220px]"><Bar data={monthlyChartData} options={{...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales.y, ticks: { color: '#64748b', font: { weight: 'bold' } } }, x: { ...chartOptions.scales.x, ticks: { color: '#64748b', font: { weight: 'bold' } } } } }} /></div>
              <div className="mt-8 grid grid-cols-3 gap-4">
                {monthlyData.slice(-3).map(r => {
                  const [y, m] = r.month.split('-');
                  const label = new Date(y, parseInt(m) - 1).toLocaleString('default', { month: 'short', year: '2-digit' });
                  return (
                    <div key={r.month} className="text-center p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                      <p className={cn("text-lg font-black tracking-tighter", r.profit >= 0 ? "text-primary-400" : "text-red-400")}>₹{r.profit.toFixed(0)}</p>
                      <p className="text-[10px] font-bold text-slate-500">{r.margin.toFixed(1)}% Profit %</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="glass-dark p-10 rounded-[32px] border border-white/5 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center border border-indigo-500/20"><Package className="w-6 h-6" /></div>
            <div><h3 className="text-xl font-bold text-white font-display">Best Sellers</h3><p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Most popular items in your shop</p></div>
          </div>
          {turnoverData.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-slate-500 text-sm italic font-medium">Waiting for your first sale...</div>
          ) : (
            <div className="space-y-7">
              {turnoverData.map((item, idx) => (
                <div key={item.name} className="space-y-3 group">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-slate-300 group-hover:text-white transition-colors truncate max-w-[200px]">{item.name}</span>
                    <span className="text-primary-400 text-xs shrink-0">{item.sold_qty} SOLD <span className="text-slate-600 ml-1">/ {item.current_stock} REMAINING</span></span>
                  </div>
                  <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(34,211,238,0.3)]", turnoverColors[idx % 6])} 
                      style={{ width: `${(item.sold_qty / maxSold) * 100}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
  );
};

const MetricCard = ({ title, value, subtitle, isPositive, icon: Icon, color }) => {
  const colorMap = { 
    cyan: "from-cyan-500/20 to-cyan-500/5 text-cyan-400 border-cyan-500/20 shadow-cyan-500/10", 
    teal: "from-teal-500/20 to-teal-500/5 text-teal-400 border-teal-500/20 shadow-teal-500/10", 
    sky: "from-sky-500/20 to-sky-500/5 text-sky-400 border-sky-500/20 shadow-sky-500/10", 
    slate: "from-slate-500/20 to-slate-500/5 text-slate-400 border-slate-500/20 shadow-slate-500/10",
    indigo: "from-indigo-500/20 to-indigo-500/5 text-indigo-400 border-indigo-500/20 shadow-indigo-500/10"
  };
  return (
    <div className="glass-dark p-8 rounded-[32px] border border-white/5 hover:border-white/10 transition-all duration-300 group hover:-translate-y-1">
      <div className="flex items-center justify-between mb-6">
        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br border shadow-2xl transition-transform group-hover:rotate-6", colorMap[color])}>
          <Icon className="w-7 h-7" />
        </div>
        <div className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md border", isPositive ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20")}>
          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownLeft className="w-3.5 h-3.5" />}{subtitle}
        </div>
      </div>
      <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">{title}</p>
      <p className="text-2xl font-black text-white tracking-tighter transition-all group-hover:scale-105 origin-left">{value}</p>
    </div>
  );
};

export default Analytics;
