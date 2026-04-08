import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Package, Plus, Search, Filter, MoreHorizontal, 
  Edit2, Trash2, X, Check, Loader2, Download, Save,
  IndianRupee, Percent
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const cn = (...inputs) => twMerge(clsx(inputs));

const Inventory = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryUnit, setNewCategoryUnit] = useState('Sqft');
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [includeCostInPDF, setIncludeCostInPDF] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    category: 'Tiles',
    unit: 'Box',
    sqft_per_unit: '',
    thickness: '',
    finish: '',
    stock_quantity: 0,
    dimensions: '',
    length: '',
    width: '',
    purchase_price_per_unit: '',
    selling_price_per_unit: '',
    tax_rate: 0,
    tax_type: 'Percent',
    discount_rate: 0,
    discount_type: 'Percent'
  });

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

  const fetchCategories = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('Failed to fetch categories');
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      setFormData({
        name: '', category: 'Tiles', unit: 'Box', sqft_per_unit: '', thickness: '', finish: '', 
        stock_quantity: 0, dimensions: '', length: '', width: '', purchase_price_per_unit: '', 
        selling_price_per_unit: '', tax_rate: 0, tax_type: 'Percent', discount_rate: 0, discount_type: 'Percent'
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await axios.put(`http://localhost:5000/api/items/${editingItem.id}`, formData);
      } else {
        await axios.post('http://localhost:5000/api/items', formData);
      }
      fetchItems();
      setModalOpen(false);
    } catch (err) {
      alert(err.response?.data?.error || err.message || 'Error saving item');
      console.error(err);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/categories', { name: newCategoryName, unit: newCategoryUnit });
      setNewCategoryName('');
      setNewCategoryUnit('Sqft');
      fetchCategories();
    } catch (err) {
      alert('Error adding category');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm("Delete this category? Items using it will remain but won't be filterable correctly.")) {
      try {
        await axios.delete(`http://localhost:5000/api/categories/${id}`);
        fetchCategories();
      } catch (err) {
        alert('Error deleting category');
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await axios.delete(`http://localhost:5000/api/items/${id}`);
        fetchItems();
      } catch (err) {
        alert(err.response?.data?.error || 'Error deleting item');
      }
    }
  };

  const exportPDF = () => {
    // Standard: auto orientation, Internal: landscape for more columns
    const doc = new jsPDF(includeCostInPDF ? 'l' : 'p', 'mm', 'a4');
    
    // Add Title
    doc.setFontSize(18);
    doc.text(includeCostInPDF ? 'Internal Detailed Inventory Ledger' : 'Inventory Report', 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    
    const tableHeaders = includeCostInPDF 
      ? [['ID', 'Name', 'Category', 'Finish', 'Thickness', 'Stock', 'Unit', 'Base Buy', 'GST', 'Other Tax', 'Price per Sqft', 'Selling Price', 'Price of Whole Stock']]
      : [['ID', 'Name', 'Category', 'Finish', 'Thickness', 'Stock', 'Unit', 'Price (Rs.)']];
    
    const tableData = filteredItems.map(i => {
      const baseData = [
        i.id, 
        i.name, 
        i.category,
        i.finish || '-',
        i.thickness || '-',
        parseFloat(i.stock_quantity).toFixed(2), 
        i.unit
      ];
      
      if (includeCostInPDF) {
        const rawBuyPrice = parseFloat(i.purchase_price_per_unit || 0);
        
        // GST Calculation
        const gstAmount = i.tax_type === 'Percent' 
          ? (rawBuyPrice * parseFloat(i.tax_rate || 0)/100) 
          : parseFloat(i.tax_rate || 0);

        // Other Taxes (stored in DB as discount_rate)
        const otherTaxAmount = i.discount_type === 'Percent' 
          ? (rawBuyPrice * parseFloat(i.discount_rate || 0)/100) 
          : parseFloat(i.discount_rate || 0);
          
        const totalCostPrice = rawBuyPrice + gstAmount + otherTaxAmount;
        const sellPrice = parseFloat(i.selling_price_per_unit || 0);
        const stockValue = totalCostPrice * parseFloat(i.stock_quantity || 0);

        baseData.push(rawBuyPrice.toFixed(2));
        baseData.push(gstAmount.toFixed(2));
        baseData.push(otherTaxAmount.toFixed(2));
        baseData.push(totalCostPrice.toFixed(2));
        baseData.push(sellPrice.toFixed(2));
        baseData.push(stockValue.toFixed(2));
      } else {
        baseData.push(parseFloat(i.selling_price_per_unit || 0).toFixed(2));
      }
      
      return baseData;
    });
    
    autoTable(doc, {
      head: tableHeaders,
      body: tableData,
      startY: 35,
      styles: { fontSize: includeCostInPDF ? 7 : 9, cellPadding: 2 },
      headStyles: { fillColor: includeCostInPDF ? [15, 118, 110] : [79, 70, 229], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { top: 35, right: 10, left: 10 }
    });

    if (includeCostInPDF) {
      const grandTotal = filteredItems.reduce((acc, i) => {
        const rawBuyPrice = parseFloat(i.purchase_price_per_unit || 0);
        const gstAmount = i.tax_type === 'Percent' ? (rawBuyPrice * parseFloat(i.tax_rate || 0)/100) : parseFloat(i.tax_rate || 0);
        const otherTaxAmount = i.discount_type === 'Percent' ? (rawBuyPrice * parseFloat(i.discount_rate || 0)/100) : parseFloat(i.discount_rate || 0);
        const totalCostPrice = rawBuyPrice + gstAmount + otherTaxAmount;
        return acc + (totalCostPrice * parseFloat(i.stock_quantity || 0));
      }, 0);

      const finalY = doc.lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(15, 118, 110);
      doc.text(`Consolidated Inventory Valuation: Rs. ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, finalY);
    }
    
    doc.save(`inventory_report_${includeCostInPDF ? 'internal' : 'standard'}.pdf`);
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="relative w-full h-full">
      <div className="space-y-10 animate-fade-in-up">
        {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight font-display">
            Stock <span className="text-primary-400">Inventory</span>
          </h1>
          <p className="text-slate-400 mt-2 font-medium">View and manage your product stock levels</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 p-2 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
            <span className={cn(
              "text-[9px] font-black uppercase tracking-widest px-2 transition-colors",
              includeCostInPDF ? "text-slate-500" : "text-primary-400"
            )}>Public</span>
            <button
              onClick={() => setIncludeCostInPDF(!includeCostInPDF)}
              className="relative w-12 h-6 bg-white/10 rounded-full border border-white/10 transition-all p-1 group overflow-hidden"
            >
              <div className={cn(
                "w-4 h-4 rounded-full transition-all duration-300",
                includeCostInPDF ? "translate-x-6 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)]" : "translate-x-0 bg-primary-400"
              )} />
            </button>
            <span className={cn(
              "text-[9px] font-black uppercase tracking-widest px-2 transition-colors",
              includeCostInPDF ? "text-emerald-400" : "text-slate-500"
            )}>Internal</span>
          </div>
          <button 
            onClick={exportPDF}
            className="flex items-center gap-2 px-6 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all shadow-xl backdrop-blur-md group"
          >
            <Download className="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
            {includeCostInPDF ? 'Internal PDF' : 'Standard PDF'}
          </button>
          <button 
            onClick={() => setCategoryModalOpen(true)}
            className="flex items-center gap-2 px-6 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all shadow-xl backdrop-blur-md group"
          >
            <MoreHorizontal className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            Manage Categories
          </button>
          <button 
            onClick={() => handleOpenModal()}
            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black rounded-2xl hover:scale-105 transition-all shadow-xl shadow-primary-500/20 active:scale-95 group"
          >
            <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
            Add New Item
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-6 p-6 glass-dark rounded-[32px] border border-white/5 shadow-2xl">
        <div className="relative flex-1 group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-primary-500/50 w-5 h-5 group-focus-within:text-primary-400 transition-colors" />
          <input 
            type="text" 
            placeholder="Query product registry..." 
            className="w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-white/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <Filter className="text-primary-500/50 w-6 h-6" />
          <select 
            className="px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none min-w-[180px]"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Section */}
      <div className="glass-ice rounded-[32px] border border-white/60 shadow-2xl overflow-hidden animate-fade-in-up delay-100">
        <div className="overflow-x-auto bg-white/40">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-[11px] font-black uppercase tracking-[0.2em]">
                <th className="px-8 py-6">Product Core</th>
                <th className="px-8 py-6">Classification</th>
                <th className="px-8 py-6">Inventory Matrix</th>
                <th className="px-8 py-6">Financials (Per Unit)</th>
                <th className="px-8 py-6 text-right">Direct Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <Loader2 className="w-12 h-12 animate-spin text-primary-500" />
                      <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Syncing with registry...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center text-slate-400 font-medium italic">
                    No registry entries match the current filter parameters.
                  </td>
                </tr>
              ) : filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-primary-500/5 transition-all duration-300 group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center border border-slate-200 shadow-sm text-primary-500 group-hover:scale-110 group-hover:rotate-3 transition-all">
                        <Package className="w-7 h-7" />
                      </div>
                      <div>
                        <p className="font-black text-slate-800 text-lg tracking-tight leading-none mb-1.5">{item.name}</p>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{item.finish} • {item.thickness}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "px-4 py-1.5 rounded-xl text-[10px] font-black shadow-sm uppercase tracking-widest border",
                      item.category === 'Tiles' ? "bg-cyan-50 text-cyan-600 border-cyan-100" :
                      item.category === 'Marble' ? "bg-teal-50 text-teal-600 border-teal-100" :
                      "bg-indigo-50 text-indigo-600 border-indigo-100"
                    )}>
                      {item.category}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-[100px] h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all duration-1000 ease-out", item.stock_quantity > 10 ? "bg-primary-500" : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]")} style={{ width: `${Math.min(100, item.stock_quantity)}%` }} />
                      </div>
                      <div className="shrink-0">
                        <span className={cn("text-sm font-black", item.stock_quantity > 10 ? "text-slate-700" : "text-red-500 animate-pulse")}>
                          {parseFloat(item.stock_quantity).toFixed(2)}
                        </span>
                        <span className="text-[10px] font-black text-slate-400 ml-1 uppercase">{item.unit}s</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1">
                      <p className="font-black text-primary-600 text-lg tracking-tighter leading-none">₹{parseFloat(item.selling_price_per_unit).toFixed(2)}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">
                          Total Cost: ₹{(() => {
                            const rawBuyPrice = parseFloat(item.purchase_price_per_unit) || 0;
                            const gstAmount = item.tax_type === 'Percent' 
                              ? (rawBuyPrice * parseFloat(item.tax_rate || 0)/100) 
                              : parseFloat(item.tax_rate || 0);
                            const otherTaxesAmount = item.discount_type === 'Percent' 
                              ? (rawBuyPrice * parseFloat(item.discount_rate || 0)/100) 
                              : parseFloat(item.discount_rate || 0);
                            return (rawBuyPrice + gstAmount + otherTaxesAmount).toFixed(2);
                          })()}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-3 translate-x-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                      <button 
                        onClick={() => handleOpenModal(item)}
                        className="p-3 text-slate-400 hover:text-primary-500 hover:bg-primary-50 rounded-xl transition-all border border-transparent hover:border-primary-100"
                        title="Modify Registry"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
                        title="Purge Entry"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      {/* Item Modal (Add/Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-2xl rounded-[40px] border border-white/10 shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between shrink-0 bg-white/5">
              <h2 className="text-2xl font-black text-white font-display uppercase tracking-tight">
                {editingItem ? 'Modify Registry' : 'Provision SKU'}
              </h2>
              <button 
                onClick={() => setModalOpen(false)}
                className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all"
              >
                <X className="w-7 h-7" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-10 space-y-8 overflow-y-auto flex-1 custom-scrollbar">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Asset Designation</label>
                  <input 
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-slate-600"
                    placeholder="e.g. Italian Statuario"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Classification</label>
                  <select 
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-bold"
                    value={formData.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const selectedCat = categories.find(c => c.name === cat);
                      setFormData({
                        ...formData, 
                        category: cat, 
                        unit: selectedCat ? (selectedCat.unit || 'Sqft') : 'Sqft'
                      });
                    }}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name} className="bg-obsidian-900">{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Units & Specs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aesthetic Finish</label>
                  <input 
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-slate-600"
                    placeholder="e.g. Mirror Polished"
                    value={formData.finish}
                    onChange={(e) => setFormData({...formData, finish: e.target.value})}
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Density/Width</label>
                  <input 
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-slate-600"
                    placeholder="e.g. 18mm"
                    value={formData.thickness}
                    onChange={(e) => setFormData({...formData, thickness: e.target.value})}
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Registry Logic</label>
                  <select 
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-primary-400 font-black text-center text-lg uppercase tracking-widest cursor-pointer shadow-inner appearance-none text-center"
                    value={formData.unit}
                    onChange={(e) => setFormData({...formData, unit: e.target.value})}
                  >
                    <option value="Sqft" className="bg-obsidian-900 text-left">BY SQFT</option>
                    <option value="Box" className="bg-obsidian-900 text-left">BY BOX</option>
                    <option value="Piece" className="bg-obsidian-900 text-left">BY PIECE</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Fields */}
              {/* Dynamic Fields */}
              <div className="p-8 bg-white/5 border border-white/10 rounded-[32px] space-y-8 backdrop-blur-sm">
                {formData.unit === 'Box' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Spatial Metrics</label>
                      <input 
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-slate-600"
                        placeholder="e.g. 600x1200 mm"
                        value={formData.dimensions}
                        onChange={(e) => setFormData({...formData, dimensions: e.target.value})}
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-right block">Coverage Factor (Sqft)</label>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full px-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white text-right",
                          formData.sqft_per_unit < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                        )}
                        placeholder="0.0000"
                        value={formData.sqft_per_unit}
                        onChange={(e) => setFormData({...formData, sqft_per_unit: e.target.value})}
                        required
                      />
                      {formData.sqft_per_unit < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest text-right leading-none mt-1">Integrity Breach: Negative coverage detected</p>}
                    </div>
                    <div className="space-y-3 md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Initial Inventory Quantum</label>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full px-6 py-5 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white text-2xl tracking-tighter",
                          formData.stock_quantity < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                        )}
                        placeholder="0.0000"
                        value={formData.stock_quantity}
                        onChange={(e) => setFormData({...formData, stock_quantity: e.target.value})}
                      />
                      {formData.stock_quantity < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest mt-1">Integrity Breach: Negative inventory quantum detected</p>}
                    </div>
                  </div>
                )}

                {(formData.category === 'Marble' || formData.category === 'Granite') && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Terminal Length (ft)</label>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full px-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white",
                          formData.length < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                        )}
                        placeholder="0.0000"
                        value={formData.length}
                        onChange={(e) => {
                          const l = e.target.value;
                          const w = formData.width;
                          setFormData({
                            ...formData, 
                            length: l,
                            stock_quantity: l && w ? (parseFloat(l) * parseFloat(w)).toFixed(4) : formData.stock_quantity
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Width (ft)</label>
                      <input 
                        type="number" step="0.0001"
                        className={cn(
                          "w-full px-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white",
                          formData.width < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                        )}
                        placeholder="0.0000"
                        value={formData.width}
                        onChange={(e) => {
                          const w = e.target.value;
                          const l = formData.length;
                          setFormData({
                            ...formData, 
                            width: w,
                            stock_quantity: l && w ? (parseFloat(l) * parseFloat(w)).toFixed(4) : formData.stock_quantity
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-3 md:col-span-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Area (Sqft)</label>
                      <div className="px-8 py-6 bg-white/5 border border-white/10 rounded-[28px] text-3xl font-black text-primary-400 tracking-tighter shadow-inner">
                        {parseFloat(formData.stock_quantity || 0).toFixed(4)}
                      </div>
                    </div>
                  </div>
                )}

                {formData.unit !== 'Box' && formData.category !== 'Marble' && formData.category !== 'Granite' && (
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Initial Stock (Per {formData.unit})</label>
                    <input 
                      type="number" step="0.0001"
                      className={cn(
                        "w-full px-6 py-5 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white text-2xl tracking-tighter",
                        formData.stock_quantity < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                      )}
                      placeholder="0.0000"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({...formData, stock_quantity: e.target.value})}
                    />
                    {formData.stock_quantity < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest mt-1">Warning: Negative quantity detected</p>}
                  </div>
                )}
              </div>

              {/* Pricing Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-10 border-t border-white/5">
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Purchase Price Per {formData.unit} (₹)</label>
                    <input 
                      type="number" step="0.0001"
                      className={cn(
                        "w-full px-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white",
                        formData.purchase_price_per_unit < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                      )}
                      placeholder="0.0000"
                      value={formData.purchase_price_per_unit}
                      onChange={(e) => setFormData({...formData, purchase_price_per_unit: e.target.value})}
                      required
                    />
                    {formData.purchase_price_per_unit < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest leading-none mt-1">Cost Breach: Negative value detected</p>}
                  </div>
                  <div className="space-y-3 relative group">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-between">
                      Selling Price Per {formData.unit} (₹)
                      <span className="text-[8px] bg-primary-500 text-obsidian-950 px-2 py-0.5 rounded font-black">MANDATORY</span>
                    </label>
                    <input 
                      type="number" step="0.0001"
                      className={cn(
                        "w-full px-6 py-5 bg-white/5 border rounded-2xl transition-all outline-none font-black text-primary-400 text-2xl tracking-tighter",
                        formData.selling_price_per_unit < 0 ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10 focus:border-primary-500"
                      )}
                      placeholder="0.0000"
                      value={formData.selling_price_per_unit}
                      onChange={(e) => setFormData({...formData, selling_price_per_unit: e.target.value})}
                      required
                    />
                    {formData.selling_price_per_unit < 0 && <p className="text-[9px] text-red-400 font-black uppercase tracking-widest leading-none mt-1">Listing Breach: Negative value detected</p>}
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">GST</label>
                        <div className="flex p-0.5 bg-obsidian-900 rounded-lg border border-white/5 shadow-inner scale-90 -mr-1">
                          <button 
                            type="button" 
                            onClick={() => setFormData({...formData, tax_type: 'Percent'})}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", formData.tax_type === 'Percent' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            %
                          </button>
                          <button 
                            type="button" 
                            onClick={() => setFormData({...formData, tax_type: 'Fixed'})}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", formData.tax_type === 'Fixed' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            ₹
                          </button>
                        </div>
                      </div>
                      <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500/50 group-focus-within:text-primary-400">
                          {formData.tax_type === 'Percent' ? <Percent className="w-3.5 h-3.5" /> : <IndianRupee className="w-3.5 h-3.5" />}
                        </div>
                        <input 
                          type="number" step="0.0001"
                          className="w-full pl-10 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-primary-500/10 text-white font-black"
                          value={formData.tax_rate}
                          onChange={(e) => setFormData({...formData, tax_rate: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Other Taxes</label>
                        <div className="flex p-0.5 bg-obsidian-900 rounded-lg border border-white/5 shadow-inner scale-90 -mr-1">
                          <button 
                            type="button" 
                            onClick={() => setFormData({...formData, discount_type: 'Percent'})}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", formData.discount_type === 'Percent' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            %
                          </button>
                          <button 
                            type="button" 
                            onClick={() => setFormData({...formData, discount_type: 'Fixed'})}
                            className={cn("px-2 py-0.5 rounded-md text-[8px] font-black transition-all uppercase", formData.discount_type === 'Fixed' ? "bg-primary-500 text-obsidian-950 shadow-lg" : "text-slate-500")}
                          >
                            ₹
                          </button>
                        </div>
                      </div>
                      <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500/50 group-focus-within:text-primary-400">
                          {formData.discount_type === 'Percent' ? <Percent className="w-3.5 h-3.5" /> : <IndianRupee className="w-3.5 h-3.5" />}
                        </div>
                        <input 
                          type="number" step="0.0001"
                          className={cn(
                            "w-full pl-10 pr-6 py-4 bg-white/5 border rounded-2xl transition-all outline-none font-black text-white",
                            (formData.discount_rate < 0 || (formData.discount_type === 'Percent' && formData.discount_rate > 1000)) ? "border-red-500 focus:ring-red-500/10 animate-shake" : "border-white/10 focus:ring-primary-500/10"
                          )}
                          value={formData.discount_rate}
                          onChange={(e) => setFormData({...formData, discount_rate: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="p-8 bg-gradient-to-br from-primary-500/5 to-primary-500/20 border border-primary-500/20 rounded-[32px] text-center shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <p className="text-[10px] font-black text-primary-400 uppercase tracking-[0.2em] mb-2 leading-none relative z-10">Profit Per Item</p>
                    <p className="text-3xl font-black text-white tracking-tighter relative z-10 font-display">
                      ₹{(() => {
                        const sellPrice = Number(formData.selling_price_per_unit || 0);
                        const rawBuyPrice = Number(formData.purchase_price_per_unit || 0);
                        
                        // GST is paid on the purchase cost, so we add it to the cost price
                        const gstAmount = formData.tax_type === 'Percent' 
                          ? (rawBuyPrice * Number(formData.tax_rate || 0)/100) 
                          : Number(formData.tax_rate || 0);

                        // Other Taxes (stored in DB as discount_rate) are also added to cost
                        const otherTaxesAmount = formData.discount_type === 'Percent' 
                          ? (rawBuyPrice * Number(formData.discount_rate || 0)/100) 
                          : Number(formData.discount_rate || 0);
                          
                        const totalCostPrice = rawBuyPrice + gstAmount + otherTaxesAmount;
                        
                        // Net Profit = Selling Price - (Total Cost Price with GST and Other Taxes)
                        const netProfit = sellPrice - totalCostPrice;
                        return netProfit.toFixed(2);
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-10 flex gap-6">
                <button 
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 px-8 py-5 bg-white/5 text-slate-400 font-black rounded-[24px] hover:bg-white/10 hover:text-white transition-all uppercase text-[10px] tracking-widest border border-white/5"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={formData.purchase_price_per_unit < 0 || formData.selling_price_per_unit < 0 || formData.discount_rate < 0 || (formData.discount_type === 'Percent' && formData.discount_rate > 1000)}
                  className="flex-[2] px-8 py-5 bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black text-lg rounded-[24px] hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-primary-500/30 disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-4 group"
                >
                  <Save className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                  {editingItem ? 'Update Registry' : 'Provision Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Management Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-md rounded-[40px] border border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 border-b border-white/5 bg-white/5 flex items-center justify-between">
              <h2 className="text-xl font-black text-white font-display uppercase tracking-tight">Category Settings</h2>
              <button onClick={() => setCategoryModalOpen(false)} className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-8 space-y-8">
              <form onSubmit={handleAddCategory} className="flex gap-3">
                <input 
                  type="text" 
                  placeholder="New Category Name"
                  className="flex-1 px-5 py-3.5 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 text-white font-medium placeholder:text-slate-600"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  required
                />
                <select 
                  className="w-[120px] px-5 py-3.5 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 text-white font-bold"
                  value={newCategoryUnit}
                  onChange={(e) => setNewCategoryUnit(e.target.value)}
                >
                  <option value="Sqft" className="bg-obsidian-900">Per Sqft</option>
                  <option value="Box" className="bg-obsidian-900">Per Box</option>
                  <option value="Piece" className="bg-obsidian-900">Per Piece</option>
                </select>
                <button type="submit" className="px-6 py-3.5 bg-primary-500 text-obsidian-950 font-black rounded-2xl hover:bg-primary-400 transition-all shadow-lg shadow-primary-500/20 active:scale-95">
                  Add
                </button>
              </form>
              <div className="space-y-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-2">
                {categories.map(c => (
                  <div key={c.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-primary-500/30 transition-all">
                    <span className="font-black text-slate-300 uppercase tracking-widest text-[11px] group-hover:text-white transition-colors">{c.name} <span className="text-slate-500">({c.unit || 'Sqft'})</span></span>
                    <button 
                      onClick={() => handleDeleteCategory(c.id)}
                      className="p-2.5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
