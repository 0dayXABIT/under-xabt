import React, { useState } from 'react';
import { Lock, Cpu } from 'lucide-react';

export default function RoomJoin({ onJoin, codename }) {
  const [code, setCode] = useState("");

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0d1117] p-6">
      <div className="glass-panel w-full max-w-md p-8 border border-[#30363d] rounded-xl shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-block p-3 bg-green-500/10 rounded-full mb-4">
            <Lock className="text-green-500 w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Channel Handshake</h2>
          <p className="text-slate-400 text-sm mt-2">Authenticated as <span className="text-green-500 font-mono">{codename}</span></p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest ml-1">Shared Code Word</label>
            <div className="relative mt-2">
              <span className="absolute left-3 top-2.5 text-slate-600"><Cpu size={16}/></span>
              <input 
                className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg pl-10 pr-4 py-2.5 focus:border-green-500 outline-none transition-all font-mono"
                placeholder="Enter secret word..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
          </div>
          
          <button 
            onClick={() => onJoin(code)}
            className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-green-900/20"
          >
            Establish Secure Link
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-[#30363d] flex items-center justify-between opacity-50">
          <span className="text-[10px] font-mono tracking-tighter">Status: Waiting_for_Peer</span>
          <span className="text-[10px] font-mono tracking-tighter">Encryption: AES-256</span>
        </div>
      </div>
    </div>
  );
}