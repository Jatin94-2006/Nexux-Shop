import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, History, LogOut, Menu, X, ChevronRight, BarChart3, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const Layout = ({ children }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Package },
    { name: 'Transactions', path: '/transactions', icon: History },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Contacts', path: '/contacts', icon: Users },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen w-full bg-obsidian-950 text-slate-100 font-sans">
      {/* Sidebar */}
      <aside className={cn(
        "fixed left-0 top-0 z-40 h-screen transition-all duration-500 glass-dark border-r border-white/5",
        isSidebarOpen ? "w-72" : "w-24"
      )}>
        <div className="flex h-full flex-col justify-between py-8 px-5">
          <div>
            <div className="flex items-center gap-4 px-3 mb-12 animate-slide-in-right">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-400 to-primary-600 rounded-2xl flex items-center justify-center text-obsidian-950 shadow-lg shadow-primary-500/30">
                <ChevronRight className="w-7 h-7" />
              </div>
              {isSidebarOpen && (
                <span className="text-2xl font-black tracking-tighter text-white font-display">
                  NEXUS<span className="text-primary-400">SHOP</span>
                </span>
              )}
            </div>

            <nav className="space-y-3">
              {menuItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    style={{ animationDelay: `${idx * 100}ms` }}
                    className={cn(
                      "flex items-center gap-4 rounded-2xl px-4 py-4 transition-all duration-300 animate-slide-in-right group",
                      isActive 
                        ? "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/20 font-bold" 
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className={cn("w-6 h-6 shrink-0 transition-transform group-hover:scale-110", isActive ? "text-obsidian-950" : "text-primary-500/70")} />
                    {isSidebarOpen && <span className="text-sm tracking-wide">{item.name}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-4 rounded-2xl px-4 py-4 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-300 group"
          >
            <LogOut className="w-6 h-6 shrink-0 group-hover:-translate-x-1 transition-transform" />
            {isSidebarOpen && <span className="text-sm font-bold uppercase tracking-widest">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-500 min-h-screen flex flex-col",
        isSidebarOpen ? "ml-72" : "ml-24"
      )}>
        <header className="sticky top-0 z-30 glass-dark border-b border-white/5 px-10 py-5 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-primary-400 transition-all border border-white/5"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h2 className="text-lg font-bold text-white/90 hidden md:block uppercase tracking-[0.2em] text-[10px]">
              Store Management System
            </h2>
          </div>
          
          <div className="flex items-center gap-5">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black text-white">{user?.username}</p>
              <p className="text-[10px] font-bold text-primary-400 uppercase tracking-widest">Root Admin</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 border border-white/10 flex items-center justify-center font-black text-primary-400 shadow-xl group hover:rotate-12 transition-transform">
              {user?.username?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        <div className="p-10 flex-1 relative">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
