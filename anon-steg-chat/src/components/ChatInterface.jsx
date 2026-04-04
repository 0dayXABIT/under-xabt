import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Shield, Flame, PhoneOff, MoreHorizontal, MicOff, Volume2 } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [callSeconds, setCallSeconds] = useState(0);
  
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);
  const timerRef = useRef(null);

  // --- CALL TIMER ---
  useEffect(() => {
    if (isCallActive) {
      setCallSeconds(0);
      timerRef.current = setInterval(() => setCallSeconds(prev => prev + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setCallSeconds(0);
    }
    return () => clearInterval(timerRef.current);
  }, [isCallActive]);

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- SOUNDS ---
  const playSound = (type) => {
    const sounds = {
      send: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
      receive: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3',
    };
    new Audio(sounds[type]).play().catch(() => {});
  };

  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      lastMsg.sender === user.codename ? playSound('send') : playSound('receive');
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];
      mediaRecorder.current.ondataavailable = (e) => audioChunks.current.push(e.data);
      mediaRecorder.current.onstop = () => {
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({ 
          type: 'file', fileType: 'audio/webm', fileName: `Voice_${Date.now()}`, data: reader.result,
          id: Math.random().toString(36).substr(2, 9) 
        });
        reader.readAsDataURL(new Blob(audioChunks.current, { type: 'audio/webm' }));
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { alert("Mic required"); }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[1600px] mx-auto bg-[#0a0a0a] text-white font-sans overflow-hidden selection:bg-white/10 relative border-x border-white/5">
      
      {/* --- BACKGROUND GRADIENTS (From Auth) --- */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[30%] h-[30%] bg-blue-500/5 rounded-full blur-[100px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[30%] h-[30%] bg-emerald-500/5 rounded-full blur-[100px]" />
      </div>

      {/* --- CALL OVERLAY --- */}
      <AnimatePresence>
        {(incomingCall || isCallActive) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm bg-[#111] border border-white/5 rounded-[32px] p-10 shadow-2xl flex flex-col items-center">
              <div className="relative mb-8">
                <div className={`w-24 h-24 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center ${!isCallActive && 'animate-pulse'}`}>
                  <User size={40} className="text-zinc-500" />
                </div>
                {!isCallActive && <div className="absolute -inset-3 border border-emerald-500/20 rounded-full animate-ping" />}
              </div>
              <h2 className="text-lg font-medium tracking-tight mb-1">{isCallActive ? "Secure Session" : "Incoming Signal"}</h2>
              <div className="flex items-center gap-2 mb-12">
                <div className={`w-1.5 h-1.5 rounded-full ${isCallActive ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'}`} />
                <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500">
                  {isCallActive ? formatTime(callSeconds) : "Establishing..."}
                </span>
              </div>
              <div className="flex gap-4 w-full">
                {!isCallActive ? (
                  <>
                    <button onClick={onEndCall} className="flex-1 py-4 bg-white/[0.03] border border-white/5 text-zinc-400 rounded-2xl hover:bg-red-500/10 hover:text-red-500 transition-all"><PhoneOff size={22} /></button>
                    <button onClick={onStartCall} className="flex-1 py-4 bg-white text-black font-bold rounded-2xl hover:bg-zinc-200 transition-all shadow-lg shadow-white/5"><Phone size={22} /></button>
                  </>
                ) : (
                  <button onClick={onEndCall} className="w-full py-4 bg-white/[0.03] border border-white/5 text-zinc-400 hover:text-white rounded-2xl font-bold text-[11px] tracking-widest uppercase transition-all">End Handshake</button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- HEADER --- */}
      <header className="h-20 px-6 md:px-10 border-b border-white/5 flex items-center justify-between bg-black/20 backdrop-blur-md shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/[0.03] border border-white/10 rounded-xl flex items-center justify-center">
            <Shield size={18} className="text-zinc-400" />
          </div>
          <div>
            <h1 className="text-sm font-medium tracking-tight text-white">Secure Channel</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-zinc-800'}`} />
              <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-[0.1em]">{peerJoined ? "Identified" : "Searching"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="h-10 px-5 bg-white text-black rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-200 transition-all flex items-center gap-2">
              <Phone size={12} fill="black" /> Call
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2.5 text-zinc-700 hover:text-red-500 transition-all">
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      {/* --- MESSAGES --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 scrollbar-hide relative">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/5 ${isOwn ? 'bg-white text-black' : 'bg-white/[0.03] text-zinc-600'}`}>
                <User size={14} />
              </div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`p-4 rounded-2xl border transition-all duration-500 ${isBurned ? 'bg-transparent border-dashed border-zinc-900 text-zinc-800' : (isOwn ? 'bg-[#1a1a1a] border-white/5 text-zinc-100 rounded-br-none' : 'bg-[#111] border-white/5 text-zinc-300 rounded-bl-none')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-bold uppercase tracking-widest opacity-20"> <Flame size={12} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[180px]">
                      {m.fileType.includes('audio') ? (
                        <audio src={m.data} controls onEnded={() => burnEvidence(m.id)} className="h-8 w-full invert grayscale opacity-30" />
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-4 text-left group">
                          <div className="w-12 h-12 bg-white/[0.03] rounded-xl flex items-center justify-center border border-white/5 group-hover:bg-white group-hover:text-black transition-all">
                             <FileText size={20} />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-zinc-200">{m.fileName}</p>
                            <p className="text-[9px] text-zinc-500 uppercase mt-0.5 tracking-tight font-bold">Encrypted File</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[14px] leading-relaxed tracking-tight">{m.content}</p>}
                </div>
                <span className="text-[8px] text-zinc-700 font-bold uppercase mt-1.5 tracking-widest">{m.sender}</span>
              </div>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER INPUT --- */}
      <footer className="p-4 md:p-8 shrink-0 bg-transparent">
        <div className="max-w-3xl mx-auto flex gap-2 md:gap-4 items-center bg-[#111] p-1.5 rounded-2xl border border-white/5 focus-within:border-white/10 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 text-zinc-700 hover:text-white transition-all"><Paperclip size={18} /></button>
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3 rounded-xl transition-all ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse' : 'text-zinc-700 hover:text-white'}`}>
            <Mic size={18}/>
          </button>
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
             const f = e.target.files[0]; if(!f) return;
             const r = new FileReader(); r.onload = (ev) => onSendMessage({ type:'file', fileType:f.type, fileName:f.name, data:ev.target.result, id:Math.random().toString(36).substr(2,9) });
             r.readAsDataURL(f); e.target.value = null;
          }} />
          <input className="flex-1 bg-transparent py-3 text-sm outline-none text-white placeholder:text-zinc-800" placeholder="Type message..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-white p-3 rounded-xl text-black hover:bg-zinc-200 active:scale-95 transition-all shadow-lg shadow-white/5">
            <Send size={18} />
          </button>
        </div>
      </footer>

      {/* --- FILE PREVIEW --- */}
      <AnimatePresence>
        {previewFile && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1100] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-4">
            <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-500 hover:text-white"><X size={32}/></button>
            <div className="max-w-4xl w-full bg-[#111] p-2 rounded-3xl border border-white/5 overflow-hidden">
              {previewFile.type.includes('image') ? <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-2xl" alt="view" /> : <div className="p-20 text-center"><FileText size={80} className="mx-auto text-zinc-800 mb-6" /><p className="text-white font-medium">{previewFile.name}</p></div>}
            </div>
            <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-10 py-4 bg-red-600/10 text-red-500 border border-red-500/20 rounded-full font-bold text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all flex items-center gap-3">
              <Flame size={16} /> SHRED EVIDENCE
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
