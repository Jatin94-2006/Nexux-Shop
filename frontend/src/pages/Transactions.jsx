import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  History, Plus, ShoppingCart, Truck, 
  Search, Calendar, ArrowUpRight, ArrowDownLeft,
  X, Loader2, Download, ChevronDown, Check, User, Trash2,
  Package, IndianRupee, Save, Percent
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [items, setItems] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState('Sale');
  const [selectedContactId, setSelectedContactId] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [otherTaxes, setOtherTaxes] = useState(''); // New State for transport/loading


  // Search / Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  // Form State
  const [formData, setFormData] = useState({
    item_id: '',
    quantity: '',
    unit_price: '',
    length: '',
    width: '',
    total_price: 0
  });

  const [taxAmount, setTaxAmount] = useState(0);
  const [taxType, setTaxType] = useState('Percent'); // Percent or Fixed
  const [customTaxRate, setCustomTaxRate] = useState(''); // Override rate for Percent mode

  const [useDimensions, setUseDimensions] = useState(true);
  const [discountType, setDiscountType] = useState('Percent'); // Percent or Amount
  const [discountValue, setDiscountValue] = useState(0);
  const [isPriceOverridden, setIsPriceOverridden] = useState(false);
  const [manualUnitPrice, setManualUnitPrice] = useState('');

  const fetchTransactions = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/transactions');
      setTransactions(res.data);
    } catch (err) {
      console.error('Failed to fetch transactions');
    }
  };

  const fetchItems = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/items');
      setItems(res.data);
    } catch (err) {
      console.error('Failed to fetch items');
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/contacts');
      setContacts(res.data);
    } catch (err) {
      console.error('Failed to fetch contacts');
    }
  };

  useEffect(() => {
    fetchTransactions();
    fetchItems();
    fetchContacts();
  }, []);

  const selectedItem = items.find(i => i.id === parseInt(formData.item_id));
  
  // Sync defaults when item changes
  useEffect(() => {
    if (selectedItem) {
      setTaxType(selectedItem.tax_type || 'Percent');
      setDiscountType(selectedItem.discount_type === 'Fixed' ? 'Amount' : 'Percent');
      setDiscountValue(selectedItem.discount_rate || 0);
      setCustomTaxRate(selectedItem.tax_rate || 0);
    }
  }, [formData.item_id, selectedItem]);

  // Auto-calculate total price
  useEffect(() => {
    if (!selectedItem) return;

    let qty = parseFloat(formData.quantity) || 0;
    
    // If unit is Sqft and using dimensions, calculate Sqft
    if (selectedItem.unit === 'Sqft' && useDimensions && formData.length && formData.width) {
      qty = (parseFloat(formData.length) * parseFloat(formData.width)).toFixed(2);
      setFormData(prev => ({ ...prev, quantity: qty }));
    }

    const basePrice = isPriceOverridden 
      ? (parseFloat(manualUnitPrice) || 0) 
      : (transactionType === 'Sale' ? selectedItem.selling_price_per_unit : selectedItem.purchase_price_per_unit);
    
    const subtotal = qty * basePrice;
    
    let otherTaxesItemAmount = 0;
    const dv = parseFloat(discountValue) || 0;
    if (discountType === 'Percent') {
      otherTaxesItemAmount = subtotal * (dv / 100);
    } else {
      otherTaxesItemAmount = dv * qty;
    }

    let currentTaxAmount = 0;
    if (taxType === 'Percent') {
      const rate = customTaxRate !== '' ? parseFloat(customTaxRate) : (selectedItem.tax_rate || 0);
      currentTaxAmount = subtotal * (rate / 100);
    } else {
      currentTaxAmount = (parseFloat(customTaxRate) || 0) * qty;
    }

    const extraCharges = (parseFloat(otherTaxes) || 0) * qty;
    const finalTotal = (Number(subtotal) + Number(otherTaxesItemAmount) + Number(currentTaxAmount) + Number(extraCharges)).toFixed(2);
    
    setTaxAmount(currentTaxAmount.toFixed(2));
    setFormData(prev => ({ 
      ...prev, 
      unit_price: basePrice,
      total_price: finalTotal 
    }));
  }, [formData.quantity, formData.length, formData.width, formData.item_id, transactionType, useDimensions, discountType, discountValue, isPriceOverridden, manualUnitPrice, otherTaxes, taxType, customTaxRate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/transactions', {
        ...formData,
        type: transactionType,
        quantity: parseFloat(formData.quantity),
        unit_price: parseFloat(formData.unit_price),
        total_price: parseFloat(formData.total_price),
        contact_id: selectedContactId || null,
        amount_paid: parseFloat(amountPaid) || 0,
        other_taxes: parseFloat(otherTaxes) || 0,
        tax_type: taxType,
        tax_rate: (taxType === 'Percent' && customTaxRate === '') ? (selectedItem?.tax_rate || 0) : (parseFloat(customTaxRate) || 0),
        discount_rate: parseFloat(discountValue) || 0,
        discount_type: discountType === 'Amount' ? 'Fixed' : 'Percent'
      });
      fetchTransactions();
      fetchItems();
      setModalOpen(false);
      setFormData({ item_id: '', quantity: '', unit_price: '', length: '', width: '', total_price: 0 });
      setDiscountValue(0);
      setManualUnitPrice('');
      setIsPriceOverridden(false);
      setUseDimensions(true);
      setAmountPaid('');
      setOtherTaxes('');
      setTaxType('Percent');
      setCustomTaxRate('');
    } catch (err) {
      alert(err.response?.data?.error || 'Error recording transaction');
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction? This will revert the stock changes.')) return;
    try {
      await axios.delete(`http://localhost:5000/api/transactions/${id}`);
      fetchTransactions();
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.error || 'Error deleting transaction');
    }
  };

  const handlePurgeAll = async () => {
    if (window.confirm("CRITICAL: Are you sure you want to permanently delete ALL transaction history? This will also delete all associated payment records.")) {
      const confirmText = prompt("Type 'PURGE' to confirm this destructive action:");
      if (confirmText === 'PURGE') {
        try {
          await axios.delete('http://localhost:5000/api/transactions/all');
          fetchTransactions();
          fetchItems();
          alert('Transaction history purged successfully.');
        } catch (err) {
          alert(err.response?.data?.error || 'Error purging transactions');
        }
      }
    }
  };

  const exportCSV = () => {

    const headers = ['ID', 'Date', 'Item', 'Type', 'Contact', 'Qty', 'Unit Price', 'Other Taxes', 'Total', 'Paid', 'Balance'];
    const rows = transactions.map(t => [
      t.id,
      new Date(t.date).toLocaleDateString(),
      t.item_name,
      t.type,
      t.contact_name || 'Cash',
      t.quantity,
      t.unit_price.toFixed(2),
      (t.other_taxes || 0).toFixed(2),
      t.total_price.toFixed(2),
      t.amount_paid.toFixed(2),
      (t.total_price - t.amount_paid).toFixed(2)
    ]);

    let csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(r => r.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "transaction_history.csv");
    document.body.appendChild(link);
    link.click();
  };

  const filteredTransactions = transactions.filter(t => {
    const matchSearch = t.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.contact_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchType = typeFilter === 'All' || t.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="relative w-full h-full">
      <div className="space-y-10 animate-fade-in-up">
        {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight font-display">
            Financial <span className="text-primary-400">Ledger</span>
          </h1>
          <p className="text-slate-400 mt-2 font-medium">Atomic transaction tracking & automated stock reconciliation</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={handlePurgeAll}
            className="flex items-center gap-2 px-6 py-4 bg-red-500/10 border border-red-500/20 text-red-500 font-bold rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-xl backdrop-blur-md group"
          >
            <Trash2 className="w-5 h-5 group-hover:scale-125 transition-transform" />
            Clear History
          </button>
          <button 
            onClick={exportCSV}
            className="flex items-center gap-2 px-6 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all shadow-xl backdrop-blur-md group"
          >
            <Download className="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
            Archive LOGS
          </button>
          <button 
            onClick={() => { setTransactionType('Sale'); setModalOpen(true); }}
            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black rounded-2xl hover:scale-105 transition-all shadow-xl shadow-primary-500/20 active:scale-95 group"
          >
            <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
            Commit Transaction
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-6 p-6 glass-dark rounded-[32px] border border-white/5 shadow-2xl">
        <div className="relative flex-1 group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-primary-500/50 w-5 h-5 group-focus-within:text-primary-400 transition-colors" />
          <input
            type="text"
            placeholder="Search registry indices (Item/Contact)..."
            className="w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-white/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1.5 backdrop-blur-md">
          {['All', 'Sale', 'Purchase'].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={cn(
                "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                typeFilter === t
                  ? t === 'Sale' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                    : t === 'Purchase' ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                    : "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/20"
                  : "text-slate-400 hover:text-white"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="glass-ice rounded-[32px] border border-white/60 shadow-2xl overflow-hidden animate-fade-in-up delay-100">
        <div className="overflow-x-auto bg-white/40">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-[11px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-6">Registry Timestamp</th>
                <th className="px-8 py-6">Asset & Matrix</th>
                <th className="px-8 py-6">Operation Type</th>
                <th className="px-8 py-6">Contact Node</th>
                <th className="px-8 py-6 text-right">Financial Metrics (₹)</th>
                <th className="px-8 py-6 text-right">Direct Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <Loader2 className="w-12 h-12 animate-spin text-primary-500" />
                      <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Synchronizing ledger...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-8 py-20 text-center text-slate-400 font-medium italic">
                    No financial nodes detected in the current query range.
                  </td>
                </tr>
              ) : filteredTransactions.map((t) => {
                const balance = t.total_price - t.amount_paid;
                return (
                  <tr key={t.id} className="hover:bg-primary-500/5 transition-all duration-300 group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center border shadow-sm transition-transform group-hover:rotate-6",
                          t.type === 'Sale' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-indigo-50 text-indigo-600 border-indigo-100"
                        )}>
                          {t.type === 'Sale' ? <ArrowUpRight className="w-6 h-6" /> : <ArrowDownLeft className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="font-black text-slate-800 tracking-tight leading-none mb-1.5">{new Date(t.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
                            {new Date(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div>
                        <p className="font-black text-slate-800 text-sm tracking-tight leading-none mb-1.5 flex items-center gap-2">
                          <Package className="w-3.5 h-3.5 text-primary-500/60" />
                          {t.item_name}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none space-y-1">
                          <span className="block">{parseFloat(t.quantity).toFixed(2)} UNITS @ Base ₹{parseFloat(t.unit_price).toFixed(2)}</span>
                          <span className="block text-primary-500/80">≈ ₹{(parseFloat(t.total_price) / (parseFloat(t.quantity) || 1)).toFixed(2)} <span className="lowercase">effective / unit</span></span>
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "px-4 py-1.5 rounded-xl text-[10px] font-black shadow-sm uppercase tracking-widest border",
                        t.type === 'Sale' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-indigo-50 text-indigo-600 border-indigo-100"
                      )}>
                        {t.type}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      {t.contact_name ? (
                        <div className="flex items-center gap-2.5">
                          <div className={cn(
                            "w-8 h-8 rounded-xl text-[11px] font-black flex items-center justify-center shadow-sm border",
                            t.contact_type === 'Customer' ? "bg-cyan-50 text-cyan-600 border-cyan-100" : "bg-purple-50 text-purple-600 border-purple-100"
                          )}>
                            {t.contact_name.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm font-black text-slate-700 tracking-tight">{t.contact_name}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest italic flex items-center gap-2">
                          <IndianRupee className="w-3 h-3" />
                          Liquid Cash
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="space-y-1.5">
                        <p className={cn(
                          "text-lg font-black tracking-tighter leading-none transition-all group-hover:scale-105 origin-right",
                          t.type === 'Sale' ? "text-emerald-600" : "text-indigo-600"
                        )}>
                          {t.type === 'Sale' ? '+' : '-'}₹{parseFloat(t.total_price).toFixed(2)}
                        </p>
                        <div className="flex items-center justify-end gap-2 text-[10px] font-black">
                          <span className="text-green-600 uppercase">Paid: ₹{parseFloat(t.amount_paid).toFixed(2)}</span>
                          {balance > 0 && (
                            <>
                              <div className="w-1 h-1 rounded-full bg-slate-200" />
                              <span className="text-red-500 uppercase">Due: ₹{balance.toFixed(2)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3 translate-x-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                        <button 
                          onClick={() => handleDeleteTransaction(t.id)}
                          className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
                          title="Rollback Transaction"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>

      {/* Record Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-xl rounded-[40px] border border-white/10 shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-white/5 bg-white/5 flex items-center justify-between shrink-0">
              <h2 className="text-2xl font-black text-white font-display uppercase tracking-tight">Record Transaction</h2>
              <button onClick={() => setModalOpen(false)} className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all">
                <X className="w-8 h-8" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-10 space-y-8 overflow-y-auto custom-scrollbar">
              {/* Type Toggle */}
              <div className="flex p-2 bg-white/5 rounded-[24px] border border-white/5">
                <button
                  type="button"
                  onClick={() => setTransactionType('Sale')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all duration-500",
                    transactionType === 'Sale' 
                      ? "bg-emerald-500 text-obsidian-950 shadow-lg shadow-emerald-500/20" 
                      : "text-slate-500 hover:text-white"
                  )}
                >
                  <ShoppingCart className="w-4.5 h-4.5" /> Sale
                </button>
                <button
                  type="button"
                  onClick={() => setTransactionType('Purchase')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-3 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all duration-500",
                    transactionType === 'Purchase' 
                      ? "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/20" 
                      : "text-slate-500 hover:text-white"
                  )}
                >
                  <Truck className="w-4.5 h-4.5" /> Purchase
                </button>
              </div>

              {/* Item Selection */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Product</label>
                <select 
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-bold"
                  value={formData.item_id}
                  onChange={(e) => setFormData({...formData, item_id: e.target.value})}
                  required
                >
                  <option value="" className="bg-obsidian-900">-- Select Item --</option>
                  {items.map(i => (
                    <option key={i.id} value={i.id} className="bg-obsidian-900">
                      {i.name} [{i.category}] · Current Stock: {parseFloat(i.stock_quantity).toFixed(4)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dynamic Inputs based on Category */}
              {selectedItem && (
                <div className="space-y-8">
                  {selectedItem.unit === 'Sqft' && (
                    <div className="flex p-1.5 bg-white/5 rounded-2xl border border-white/5">
                      <button
                        type="button"
                        onClick={() => setUseDimensions(true)}
                        className={cn(
                          "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          useDimensions ? "bg-white/10 text-primary-400 shadow-inner" : "text-slate-500 hover:text-slate-300"
                        )}
                      >
                        Calculate by Size
                      </button>
                      <button
                        type="button"
                        onClick={() => setUseDimensions(false)}
                        className={cn(
                          "flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                          !useDimensions ? "bg-white/10 text-primary-400 shadow-inner" : "text-slate-500 hover:text-slate-300"
                        )}
                      >
                        Enter Quantity Directly
                      </button>
                    </div>
                  )}

                  <div className="p-8 bg-white/5 rounded-[32px] border border-white/10 animate-in slide-in-from-top-4 duration-500 shadow-2xl">
                    {selectedItem.unit !== 'Sqft' || !useDimensions ? (
                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                          {selectedItem.unit} Quantity
                        </label>
                        <input 
                          type="number" step="0.0001"
                          className={cn(
                            "w-full px-6 py-5 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white text-3xl tracking-tighter",
                            (transactionType === 'Sale' && parseFloat(formData.quantity) > parseFloat(selectedItem.stock_quantity)) || formData.quantity < 0
                              ? "border-red-500/50 text-red-400 focus:ring-red-500/10 animate-shake" 
                              : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                          )}
                          placeholder="0.0000"
                          value={formData.quantity}
                          onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                          required
                        />
                        {formData.quantity < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest leading-none">Error: Negative value detected</p>}
                        {transactionType === 'Sale' && parseFloat(formData.quantity) > parseFloat(selectedItem.stock_quantity) && (
                          <p className="text-[9px] text-red-400 font-black uppercase tracking-widest leading-none">Low Stock: Not enough items in stock</p>
                        )}
                        {selectedItem.unit === 'Box' && selectedItem.sqft_per_unit > 0 && (
                          <div className="flex justify-between items-center px-2 py-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Area</span>
                            <span className="text-sm font-black text-primary-400">{(parseFloat(formData.quantity) * selectedItem.sqft_per_unit || 0).toFixed(4)} SQFT</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Length (ft)</label>
                            <input 
                              type="number" step="0.0001"
                              className={cn(
                                "w-full px-6 py-4 bg-white/5 border rounded-xl transition-all outline-none font-black text-white",
                                formData.length < 0 ? "border-red-500 animate-shake" : "border-white/10 focus:border-primary-500"
                              )}
                              placeholder="0.0000"
                              value={formData.length}
                              onChange={(e) => setFormData({...formData, length: e.target.value})}
                              required
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Width (ft)</label>
                            <input 
                              type="number" step="0.0001"
                              className={cn(
                                "w-full px-6 py-4 bg-white/5 border rounded-xl transition-all outline-none font-black text-white",
                                formData.width < 0 ? "border-red-500 animate-shake" : "border-white/10 focus:border-primary-500"
                              )}
                              placeholder="0.0000"
                              value={formData.width}
                              onChange={(e) => setFormData({...formData, width: e.target.value})}
                              required
                            />
                          </div>
                        </div>
                        <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Derived Geometric Area</span>
                          <span className="text-2xl font-black text-primary-400 tracking-tighter">{(parseFloat(formData.length) * parseFloat(formData.width) || 0).toFixed(4)} SQFT</span>
                        </div>
                        {transactionType === 'Sale' && (parseFloat(formData.length) * parseFloat(formData.width)) > parseFloat(selectedItem.stock_quantity) && (
                          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                            <p className="text-[9px] text-red-400 font-black uppercase tracking-[0.2em] text-center">Protocol Alert: Geometric deficit detected</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Price & Discount Overrides */}
                  <div className="space-y-6 p-8 bg-white/5 rounded-[32px] border border-white/10 shadow-xl">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rate Protocol Override</label>
                      <button 
                        type="button"
                        onClick={() => setIsPriceOverridden(!isPriceOverridden)}
                        className={cn(
                          "px-4 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all tracking-widest",
                          isPriceOverridden ? "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/30" : "bg-white/10 text-slate-500 hover:text-white"
                        )}
                      >
                        {isPriceOverridden ? 'OVERRIDE ACTIVE' : 'LOCKED TO CATALOG'}
                      </button>
                    </div>
                    {isPriceOverridden && (
                      <div className="relative animate-in zoom-in-95 duration-300">
                        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-primary-400 font-black">₹</div>
                        <input 
                          type="number" step="0.0001"
                          className={cn(
                            "w-full pl-12 pr-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-primary-400",
                            manualUnitPrice < 0 ? "border-red-500 animate-shake" : "border-white/10 focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500"
                          )}
                          placeholder="0.0000"
                          value={manualUnitPrice}
                          onChange={(e) => setManualUnitPrice(e.target.value)}
                        />
                        {manualUnitPrice < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest mt-2 leading-none">Net Rate Breach: Negative value</p>}
                      </div>
                    )}

                    <div className="space-y-4 pt-4 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Other Taxes {discountType === 'Amount' ? '(Per Unit)' : ''}</label>
                        <div className="flex bg-obsidian-900 p-0.5 rounded-lg border border-white/5 shadow-inner scale-90 -mr-1">
                          <button 
                            type="button" 
                            onClick={() => setDiscountType('Percent')}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", discountType === 'Percent' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            %
                          </button>
                          <button 
                            type="button" 
                            onClick={() => setDiscountType('Amount')}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", discountType === 'Amount' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            ₹
                          </button>
                        </div>
                      </div>
                      <input 
                        type="number" step="0.0001"
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-primary-500/10 text-white font-black"
                        placeholder={discountType === 'Percent' ? "Enter percentage factor" : "Enter nominal amount"}
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Price Summary */}
              {selectedItem && (
                <div className="space-y-4 p-8 bg-white/5 rounded-[32px] border border-white/10 shadow-inner">
                  <div className="flex justify-between items-center px-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Base Price</span>
                    <span className="text-sm font-black text-slate-300">₹{parseFloat(formData.unit_price).toFixed(4)} <span className="text-[9px] text-slate-600">/{selectedItem.unit}</span></span>
                  </div>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between px-2">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        GST {taxType === 'Percent' ? `(${customTaxRate !== '' ? customTaxRate : selectedItem.tax_rate}%)` : '(Fixed Mode)'}
                      </span>
                      <div className="flex p-0.5 bg-obsidian-900 rounded-lg border border-white/5 shadow-inner scale-75 -mr-4">
                        <button 
                          type="button" 
                          onClick={() => setTaxType('Percent')}
                          className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", taxType === 'Percent' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                        >
                          %
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setTaxType('Fixed')}
                          className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", taxType === 'Fixed' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                        >
                          ₹
                        </button>
                      </div>
                    </div>
                    <div className="relative group">
                      <div className="absolute left-6 top-1/2 -translate-y-1/2 text-emerald-500/50 group-focus-within:text-emerald-400 font-bold transition-colors">
                        {taxType === 'Percent' ? <Percent className="w-4 h-4" /> : <IndianRupee className="w-4 h-4" />}
                      </div>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full pl-14 pr-6 py-4 bg-white/10 border rounded-2xl outline-none transition-all font-black text-emerald-400",
                          parseFloat(customTaxRate) < 0 ? "border-red-500 animate-shake" : "border-white/5 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500"
                        )}
                        placeholder={taxType === 'Percent' ? `${selectedItem.tax_rate}.00` : "0.0000"}
                        value={customTaxRate}
                        onChange={(e) => setCustomTaxRate(e.target.value)}
                      />
                      {taxType === 'Percent' && customTaxRate === '' && (
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-500 uppercase tracking-widest pointer-events-none">
                          Default Active
                        </div>
                      )}
                    </div>
                    {/* Summary of GST Amount */}
                    <div className="flex justify-between items-center px-4 py-3 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                      <span className="text-[10px] font-black text-emerald-500/60 uppercase tracking-widest">Calculated GST</span>
                      <span className="text-sm font-black text-emerald-400">₹{parseFloat(taxAmount).toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-white/5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Extra Charges (Transport / Labor) (₹ Per Unit)</label>
                    <div className="relative relative group">
                      <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 font-bold group-focus-within:text-primary-400 transition-colors">₹</div>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full pl-12 pr-6 py-4 bg-white/10 border rounded-2xl outline-none transition-all font-black text-white",
                          otherTaxes < 0 ? "border-red-500 animate-shake" : "border-white/5 focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500"
                        )}
                        placeholder="0.0000"
                        value={otherTaxes}
                        onChange={(e) => setOtherTaxes(e.target.value)}
                      />
                    </div>
                    {otherTaxes < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest leading-none">Error: Negative charges not allowed</p>}
                  </div>
                  <div className="flex justify-between items-center py-6 px-4 bg-white/5 rounded-2xl border border-white/5 shadow-2xl">
                    <div className="flex flex-col gap-1">
                      <span className="text-[12px] font-black text-white uppercase tracking-[0.3em]">Final Amount</span>
                      <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                        ≈ ₹{formData.quantity > 0 ? (parseFloat(formData.total_price) / parseFloat(formData.quantity)).toFixed(2) : "0.00"} / {selectedItem.unit || 'Unit'}
                      </span>
                    </div>
                    <span className={cn(
                      "text-2xl font-black tracking-tighter font-display",
                      transactionType === 'Sale' ? "text-emerald-400" : "text-primary-400"
                    )}>₹{parseFloat(formData.total_price).toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* Optional Contact & Payment Section */}
              <div className="space-y-6 p-8 bg-white/5 rounded-[32px] border border-white/10 shadow-xl">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Customer / Supplier</label>
                  <select
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-primary-500/10 text-white font-bold"
                    value={selectedContactId}
                    onChange={(e) => setSelectedContactId(e.target.value)}
                  >
                    <option value="" className="bg-obsidian-900">-- Walk-in / Cash Sale --</option>
                    {contacts
                      .filter(c => transactionType === 'Sale' ? c.type === 'Customer' : c.type === 'Supplier')
                      .map(c => (
                        <option key={c.id} value={c.id} className="bg-obsidian-900">{c.name} [{c.phone || 'NO_COMMS'}]</option>
                      ))
                    }
                  </select>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Payment Amount (₹)</label>
                    {formData.total_price > 0 && (
                      <button
                        type="button"
                        onClick={() => setAmountPaid(parseFloat(formData.total_price).toFixed(2))}
                        className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-obsidian-950 transition-all active:scale-95 flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3" />
                        Full Payment
                      </button>
                    )}
                  </div>
                  <input
                    type="number" step="0.01"
                    className={cn(
                       "w-full px-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-emerald-400 text-xl",
                       amountPaid < 0 ? "border-red-500 animate-shake" : "border-white/10 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500"
                    )}
                    placeholder={`0.00`}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                  />
                  {amountPaid < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest">Error: Negative payment not allowed</p>}
                  {amountPaid && formData.total_price && (
                    <div className="flex justify-between items-center px-2">
                       <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Balance Remaining</span>
                       <span className="text-sm font-black text-red-400">₹{Math.max(0, formData.total_price - parseFloat(amountPaid || 0)).toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 pb-2">
                <button 
                  type="submit" 
                  disabled={formData.quantity < 0 || (transactionType === 'Sale' && parseFloat(formData.quantity) > (selectedItem?.stock_quantity || 0)) || manualUnitPrice < 0 || otherTaxes < 0 || amountPaid < 0}
                  className={cn(
                    "w-full py-6 font-black text-xl rounded-[28px] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-4 group",
                    transactionType === 'Sale' 
                      ? "bg-gradient-to-r from-emerald-400 to-emerald-600 text-obsidian-950 shadow-emerald-500/20" 
                      : "bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 shadow-primary-500/20",
                    "disabled:grayscale disabled:opacity-30 disabled:cursor-not-allowed"
                  )}
                >
                  <Save className="w-8 h-8 group-hover:scale-125 transition-transform" />
                  COMPLETE TRANSACTION
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
