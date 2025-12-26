
import React, { useState } from 'react';
import { getSmartWaitEstimate } from '../services/geminiService';
import { WaitlistEntry } from '../types';

interface CustomerFormProps {
  onJoin: (name: string, phone: string, partySize: number) => void;
  currentQueue: WaitlistEntry[];
}

const CustomerForm: React.FC<CustomerFormProps> = ({ onJoin, currentQueue }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;
    onJoin(name, phone, partySize);
    setJoined(true);
  };

  const fetchEstimate = async () => {
    setLoading(true);
    const est = await getSmartWaitEstimate(currentQueue);
    setEstimate(est);
    setLoading(false);
  };

  React.useEffect(() => {
    fetchEstimate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (joined) {
    return (
      <div className="max-w-md mx-auto mt-12 p-8 bg-white rounded-2xl shadow-xl text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-2">You're on the list!</h2>
        <p className="text-slate-600 mb-6">We'll text you as soon as your table is ready.</p>
        <button 
          onClick={() => setJoined(false)}
          className="text-indigo-600 font-medium hover:underline"
        >
          Join another party
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-12 p-8 bg-white rounded-2xl shadow-xl border border-slate-100">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Join the Waitlist</h1>
        <p className="text-slate-500">Fast, easy, and we'll text you when we're ready.</p>
      </div>

      <div className="mb-6 p-4 bg-indigo-50 rounded-xl flex items-center justify-between border border-indigo-100">
        <span className="text-indigo-900 font-medium">Estimated Wait:</span>
        <span className="text-2xl font-bold text-indigo-600">
          {loading ? '...' : `${estimate} min`}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
          <input 
            type="text" 
            required
            placeholder="e.g. John Doe"
            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number</label>
          <input 
            type="tel" 
            required
            placeholder="(555) 000-0000"
            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Party Size</label>
          <div className="flex items-center space-x-4">
            <button 
              type="button"
              onClick={() => setPartySize(Math.max(1, partySize - 1))}
              className="w-12 h-12 flex items-center justify-center border border-slate-200 rounded-lg text-xl hover:bg-slate-50"
            >
              -
            </button>
            <span className="flex-1 text-center text-2xl font-bold text-slate-800">{partySize}</span>
            <button 
              type="button"
              onClick={() => setPartySize(partySize + 1)}
              className="w-12 h-12 flex items-center justify-center border border-slate-200 rounded-lg text-xl hover:bg-slate-50"
            >
              +
            </button>
          </div>
        </div>

        <button 
          type="submit"
          className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-[0.98]"
        >
          Add Me to the List
        </button>
      </form>
    </div>
  );
};

export default CustomerForm;
