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
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef();

  // --- AUDIO EFFECTS PROTOCOL ---
  const playSound = (type) => {
    const sounds = {
      send: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
      burn: 'https://assets.mixkit.co/active_storage/sfx/159/159-preview.mp3',
      nuke: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'
    };
    new Audio(sounds[type]).play().catch(() => {});
  };

  // --- UNIVERSAL PANIC TOGGLE (ESC & DOUBLE CLICK) ---
  const togglePanic = () => setIsPanic(prev => !prev);

  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === "Escape") togglePanic(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // --- AUTO-SCROLL LOGIC ---
  useEffect(() => {
    if (!isPanic) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, viewedMessages, isPanic]);

  // --- METADATA STRIPPER & FILE HANDLER ---
  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const cleanData = canvas.toDataURL('image/jpeg', 0.8);
        onSendMessage({ type: 'file', fileType: file.type, fileName: `CLEAN_${file.name}`, data: cleanData, id: Math.random().toString(36).substr(2, 9) });
      };
    } else {
      const reader = new FileReader();
      reader.onload = (event) => onSendMessage({ type: 'file', fileType: file.type, fileName: file.name, data: event.target.result, id: Math.random().toString(36).substr(2, 9) });
      reader.readAsDataURL(file);
    }
    e.target.value = null;
  };

  // --- GLOBAL NUKE (WIPE SESSION) ---
  const triggerNuke = () => {
    if (window.confirm("CONFIRM TERMINATION OF ALL DATA?")) {
      setNukeCountdown(5);
      playSound('nuke');
      const timer = setInterval(() => {
        setNukeCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            window.location.reload();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  // --- STEALTH GOOGLE INTERFACE (PANIC MODE) ---
  if (isPanic) {
    return (
      <div onDoubleClick={togglePanic} className="fixed inset-0 bg-white z-[9999] flex flex-col font-sans text-gray-900 select-none animate-in fade-in duration-300">
        <div className="border-b p-4 md:p-6 flex items-center gap-4 md:gap-10 shadow-sm">
          <div className="text-3xl md:text-4xl font-bold flex shrink-0">
            <span className="text-blue-500">G</span><span className="text-red-500">o</span><span className="text-yellow-500">o</span><span className="text-blue-500">g</span><span className="text-green-500">l</span><span className="text-red-500">e</span>
          </div>
          <div className="flex-1 max-w-2xl relative">
            <div className="w-full h-10 md:h-12 border rounded-full shadow-sm flex items-center px-4 md:px-6 gap-3 border-gray-200">
              <Search size={18} className="text-gray-400" />
              <input readOnly value="Bug Bounty Tips for Beginners 2026" className="flex-1 outline-none text-xs md:text-sm bg-transparent" />
            </div>
          </div>
        </div>
        <div className="max-w-4xl w-full mx-auto px-6 md:px-24 py-10 md:py-16 space-y-10">
          <div className="space-y-1">
            <h3 className="text-lg md:text-xl text-blue-800 hover:underline cursor-pointer font-medium">How to Start Your Career in Ethical Hacking</h3>
            <p className="text-xs md:text-sm text-gray-600 leading-relaxed italic">Begin with networking fundamentals and Linux basics. Mastering OWASP Top 10 is crucial for any aspiring researcher...</p>
          </div>
          <div className="space-y-1">
            <h3 className="text-lg md:text-xl text-blue-800 hover:underline cursor-pointer font-medium">Best Platforms for Bug Bounty Hunters</h3>
            <p className="text-xs md:text-sm text-gray-600 leading-relaxed">Websites like HackerOne and Bugcrowd provide excellent opportunities for researchers to find vulnerabilities and get rewarded...</p>
          </div>
        </div>
        <div className="mt-auto p-10 text-[9px] text-gray-200 text-center uppercase tracking-widest">Double-tap to return to terminal</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full max-w-[1600px] mx-auto bg-black md:border-x border-white/5 relative font-sans overflow-hidden select-none">
      
      {/* NUKE OVERLAY */}
      {nukeCountdown !== null && (
        <div className="fixed inset-0 z-[700] bg-red-950/95 backdrop-blur-3xl flex items-center justify-center text-center p-6">
          <div>
            <ShieldAlert size={100} className="text-red-500 mx-auto animate-ping" />
            <h1 className="text-white font-black text-6xl md:text-8xl mt-10">NUKE {nukeCountdown}</h1>
            <p className="text-red-400 tracking-[0.5em] mt-6 uppercase font-bold text-xs">Purging encrypted buffers...</p>
          </div>
        </div>
      )}

      {/* FILE PREVIEW MODAL */}
      {previewFile && (
        <div className="fixed inset-0 z-[500] bg-black/98 flex flex-col items-center justify-center p-4 backdrop-blur-2xl">
          <div className="max-w-4xl w-full text-center relative">
            <button onClick={() => setPreviewFile(null)} className="absolute -top-12 right-0 text-white"><X size={32}/></button>
            <div className="bg-zinc-900 p-2 rounded-2xl border border-white/10 shadow-2xl">
              {previewFile.type.includes('image') ? (
                <img src={previewFile.data} className="max-h-[65vh] mx-auto rounded-xl object-contain" alt="evidence" />
              ) : (
                <div className="p-16"><FileText size={80} className="mx-auto text-green-500 mb-6"/><p className="text-white font-bold">{previewFile.fileName}</p></div>
              )}
            </div>
            <button onClick={() => { burnEvidence(previewFile.id); playSound('burn'); }} className="mt-8 px-12 py-5 bg-red-600 text-white font-black rounded-full flex items-center gap-4 mx-auto hover:bg-red-500 transition-all shadow-xl">
              <Flame size={22}/> SHRED EVIDENCE
            </button>
          </div>
        </div>
      )}

      {/* CALLING OVERLAY */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[600] bg-black/95 flex items-center justify-center p-6 backdrop-blur-xl">
          <div className="bg-[#0f0f0f] border border-green-500/20 p-12 md:p-16 rounded-[50px] text-center w-full max-w-md shadow-2xl">
            <div className="w-24 h-24 bg-green-600/10 rounded-full flex items-center justify-center mx-auto mb-10 border border-green-600/20 animate-pulse"><Phone size={48} className="text-green-500" /></div>
            <h2 className="text-white font-black text-3xl mb-12 tracking-tight text-green-500 italic uppercase">{isCallActive ? "SESSION ACTIVE" : "SIGNAL INBOUND"}</h2>
            <div className="flex justify-center gap-8">
              {!isCallActive ? (
                <><button onClick={onEndCall} className="p-8 bg-white/5 text-white rounded-full border border-white/10"><X size={32}/></button>
                <button onClick={onStartCall} className="p-8 bg-green-600 text-white rounded-full shadow-2xl shadow-green-900/40"><Phone size={32}/></button></>
              ) : <button onClick={onEndCall} className="w-full py-6 bg-red-600 text-white rounded-2xl font-black tracking-[0.3em] uppercase">Terminate Link</button>}
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="px-6 py-5 md:px-10 md:py-8 bg-black border-b border-white/5 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div onDoubleClick={togglePanic} className="w-10 h-10 md:w-12 md:h-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 border border-green-500/20 cursor-pointer active:scale-90 transition-transform shadow-[0_0_15px_rgba(34,197,94,0.1)]">
            <Zap size={24} fill="currentColor" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-xs md:text-sm font-black tracking-[0.3em] text-white uppercase italic">Underworld v5.0</h1>
            <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Encrypted Handshake</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={triggerNuke} className="p-3 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20 hover:bg-red-600 hover:text-white transition-all"><Trash2 size={18} /></button>
          <div className="h-6 w-[1px] bg-white/10"></div>
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-3 bg-white/5 text-green-500 rounded-xl border border-white/10 hover:scale-110 transition-transform"><Phone size={18} /></button>
          )}
          <div className={`px-4 py-1.5 rounded-full text-[9px] font-black tracking-widest border ${peerJoined ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-zinc-800 border-white/5 text-zinc-600'}`}>{peerJoined ? "• ACTIVE" : "IDLE"}</div>
        </div>
      </header>

      {/* CHAT AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-12 space-y-8 md:space-y-12 bg-zinc-950 scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 md:gap-5 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group animate-in fade-in slide-in-from-bottom-2`}>
              <div className={`w-9 h-9 md:w-11 md:h-11 rounded-xl md:rounded-2xl flex items-center justify-center shrink-0 border ${isOwn ? 'bg-green-600/20 border-green-500/30 text-green-500 shadow-lg' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}><User size={20} /></div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[75%]`}>
                <div className="flex items-center gap-3 mb-1.5 px-1">
                   <span className="text-[8px] md:text-[10px] text-zinc-600 font-black tracking-widest uppercase">{m.sender}</span>
                   {!isBurned && <button onClick={() => setViewedMessages(prev => new Set([...prev, m.id]))} className="opacity-0 group-hover:opacity-100 text-zinc-700 hover:text-red-500 transition-all"><Trash2 size={12} /></button>}
                </div>
                <div className={`p-5 md:p-7 rounded-2xl md:rounded-[35px] border transition-all duration-700 ${isBurned ? 'bg-zinc-900/10 border-dashed border-zinc-800 text-zinc-800 shadow-none' : (isOwn ? 'bg-green-600/10 border-green-500/20 text-white rounded-br-none shadow-[0_10px_30px_rgba(0,0,0,0.5)]' : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none shadow-2xl')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[12px] md:text-[14px] font-bold"> <Flame size={16} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <button onClick={() => setPreviewFile(m)} className="flex items-center gap-4 group/item">
                      {m.fileType.includes('image') ? <img src={m.data} className="w-12 h-12 rounded-lg blur-[5px] group-hover/item:blur-none transition-all" alt="thumb" /> : <FileText size={28} className="text-green-500" />}
                      <div className="text-left leading-tight"><p className="text-[12px] md:text-[14px] font-bold truncate max-w-[120px] md:max-w-[180px]">{m.fileName}</p><p className="text-[8px] md:text-[9px] text-zinc-500 uppercase font-black mt-1">Decrypt Payload</p></div>
                    </button>
                  ) : <p className="text-[15px] md:text-[17px] leading-relaxed font-medium">{m.content}</p>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* FOOTER */}
      <footer className="p-5 md:p-10 bg-black">
        <div className="max-w-4xl mx-auto">
          {inputText && (
            <div className="mb-3 flex gap-2 overflow-hidden opacity-40">
              {[...Array(6)].map((_, i) => (
                <span key={i} className="text-[8px] md:text-[10px] text-green-500 font-mono">0x{Math.floor(Math.random()*16777215).toString(16)}</span>
              ))}
            </div>
          )}
          <div className="flex gap-3 md:gap-5 items-center bg-zinc-900 p-2.5 md:p-4 rounded-[30px] md:rounded-[45px] border border-zinc-800 focus-within:border-green-600/40 transition-all shadow-2xl">
            <button onClick={() => fileInputRef.current.click()} className="p-3 md:p-5 text-zinc-600 hover:text-white transition-all"><Paperclip size={24} /></button>
            <button onMouseDown={() => { setIsRecording(true); /* start recorder logic here */ }} className={`p-3 md:p-5 transition-all rounded-full ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse scale-125' : 'text-zinc-600 hover:text-green-500'}`}><Mic size={24}/></button>
            <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
            <input className="flex-1 bg-transparent py-3 md:py-5 text-sm md:text-[17px] outline-none text-zinc-100 placeholder:text-zinc-800 font-medium" placeholder="Inject payload..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); playSound('send'); } }} />
            <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); playSound('send'); } }} className="bg-green-600 p-4 md:p-6 rounded-[22px] md:rounded-[30px] text-white hover:bg-green-500 transition-all shadow-xl shadow-green-900/30"><Send size={24} /></button>
          </div>
        </div>
      </footer>
    </div>
  );
}
