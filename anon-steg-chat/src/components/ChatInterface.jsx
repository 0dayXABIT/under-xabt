import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, ShieldAlert, Search } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [isPanic, setIsPanic] = useState(false); 
  const [nukeCountdown, setNukeCountdown] = useState(null);

  const mediaRecorder = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef();

  // --- UNIVERSAL PANIC TOGGLE ---
  const togglePanic = () => setIsPanic(prev => !prev);

  // Keyboard Trigger (PC)
  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === "Escape") togglePanic(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isPanic) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, viewedMessages, isPanic]);

  // --- STEALTH GOOGLE INTERFACE ---
  if (isPanic) {
    return (
      <div 
        className="fixed inset-0 bg-white z-[9999] flex flex-col font-sans text-gray-900 select-none animate-in fade-in duration-200"
        onDoubleClick={togglePanic} // Double tap anywhere to return
      >
        <div className="border-b p-4 flex items-center gap-4 md:gap-8 shadow-sm">
          <div className="text-2xl md:text-4xl font-bold flex shrink-0">
            <span className="text-blue-500">G</span><span className="text-red-500">o</span><span className="text-yellow-500">o</span><span className="text-blue-500">g</span><span className="text-green-500">l</span><span className="text-red-500">e</span>
          </div>
          <div className="flex-1 max-w-2xl relative">
            <div className="w-full h-10 md:h-12 border rounded-full shadow-sm flex items-center px-4 md:px-6 gap-3 border-gray-200">
              <Search size={16} className="text-gray-400" />
              <input readOnly value="Cybersecurity best practices 2026" className="flex-1 outline-none text-xs md:text-sm bg-transparent" />
            </div>
          </div>
        </div>
        <div className="max-w-4xl w-full mx-auto px-6 md:px-20 py-8 md:py-12 space-y-8 md:space-y-12">
          <div className="space-y-1">
            <p className="text-[10px] md:text-sm text-gray-500 italic">About 8,420,000 results (0.42 seconds)</p>
            <h3 className="text-lg md:text-xl text-blue-800 hover:underline cursor-pointer">Top 10 Cybersecurity Trends in 2026</h3>
            <p className="text-xs md:text-sm text-gray-700 leading-relaxed">As threats evolve, organizations are shifting towards Zero Trust architectures and AI-driven threat detection to secure sensitive data assets...</p>
          </div>
          <div className="space-y-1">
            <h3 className="text-lg md:text-xl text-blue-800 hover:underline cursor-pointer">How to secure your home network from hackers</h3>
            <p className="text-xs md:text-sm text-gray-700 leading-relaxed">Ensure your firmware is up to date and use WPA3 encryption for your wireless access points. Changing default credentials is the first step...</p>
          </div>
        </div>
        <div className="mt-auto p-6 text-[8px] text-gray-200 text-center">
          Double-tap anywhere to restore secure session.
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full max-w-[1600px] mx-auto bg-black md:border-x border-white/5 relative font-sans overflow-hidden select-none">
      
      {/* HEADER */}
      <header className="px-6 py-5 md:py-8 bg-black border-b border-white/5 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          {/* PANIC TRIGGER FOR MOBILE: Double Click the Icon */}
          <div 
            onDoubleClick={togglePanic}
            className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 border border-green-500/20 active:scale-90 transition-transform cursor-pointer"
          >
            <Zap size={22} fill="currentColor" />
          </div>
          <h1 className="text-xs md:text-sm font-black tracking-[0.2em] text-white uppercase italic">UNDERWORLD v4.5</h1>
        </div>
        <div className="flex items-center gap-3 md:gap-4">
          <button onClick={() => { if(window.confirm("NUKE SYSTEM?")) setNukeCountdown(5); }} className="p-2.5 md:p-3 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20 hover:bg-red-600 hover:text-white transition-all"><Trash2 size={18} /></button>
          <div className="h-6 w-[1px] bg-white/10 mx-1 md:mx-2"></div>
          {peerJoined && <button onClick={onStartCall} className="p-2.5 md:p-3 bg-white/5 text-green-500 rounded-xl border border-white/10 hover:scale-110"><Phone size={18} /></button>}
        </div>
      </header>

      {/* CHAT AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-12 space-y-6 md:space-y-10 bg-zinc-950 scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group`}>
              <div className={`w-8 h-8 md:w-11 md:h-11 rounded-lg md:rounded-2xl flex items-center justify-center shrink-0 border ${isOwn ? 'bg-green-600/20 border-green-500/30 text-green-500' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}><User size={16} /></div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[75%]`}>
                <div className="flex items-center gap-2 mb-1 px-1">
                   <span className="text-[7px] md:text-[9px] text-zinc-600 font-black tracking-widest uppercase">{m.sender}</span>
                   {!isBurned && <button onClick={() => setViewedMessages(prev => new Set([...prev, m.id]))} className="opacity-0 group-hover:opacity-100 text-zinc-700 hover:text-red-500 transition-opacity"><Trash2 size={10} /></button>}
                </div>
                <div className={`p-4 md:p-6 rounded-2xl md:rounded-[30px] border transition-all duration-500 ${isBurned ? 'bg-zinc-900/10 border-dashed border-zinc-800 text-zinc-800 shadow-none' : (isOwn ? 'bg-green-600/10 border-green-500/20 text-white rounded-br-none shadow-lg' : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none shadow-xl')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[11px] md:text-[13px] font-bold"> <Flame size={14} /> Burned </div>
                  ) : m.type === 'file' ? (
                    <button onClick={() => setPreviewFile(m)} className="flex items-center gap-3">
                      {m.fileType.includes('image') ? <img src={m.data} className="w-10 h-10 rounded-lg blur-[5px]" /> : <FileText size={20} className="text-green-500" />}
                      <div className="text-left leading-tight"><p className="text-[11px] md:text-[13px] font-bold truncate max-w-[120px]">{m.fileName}</p><p className="text-[7px] md:text-[9px] text-zinc-500 uppercase font-black">Inspect Evidence</p></div>
                    </button>
                  ) : <p className="text-[14px] md:text-[16px] leading-relaxed font-medium">{m.content}</p>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* FOOTER */}
      <footer className="p-5 md:p-10 bg-black">
        <div className="max-w-4xl mx-auto flex gap-3 md:gap-4 items-center bg-zinc-900 p-2 md:p-3 rounded-[30px] md:rounded-[40px] border border-zinc-800 focus-within:border-green-600/40 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 md:p-5 text-zinc-600 hover:text-white"><Paperclip size={22} /></button>
          <button onMouseDown={() => {/* start recording logic */}} className={`p-3 md:p-5 transition-all rounded-full text-zinc-600 hover:text-green-500`}><Mic size={22}/></button>
          <input type="file" ref={fileInputRef} hidden />
          <input className="flex-1 bg-transparent py-3 md:py-5 text-sm md:text-[16px] outline-none text-zinc-100 placeholder:text-zinc-800 font-medium" placeholder="Deploy signal..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && inputText && (onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }), setInputText(""))} />
          <button onClick={() => inputText && (onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }), setInputText(""))} className="bg-green-600 p-4 md:p-5 rounded-[20px] md:rounded-[25px] text-white hover:bg-green-500 transition-all shadow-xl shadow-green-900/20"><Send size={22} /></button>
        </div>
      </footer>
    </div>
  );
}
