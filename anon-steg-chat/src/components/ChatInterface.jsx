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

  useEffect(() => {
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
      
      {/* --- BACKGROUND GRADIENTS --- */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
      </div>

      {/* --- CALL OVERLAY --- */}
      <AnimatePresence>
        {(incomingCall || isCallActive) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm bg-[#111] border border-white/10 rounded-[32px] p-8 md:p-10 shadow-2xl flex flex-col items-center">
              <div className="relative mb-6">
                <div className={`w-20 h-20 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center ${!isCallActive && 'animate-pulse'}`}>
                  <User size={32} className="text-zinc-500" />
                </div>
              </div>
              <h2 className="text-lg font-medium mb-1">{isCallActive ? "Secure Session" : "Incoming..."}</h2>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500 mb-10">
                {isCallActive ? formatTime(callSeconds) : "Establishing Signal"}
              </p>
              <div className="flex gap-4 w-full">
                {!isCallActive ? (
                  <>
                    <button onClick={onEndCall} className="flex-1 py-4 bg-white/[0.03] border border-white/5 text-red-500 rounded-2xl transition-all active:scale-95 flex items-center justify-center"><PhoneOff size={22} /></button>
                    <button onClick={onStartCall} className="flex-1 py-4 bg-white text-black font-bold rounded-2xl transition-all active:scale-95 shadow-lg flex items-center justify-center"><Phone size={22} /></button>
                  </>
                ) : (
                  <button onClick={onEndCall} className="w-full py-4 bg-white/[0.03] border border-white/5 text-zinc-400 hover:text-white rounded-2xl font-bold text-[10px] tracking-widest uppercase transition-all">Terminate</button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- HEADER (Fixed for Mobile) --- */}
      <header className="pt-8 pb-4 px-5 md:px-10 border-b border-white/5 flex items-center justify-between bg-black/20 backdrop-blur-md shrink-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/[0.03] border border-white/10 rounded-xl flex items-center justify-center">
            <Shield size={16} className="text-zinc-400" />
          </div>
          <div>
            <h1 className="text-[13px] font-medium tracking-tight text-white leading-none">Secure Channel</h1>
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">{peerJoined ? "Live" : "Idle"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="h-9 px-4 bg-white text-black rounded-lg text-[9px] font-bold uppercase tracking-widest active:scale-95 flex items-center gap-2 shadow-lg">
              <Phone size={12} fill="black" /> Call
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-700 hover:text-red-500 transition-all"><Trash2 size={18} /></button>
        </div>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} animate-in fade-in slide-in-from-bottom-2`}>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/5 ${isOwn ? 'bg-white text-black' : 'bg-white/[0.03] text-zinc-600'}`}><User size={12} /></div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[82%]`}>
                <div className={`p-3.5 rounded-2xl border ${isBurned ? 'border-dashed border-zinc-900 text-zinc-800' : (isOwn ? 'bg-[#1a1a1a] border-white/5 text-zinc-100 rounded-br-none' : 'bg-[#111] border-white/5 text-zinc-300 rounded-bl-none')}`}>
                  {isBurned ? (
                    <span className="text-[9px] uppercase tracking-widest opacity-20">Shredded</span>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[150px]">
                      {m.fileType.includes('audio') ? (
                        <audio src={m.data} controls onEnded={() => burnEvidence(m.id)} className="h-7 w-full invert grayscale opacity-20" />
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-3 text-left">
                          <div className="w-10 h-10 bg-white/[0.03] rounded-lg flex items-center justify-center border border-white/5"><FileText size={16} /></div>
                          <p className="text-[11px] font-medium truncate max-w-[100px]">{m.fileName}</p>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[13.5px] leading-relaxed tracking-tight">{m.content}</p>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER (Fixed for Mobile Send Button) --- */}
      <footer className="p-4 md:p-8 pt-2 bg-transparent shrink-0">
        <div className="max-w-3xl mx-auto flex gap-2 items-center bg-[#111] p-1.5 rounded-2xl border border-white/5 focus-within:border-white/10 shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-2.5 text-zinc-700 hover:text-white transition-all"><Paperclip size={18} /></button>
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-2.5 rounded-xl transition-all ${isRecording ? 'text-red-500 bg-red-500/10' : 'text-zinc-700 hover:text-white'}`}><Mic size={18}/></button>
          
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
             const f = e.target.files[0]; if(!f) return;
             const r = new FileReader(); r.onload = (ev) => onSendMessage({ type:'file', fileType:f.type, fileName:f.name, data:ev.target.result, id:Math.random().toString(36).substr(2,9) });
             r.readAsDataURL(f); e.target.value = null;
          }} />
          
          <input className="flex-1 bg-transparent py-2.5 text-sm outline-none text-white placeholder:text-zinc-800" placeholder="Message..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-white p-2.5 rounded-xl text-black active:scale-90 transition-all shadow-lg flex items-center justify-center">
            <Send size={18} />
          </button>
        </div>
      </footer>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
