import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Users, Plus, X, Phone, MapPin, Mail, FileText,
  ChevronRight, Loader2, Trash2, Edit2, Search,
  IndianRupee, AlertCircle, Download, CheckCircle,
  ArrowUpRight, ArrowDownLeft, UserPlus, Save
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

// Reusable contact form fields (Defined outside to prevent re-mounting/focus loss)
const ContactFormFields = ({ data, setData }) => (
  <>
    <div className="flex p-1 bg-slate-100 rounded-2xl">
      {['Customer', 'Supplier'].map(t => (
        <button key={t} type="button" onClick={() => setData({ ...data, type: t })}
          className={cn("flex-1 py-3 rounded-xl font-bold text-sm transition-all",
            data.type === t ? "bg-white text-primary-600 shadow-sm" : "text-slate-500"
          )}
        >
          {t}
        </button>
      ))}
    </div>

    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">Full Name *</label>
      <input required className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 font-medium"
        placeholder="e.g. Raj Kumar" value={data.name || ''} onChange={(e) => setData({ ...data, name: e.target.value })} />
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700">Phone</label>
        <input className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-4 focus:ring-primary-500/10 font-medium"
          placeholder="+91 98765..." value={data.phone || ''} onChange={(e) => setData({ ...data, phone: e.target.value })} />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-semibold text-slate-700">Email</label>
        <input type="email" className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-4 focus:ring-primary-500/10 font-medium"
          placeholder="email@..." value={data.email || ''} onChange={(e) => setData({ ...data, email: e.target.value })} />
      </div>
    </div>
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">Address</label>
      <input className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-4 focus:ring-primary-500/10 font-medium"
        placeholder="Street, City..." value={data.address || ''} onChange={(e) => setData({ ...data, address: e.target.value })} />
    </div>
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">Notes</label>
      <textarea rows={2} className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-4 focus:ring-primary-500/10 font-medium resize-none"
        placeholder="Any additional info..." value={data.notes || ''} onChange={(e) => setData({ ...data, notes: e.target.value })} />
    </div>
  </>
);

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [contactDetail, setContactDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  const emptyForm = { name: '', type: 'Customer', phone: '', email: '', address: '', notes: '' };
  const [formData, setFormData] = useState(emptyForm);
  const [editFormData, setEditFormData] = useState(emptyForm);

  const fetchContacts = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/contacts');
      setContacts(res.data);
    } catch (err) {
      console.error('Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const fetchContactDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await axios.get(`http://localhost:5000/api/contacts/${id}`);
      setContactDetail(res.data);
    } catch (err) {
      console.error('Failed to fetch contact detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenDetail = (contact) => {
    setSelectedContact(contact);
    fetchContactDetail(contact.id);
    setDetailOpen(true);
  };

  const handleOpenEdit = (e, contact) => {
    e.stopPropagation();
    setSelectedContact(contact);
    setEditFormData({
      name: contact.name || '',
      type: contact.type || 'Customer',
      phone: contact.phone || '',
      email: contact.email || '',
      address: contact.address || '',
      notes: contact.notes || '',
    });
    setEditModalOpen(true);
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/contacts', formData);
      setAddModalOpen(false);
      setFormData(emptyForm);
      fetchContacts();
    } catch (err) {
      alert('Error saving contact');
    }
  };

  const handleEditContact = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:5000/api/contacts/${selectedContact.id}`, editFormData);
      setEditModalOpen(false);
      if (isDetailOpen) fetchContactDetail(selectedContact.id);
      fetchContacts();
    } catch (err) {
      alert('Error updating contact');
    }
  };

  const handleDeleteContact = async (id) => {
    if (window.confirm('Delete this contact? This cannot be undone.')) {
      try {
        await axios.delete(`http://localhost:5000/api/contacts/${id}`);
        fetchContacts();
        setDetailOpen(false);
      } catch (err) {
        alert(err.response?.data?.error || 'Error deleting contact');
      }
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`http://localhost:5000/api/contacts/${selectedContact.id}/payments`, {
        transaction_id: selectedTransaction?.id || null,
        amount: parseFloat(paymentAmount),
        note: paymentNote
      });
      setPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentNote('');
      setSelectedTransaction(null);
      fetchContactDetail(selectedContact.id);
      fetchContacts();
    } catch (err) {
      alert('Error recording payment');
    }
  };

  const generatePDF = (contact, detail) => {
    const trans = detail?.transactions || [];
    const summary = detail?.summary || {};
    const rows = trans.map(t => `
      <tr>
        <td>${new Date(t.date).toLocaleDateString()}</td>
        <td>${t.item_name}</td>
        <td>${t.category}</td>
        <td>${t.quantity} ${t.unit}s</td>
        <td>₹${t.unit_price}</td>
        <td>₹${t.total_price}</td>
        <td>₹${t.amount_paid}</td>
        <td style="color:${t.total_price - t.amount_paid > 0 ? '#dc2626' : '#16a34a'}">
          ₹${(t.total_price - t.amount_paid).toFixed(2)}
        </td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Contact Statement - ${contact.name}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; }
          h1 { color: #0891b2; font-size: 24px; }
          h2 { font-size: 16px; color: #475569; margin-top: 0; }
          .info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 20px 0; padding: 16px; background: #f8fafc; border-radius: 8px; }
          .info p { margin: 4px 0; font-size: 13px; }
          .summary { display: flex; gap: 24px; margin: 20px 0; }
          .card { padding: 16px; border-radius: 8px; flex: 1; text-align: center; }
          .card.green { background: #f0fdf4; }
          .card.red { background: #fef2f2; }
          .card.blue { background: #eff6ff; }
          .card strong { display: block; font-size: 20px; }
          .card span { font-size: 12px; color: #6B7280; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th { background: #0891b2; color: white; padding: 8px 12px; text-align: left; }
          td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; }
          tr:nth-child(even) { background: #f8fafc; }
          .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <h1>📋 Account Statement</h1>
        <h2>${contact.type} Report</h2>
        <div class="info">
          <p><strong>${contact.name}</strong></p>
          <p> ${contact.phone || 'N/A'}</p>
          <p>📧 ${contact.email || 'N/A'}</p>
          <p>📍 ${contact.address || 'N/A'}</p>
        </div>
        <div class="summary">
          <div class="card blue"><strong>₹${(summary.total_billed || 0).toFixed(2)}</strong><span>Total Billed</span></div>
          <div class="card green"><strong>₹${(summary.total_paid || 0).toFixed(2)}</strong><span>Amount Paid</span></div>
          <div class="card red"><strong>₹${(summary.balance_due || 0).toFixed(2)}</strong><span>Balance Due</span></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Item</th><th>Category</th><th>Qty</th>
              <th>Rate</th><th>Total</th><th>Paid</th><th>Balance</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="footer">Generated on ${new Date().toLocaleDateString()} | Tiles, Marble & Granite Shop</div>
      </body>
      </html>
    `;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const filteredContacts = contacts.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone?.includes(searchTerm);
    const matchType = typeFilter === 'All' || c.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="relative w-full h-full">
      <div className="space-y-10 animate-fade-in-up pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black text-white tracking-tight font-display">
              Contact <span className="text-primary-400">Directory</span>
            </h1>
            <p className="text-slate-400 mt-2 font-medium">Manage your customers and suppliers and their balances</p>
          </div>
          <button
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black rounded-2xl hover:scale-105 transition-all shadow-xl shadow-primary-500/20 active:scale-95 group"
          >
            <UserPlus className="w-6 h-6 group-hover:rotate-12 transition-transform" />
            Add New Contact
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-6 p-6 glass-dark rounded-[32px] border border-white/5 shadow-2xl">
          <div className="relative flex-1 group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-primary-500/50 w-5 h-5 group-focus-within:text-primary-400 transition-colors" />
            <input
              type="text"
              placeholder="Search by name or phone..."
              className="w-full pl-14 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none text-white font-medium placeholder:text-white/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1.5 backdrop-blur-md">
            {['All', 'Customer', 'Supplier'].map(t => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                  typeFilter === t
                    ? t === 'Customer' ? "bg-cyan-500 text-white shadow-lg shadow-cyan-500/20"
                      : t === 'Supplier' ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20"
                      : "bg-primary-500 text-obsidian-950 shadow-lg shadow-primary-500/20"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {t}s
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary-500" />
            <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px]">Loading contact data...</p>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="text-center py-32 glass-dark rounded-[40px] border border-white/5">
            <Users className="w-20 h-20 mx-auto mb-6 text-slate-700 opacity-20" />
            <p className="font-black text-slate-500 uppercase tracking-widest">No matching entities found</p>
            <p className="text-sm text-slate-600 mt-2">Initialize a new contact to bridge the gap.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredContacts.map(contact => (
              <div
                key={contact.id}
                onClick={() => handleOpenDetail(contact)}
                className="glass-ice p-8 rounded-[40px] border border-white shadow-2xl hover:border-primary-400/50 cursor-pointer transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/5 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
                <div className="flex items-start justify-between mb-8 relative z-10">
                  <div className="flex items-center gap-5">
                    <div className={cn(
                      "w-16 h-16 rounded-[24px] flex items-center justify-center text-2xl font-black shadow-lg border-2 transition-all group-hover:scale-110 group-hover:rotate-3",
                      contact.type === 'Customer' ? "bg-cyan-50 text-cyan-600 border-cyan-100" : "bg-purple-50 text-purple-600 border-purple-100"
                    )}>
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-black text-slate-800 text-lg tracking-tight group-hover:text-primary-600 transition-colors leading-none mb-2">{contact.name}</p>
                      <span className={cn(
                        "text-[10px] font-black uppercase px-3 py-1 rounded-full border tracking-widest",
                        contact.type === 'Customer' ? "bg-cyan-50 text-cyan-700 border-cyan-100" : "bg-purple-50 text-purple-700 border-purple-100"
                      )}>
                        {contact.type}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleOpenEdit(e, contact)}
                      className="p-3 text-slate-400 hover:text-primary-500 hover:bg-primary-50 rounded-2xl transition-all border border-transparent hover:border-primary-100"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <ChevronRight className="w-6 h-6 text-slate-300 group-hover:text-primary-500 group-hover:translate-x-2 transition-all" />
                  </div>
                </div>

                <div className="space-y-3 relative z-10">
                  {contact.phone && (
                    <p className="flex items-center gap-3 text-sm font-bold text-slate-500">
                      <Phone className="w-4 h-4 text-primary-500/50" /> {contact.phone}
                    </p>
                  )}
                  {contact.address && (
                    <p className="flex items-center gap-3 text-sm font-bold text-slate-400 truncate">
                      <MapPin className="w-4 h-4 text-slate-300" /> {contact.address}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-8 mt-8 border-t border-slate-100 relative z-10">
                  <div className="text-center">
                    <p className="text-sm font-black text-slate-700">₹{(contact.total_billed || 0).toFixed(2)}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Billed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black text-primary-600">₹{(contact.total_paid || 0).toFixed(2)}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Paid</p>
                  </div>
                  <div className="text-center">
                    <p className={cn(
                      "text-sm font-black",
                      contact.balance_due > 0 ? "text-red-500" : "text-emerald-600"
                    )}>₹{(contact.balance_due || 0).toFixed(2)}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Due</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-lg rounded-[40px] border border-white/10 shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between shrink-0 bg-white/5">
              <h2 className="text-2xl font-black text-white font-display uppercase tracking-tight">Onboard Entity</h2>
              <button onClick={() => setAddModalOpen(false)} className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all">
                <X className="w-7 h-7" />
              </button>
            </div>
            <form onSubmit={handleAddContact} className="p-10 space-y-6 overflow-y-auto custom-scrollbar">
              <ContactFormFields data={formData} setData={setFormData} />
              <button type="submit" className="w-full py-5 rounded-[24px] bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black text-lg shadow-xl shadow-primary-500/20 hover:scale-[1.02] transition-all active:scale-95">
                Commit Index
              </button>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-lg rounded-[40px] border border-white/10 shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between shrink-0 bg-white/5">
              <div>
                <h2 className="text-2xl font-black text-white font-display uppercase tracking-tight">Modify Registry</h2>
                <p className="text-[10px] font-black text-primary-400 mt-1 uppercase tracking-widest">Target: {selectedContact.name}</p>
              </div>
              <button onClick={() => setEditModalOpen(false)} className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all">
                <X className="w-7 h-7" />
              </button>
            </div>
            <form onSubmit={handleEditContact} className="p-10 space-y-6 overflow-y-auto custom-scrollbar">
              <ContactFormFields data={editFormData} setData={setEditFormData} />
              <button type="submit" className="w-full py-5 rounded-[24px] bg-gradient-to-r from-primary-400 to-primary-600 text-obsidian-950 font-black text-lg shadow-xl shadow-primary-500/20 hover:scale-[1.02] transition-all active:scale-95 flex items-center justify-center gap-3">
                <Save className="w-6 h-6" />
                Update Node
              </button>
            </form>
          </div>
        </div>
      )}

      {isDetailOpen && selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/70 backdrop-blur-xl animate-in fade-in duration-400">
          <div className="glass-ice w-full max-w-5xl rounded-[48px] border border-white shadow-[0_0_100px_rgba(0,0,0,0.3)] flex flex-col max-h-[94vh] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white/60">
              <div className="flex items-center gap-6">
                <div className={cn(
                  "w-20 h-20 rounded-[28px] flex items-center justify-center text-3xl font-black shadow-xl border-4",
                  selectedContact.type === 'Customer' ? "bg-cyan-50 text-cyan-600 border-cyan-100" : "bg-purple-50 text-purple-600 border-purple-100"
                )}>
                  {selectedContact.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight font-display mb-2">{selectedContact.name}</h2>
                  <div className="flex items-center gap-4">
                    {selectedContact.phone && <span className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white/80 px-3 py-1.5 rounded-xl shadow-sm border border-slate-100"><Phone className="w-4 h-4 text-primary-500" /> {selectedContact.phone}</span>}
                    {selectedContact.address && <span className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white/80 px-3 py-1.5 rounded-xl shadow-sm border border-slate-100"><MapPin className="w-4 h-4 text-slate-400" /> {selectedContact.address}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => contactDetail && generatePDF(selectedContact, contactDetail)}
                  className="flex items-center gap-2 px-6 py-3.5 bg-white border border-slate-200 text-slate-700 font-black rounded-2xl hover:bg-slate-50 hover:border-primary-200 transition-all text-[11px] uppercase tracking-widest shadow-sm"
                >
                  <Download className="w-4 h-4" /> Export Report
                </button>
                <div className="w-px h-10 bg-slate-200 mx-1" />
                <button
                  onClick={() => { setSelectedTransaction(null); setPaymentModalOpen(true); }}
                  className="flex items-center gap-3 px-8 py-3.5 bg-emerald-500 text-white font-black rounded-2xl hover:bg-emerald-600 hover:scale-105 transition-all text-[11px] uppercase tracking-widest shadow-lg shadow-emerald-500/20"
                >
                  <IndianRupee className="w-4 h-4" /> Settlement
                </button>
                <button onClick={() => setDetailOpen(false)} className="p-3 text-slate-400 hover:bg-slate-100 rounded-2xl transition-all">
                  <X className="w-8 h-8" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-10 space-y-10 custom-scrollbar">
              {detailLoading ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <Loader2 className="w-16 h-16 animate-spin text-primary-500" />
                  <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px]">Reconstructing terminal...</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-6">
                    <div className="p-8 glass-dark rounded-[32px] border border-white/5 shadow-xl group">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 group-hover:text-primary-400 transition-colors">Cumulative Volume</p>
                      <p className="text-2xl font-black text-white tracking-tighter">₹{(contactDetail?.summary?.total_billed || 0).toFixed(2)}</p>
                    </div>
                    <div className="p-8 glass-dark rounded-[32px] border border-white/5 shadow-xl group">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 group-hover:text-emerald-400 transition-colors">Settle Flux</p>
                      <p className="text-2xl font-black text-emerald-400 tracking-tighter">₹{(contactDetail?.summary?.total_paid || 0).toFixed(2)}</p>
                    </div>
                    <div className={cn("p-8 rounded-[32px] border shadow-xl group transition-all", contactDetail?.summary?.balance_due > 0 ? "bg-obsidian-950 border-red-500/20" : "bg-obsidian-950 border-emerald-500/20")}>
                      <p className={cn("text-[10px] font-black uppercase tracking-[0.2em] mb-3", contactDetail?.summary?.balance_due > 0 ? "text-red-400 group-hover:text-red-300" : "text-emerald-400 group-hover:text-emerald-300")}>
                        {contactDetail?.summary?.balance_due > 0 ? "Residual Debt" : "Registry Balanced"}
                      </p>
                      <p className={cn("text-2xl font-black tracking-tighter", contactDetail?.summary?.balance_due > 0 ? "text-red-400 animate-pulse-subtle" : "text-emerald-400")}>
                        ₹{(contactDetail?.summary?.balance_due || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="animate-fade-in-up delay-200">
                    <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3 font-display uppercase tracking-tight">
                      <FileText className="w-6 h-6 text-primary-500" />
                      Interaction Log
                      <span className="text-[10px] font-black bg-slate-100 text-slate-400 px-3 py-1 rounded-full tracking-widest border border-slate-200 ml-2">
                        {contactDetail?.transactions?.length || 0} ITEMS
                      </span>
                    </h3>
                    <div className="space-y-4">
                      {(contactDetail?.transactions || []).length === 0 ? (
                        <div className="text-center py-20 bg-slate-50/50 rounded-[32px] border border-slate-100 border-dashed">
                          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-slate-200" />
                          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No activity clusters detected</p>
                        </div>
                      ) : (
                        contactDetail.transactions.map(t => {
                          const balance = t.total_price - t.amount_paid;
                          return (
                            <div key={t.id} className="flex items-center gap-6 p-6 bg-white/80 rounded-[28px] border border-slate-100 hover:border-primary-400 transition-all shadow-sm group hover:shadow-xl hover:-translate-y-1">
                              <div className={cn(
                                "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-transform group-hover:rotate-6",
                                t.type === 'Sale' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-indigo-50 text-indigo-600 border-indigo-100"
                              )}>
                                {t.type === 'Sale' ? <ArrowUpRight className="w-7 h-7" /> : <ArrowDownLeft className="w-7 h-7" />}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                                  <p className="font-black text-slate-800 tracking-tight leading-none">{t.item_name}</p>
                                  <span className="text-[9px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md uppercase tracking-wider border border-slate-200">{t.category}</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] leading-none">
                                  {new Date(t.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })} · {parseFloat(t.quantity).toFixed(2)} UNITS @ ₹{parseFloat(t.unit_price).toFixed(2)}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className={cn("text-xl font-black tracking-tighter leading-none mb-2", t.type === 'Sale' ? "text-emerald-600" : "text-indigo-600")}>
                                  ₹{parseFloat(t.total_price).toFixed(2)}
                                </p>
                                <div className="flex flex-col items-end gap-1">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-100">CLEARED: ₹{parseFloat(t.amount_paid).toFixed(2)}</p>
                                  {balance > 0 ? (
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setSelectedTransaction(t); setPaymentModalOpen(true); }}
                                      className="text-[10px] text-red-500 font-black uppercase tracking-widest hover:text-red-600 transition-colors underline flex items-center gap-1"
                                    >
                                      INVOICE DUE ₹{balance.toFixed(2)} <ArrowUpRight className="w-3 h-3" />
                                    </button>
                                  ) : (
                                    <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest flex items-center gap-1">
                                      <CheckCircle className="w-3.5 h-3.5" /> AUDIT PASSED
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="glass-dark w-full max-w-md rounded-[40px] border border-white/10 shadow-[0_0_80px_rgba(16,185,129,0.15)] animate-in zoom-in-95 duration-300 overflow-hidden">
            <div className="px-10 py-8 border-b border-white/5 bg-white/5 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-white font-display uppercase tracking-tight">Post Payment</h2>
                <p className="text-[10px] font-bold text-emerald-400 mt-2 uppercase tracking-widest flex items-center gap-2">
                  < IndianRupee className="w-3 h-3" />
                  {selectedTransaction ? `Target ID: ${selectedTransaction.item_name}` : `Bulk Settlement`}
                </p>
              </div>
              <button onClick={() => { setPaymentModalOpen(false); setSelectedTransaction(null); }} className="p-3 text-slate-400 hover:text-white hover:bg-white/10 rounded-2xl transition-all">
                <X className="w-7 h-7" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-10 space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between items-end mb-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Quantum Value (₹)</label>
                  {selectedTransaction && (
                    <span className="text-[9px] font-black text-red-400 uppercase tracking-widest">MAX DUE: ₹{(selectedTransaction.total_price - selectedTransaction.amount_paid).toFixed(2)}</span>
                  )}
                </div>
                <input
                  type="number" step="0.01" required
                  className="w-full px-6 py-5 rounded-[24px] bg-white/5 border border-white/10 outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 font-black text-emerald-400 text-2xl tracking-tighter"
                  placeholder="0.00"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Transaction Meta</label>
                <input
                  className="w-full px-6 py-4 rounded-[20px] bg-white/5 border border-white/10 outline-none focus:ring-4 focus:ring-primary-500/10 text-white font-medium placeholder:text-slate-600"
                  placeholder="Cash, UPI, Cheque, Wire..."
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                />
              </div>
              <button type="submit" className="w-full py-5 rounded-[24px] bg-emerald-500 text-obsidian-950 font-black text-lg shadow-xl shadow-emerald-500/20 hover:scale-[1.02] transition-all active:scale-95 mt-4">
                Verify & Settle
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Contacts;
