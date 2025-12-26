
import React, { useState, useEffect } from 'react';
import CustomerForm from './components/CustomerForm';
import AdminDashboard from './components/AdminDashboard';
import { WaitlistEntry, WaitlistStatus } from './types';

const STORAGE_KEY = 'quicktable_waitlist_data';

const App: React.FC = () => {
  const [view, setView] = useState<'CUSTOMER' | 'ADMIN'>('CUSTOMER');
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setEntries(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse storage data", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  const addEntry = (name: string, phone: string, partySize: number) => {
    const newEntry: WaitlistEntry = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      phone,
      partySize,
      status: WaitlistStatus.WAITING,
      createdAt: new Date().toISOString(),
    };
    setEntries(prev => [...prev, newEntry]);
  };

  const updateStatus = (id: string, status: WaitlistStatus) => {
    setEntries(prev => prev.map(e => {
      if (e.id === id) {
        const update: Partial<WaitlistEntry> = { status };
        if (status === WaitlistStatus.NOTIFIED) update.notifiedAt = new Date().toISOString();
        if (status === WaitlistStatus.SEATED) update.seatedAt = new Date().toISOString();
        return { ...e, ...update };
      }
      return e;
    }));
  };

  const deleteEntry = (id: string) => {
    if (window.confirm('Are you sure you want to remove this guest from the list?')) {
      setEntries(prev => prev.filter(e => e.id !== id));
    }
  };

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md border-t border-slate-200 md:static md:bg-white md:border-t-0 md:border-b">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-around md:justify-between py-3 md:py-4">
          <div className="hidden md:flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xl">Q</div>
            <span className="text-xl font-bold tracking-tight">QuickTable</span>
          </div>
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => setView('CUSTOMER')}
              className={`px-6 py-2 rounded-lg font-bold transition-all flex items-center ${
                view === 'CUSTOMER' 
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <svg className="w-5 h-5 mr-2 md:hidden lg:inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Join List
            </button>
            <button 
              onClick={() => setView('ADMIN')}
              className={`px-6 py-2 rounded-lg font-bold transition-all flex items-center ${
                view === 'ADMIN' 
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <svg className="w-5 h-5 mr-2 md:hidden lg:inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Admin
            </button>
          </div>
          <div className="hidden md:block">
            <span className="text-sm font-medium text-slate-400">v1.0.0 Stable</span>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="animate-in fade-in duration-500">
        {view === 'CUSTOMER' ? (
          <div className="px-4">
            <CustomerForm 
              onJoin={addEntry} 
              currentQueue={entries.filter(e => e.status === WaitlistStatus.WAITING)} 
            />
          </div>
        ) : (
          <AdminDashboard 
            entries={entries} 
            onUpdateStatus={updateStatus} 
            onDelete={deleteEntry} 
          />
        )}
      </main>

      {/* Subtle background branding on desktop */}
      <div className="fixed inset-0 pointer-events-none -z-10 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
    </div>
  );
};

export default App;
