
import React, { useState, useMemo, useEffect } from 'react';
import { WaitlistEntry, WaitlistStatus } from '../types';
import StatusBadge from './StatusBadge';
import { generateSMSNotification, getManagementInsight } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface AdminDashboardProps {
  entries: WaitlistEntry[];
  onUpdateStatus: (id: string, status: WaitlistStatus) => void;
  onDelete: (id: string) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ entries, onUpdateStatus, onDelete }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<WaitlistStatus | 'ALL'>('ALL');
  const [smsPreview, setSmsPreview] = useState<{ id: string; msg: string; phone: string; name: string } | null>(null);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [isGeneratingSms, setIsGeneratingSms] = useState(false);

  const filteredEntries = useMemo(() => {
    return entries
      .filter(e => filter === 'ALL' || e.status === filter)
      .filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.phone.includes(search))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [entries, filter, search]);

  const { stats, avgWait, seatedTodayCount, seatedTodayGuests, activeWaiting } = useMemo(() => {
    const seated = entries.filter(e => e.status === WaitlistStatus.SEATED);
    const active = entries.filter(e => e.status === WaitlistStatus.WAITING).length;
    
    // Calculate total guests seated today (sum of party sizes)
    const totalGuests = seated.reduce((sum, entry) => sum + entry.partySize, 0);

    // Calculate average wait time (minutes) for seated guests
    let totalWaitMs = 0;
    seated.forEach(entry => {
      if (entry.seatedAt) {
        totalWaitMs += new Date(entry.seatedAt).getTime() - new Date(entry.createdAt).getTime();
      }
    });
    
    const avgWaitMinutes = seated.length > 0 ? Math.round(totalWaitMs / seated.length / 60000) : 0;

    const chartData = [
      { name: 'Waiting', count: active, color: '#f59e0b' },
      { name: 'Notified', count: entries.filter(e => e.status === WaitlistStatus.NOTIFIED).length, color: '#3b82f6' },
      { name: 'Seated', count: seated.length, color: '#10b981' },
      { name: 'Cancelled', count: entries.filter(e => e.status === WaitlistStatus.CANCELLED).length, color: '#f43f5e' },
    ];

    return { 
      stats: chartData, 
      avgWait: avgWaitMinutes, 
      seatedTodayCount: seated.length,
      seatedTodayGuests: totalGuests,
      activeWaiting: active
    };
  }, [entries]);

  useEffect(() => {
    if (entries.length > 0) {
      getManagementInsight({ seatedToday: seatedTodayCount, avgWait, activeWaiting }).then(setAiInsight);
    }
  }, [seatedTodayCount, avgWait, activeWaiting, entries.length]);

  const exportData = () => {
    const headers = ['ID', 'Name', 'Phone', 'Party Size', 'Status', 'Created At', 'Notified At', 'Seated At'];
    const csvContent = [
      headers.join(','),
      ...entries.map(e => [
        e.id,
        `"${e.name}"`,
        e.phone,
        e.partySize,
        e.status,
        `"${e.createdAt}"`,
        e.notifiedAt ? `"${e.notifiedAt}"` : '',
        e.seatedAt ? `"${e.seatedAt}"` : ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `restaurant_waitlist_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNotify = async (entry: WaitlistEntry) => {
    setIsGeneratingSms(true);
    const msg = await generateSMSNotification(entry);
    setSmsPreview({ id: entry.id, msg, phone: entry.phone, name: entry.name });
    setIsGeneratingSms(false);
  };

  const confirmSMS = (id: string) => {
    onUpdateStatus(id, WaitlistStatus.NOTIFIED);
    setSmsPreview(null);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header with Branding and Export */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Waitlist Dashboard</h1>
          <p className="text-slate-500 text-sm">Real-time restaurant operations and analytics</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportData}
            className="flex items-center px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-semibold transition-all border border-indigo-100 shadow-sm text-sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export All Data (.CSV)
          </button>
        </div>
      </div>

      {/* AI Insight Banner */}
      {aiInsight && (
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-4 rounded-xl shadow-lg shadow-indigo-100 flex items-center space-x-4 text-white animate-in slide-in-from-top-2 duration-500">
          <div className="bg-white/20 p-2 rounded-lg shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <p className="text-sm font-medium leading-tight">
            <span className="font-bold opacity-80 uppercase text-[10px] block tracking-widest mb-0.5">Gemini Operation Insight</span>
            {aiInsight}
          </p>
        </div>
      )}

      {/* Primary Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Waiting Now</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-black text-amber-500">{activeWaiting}</span>
            <span className="text-slate-400 font-semibold text-sm">Parties</span>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Parties Seated Today</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-black text-emerald-500">{seatedTodayCount}</span>
            <span className="text-slate-400 font-semibold text-sm">Groups</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Total Guests Seated</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-black text-violet-500">{seatedTodayGuests}</span>
            <span className="text-slate-400 font-semibold text-sm">People</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Avg. Wait Time</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-4xl font-black text-indigo-600">{avgWait}</span>
            <span className="text-slate-400 font-semibold text-sm">Min</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Visualization */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-full">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-lg font-bold text-slate-800">Queue Status</h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded">Live Data</span>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats} layout="vertical" margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} style={{fontSize: '11px', fontWeight: '600', fill: '#64748b'}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}} 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={28}>
                  {stats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Waitlist Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50">
            <div className="relative w-full sm:w-72">
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input 
                type="text" 
                placeholder="Search guest name or phone..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
              {(['ALL', ...Object.values(WaitlistStatus)] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all border ${
                    filter === s 
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                      : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {s === 'ALL' ? 'Everything' : s}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/80 text-slate-400 text-[10px] font-black uppercase tracking-[0.15em]">
                  <th className="px-6 py-4">Guest Info</th>
                  <th className="px-6 py-4">Party</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Time in Queue</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map(entry => {
                  const waitTime = entry.seatedAt 
                    ? Math.round((new Date(entry.seatedAt).getTime() - new Date(entry.createdAt).getTime()) / 60000)
                    : Math.round((new Date().getTime() - new Date(entry.createdAt).getTime()) / 60000);

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{entry.name}</span>
                          <span className="text-xs text-slate-400 font-medium">{entry.phone}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-600 font-bold text-xs inline-flex items-center">
                          <svg className="w-3 h-3 mr-1 opacity-40" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                          </svg>
                          {entry.partySize}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={entry.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-700">{waitTime}m</span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {entry.status === WaitlistStatus.WAITING && (
                            <button 
                              onClick={() => handleNotify(entry)}
                              disabled={isGeneratingSms}
                              className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all border border-transparent hover:border-indigo-100 disabled:opacity-50"
                              title="Notify Guest Table Ready"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                              </svg>
                            </button>
                          )}
                          {entry.status === WaitlistStatus.NOTIFIED && (
                            <button 
                              onClick={() => onUpdateStatus(entry.id, WaitlistStatus.SEATED)}
                              className="p-2.5 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all border border-transparent hover:border-emerald-100"
                              title="Confirm Seating"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                              </svg>
                            </button>
                          )}
                          <button 
                            onClick={() => onDelete(entry.id)}
                            className="p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                            title="Remove from list"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredEntries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                          <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                          </svg>
                        </div>
                        <p className="text-slate-400 font-medium text-sm">No guests found for this filter</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SMS Notification Modal */}
      {smsPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md transition-all">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="bg-indigo-600 p-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-80">Message To Guest</span>
                <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">{smsPreview.phone}</span>
              </div>
              <h3 className="text-xl font-bold">Ready to Notify?</h3>
            </div>
            <div className="p-6">
              <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl relative mb-6">
                <div className="absolute -top-2 left-4 w-4 h-4 bg-slate-50 rotate-45 border-l border-t border-slate-100"></div>
                <p className="text-slate-700 leading-relaxed font-medium italic text-sm">
                  "{smsPreview.msg}"
                </p>
              </div>
              
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => confirmSMS(smsPreview.id)}
                  className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all flex items-center justify-center group"
                >
                  <svg className="w-5 h-5 mr-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Send SMS Now
                </button>
                <button 
                  onClick={() => setSmsPreview(null)}
                  className="w-full py-3 text-slate-400 font-bold hover:text-slate-600 transition-all text-sm"
                >
                  Cancel & Go Back
                </button>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-100">
              <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest">
                AI Powered by Gemini 3 Flash
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
