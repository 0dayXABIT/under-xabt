import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Fingerprint } from 'lucide-react';

export default function Auth({ onAuth }) {
  const [codename, setCodename] = useState('');
  const [passphrase, setPassphrase] = useState('');

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6 selection:bg-white/10">
      {/* Subtle Background Radial Gradient */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="bg-[#111111] border border-white/5 rounded-2xl p-10 shadow-2xl backdrop-blur-sm">
          
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center mb-10">
            <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mb-4">
              <Shield size={24} className="text-white/80" />
            </div>
            <h1 className="text-white text-xl font-medium tracking-tight">Welcome back</h1>
            <p className="text-zinc-500 text-sm mt-1">Identify yourself to access the secure channel</p>
          </div>

          {/* Form */}
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-zinc-400 ml-1">Codename</label>
              <div className="relative">
                <Fingerprint className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                <input 
                  type="text"
                  placeholder="e.g. ghost-zero"
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm outline-none focus:border-white/20 focus:bg-white/[0.05] transition-all"
                  value={codename}
                  onChange={(e) => setCodename(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-zinc-400 ml-1">Passphrase</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                <input 
                  type="password"
                  placeholder="Enter secret passphrase"
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white text-sm outline-none focus:border-white/20 focus:bg-white/[0.05] transition-all"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                />
              </div>
            </div>

            <button 
              onClick={() => onAuth(codename, passphrase)}
              className="w-full bg-white text-black font-semibold py-3.5 rounded-xl mt-4 hover:bg-zinc-200 active:scale-[0.98] transition-all duration-200 text-sm shadow-lg shadow-white/5"
            >
              Sign In
            </button>
          </div>

          {/* Security Footer */}
          <div className="mt-8 pt-8 border-t border-white/5 flex items-center justify-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/50 animate-pulse" />
            <span className="text-[11px] text-zinc-600 uppercase tracking-widest font-semibold">
              End-to-end Encrypted
            </span>
          </div>
        </div>
        
        <p className="text-center text-zinc-600 text-[12px] mt-6">
          Authorized access only. All activities are logged.
        </p>
      </motion.div>
    </div>
  );
}