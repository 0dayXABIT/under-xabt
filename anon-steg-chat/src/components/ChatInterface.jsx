import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff, MoreHorizontal, MicOff, Volume2 } from 'lucide-react';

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

  // --- CALL TIMER ENGINE ---
  useEffect(() => {
    if (isCallActive) {
      setCallSeconds(0);
      timerRef.current = setInterval(() => {
        setCallSeconds(prev => prev + 1);
      }, 1000);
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

  // --- AUDIO NOTIFICATIONS ---
  const playSound = (type) => {
    const sounds = {
      send: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
      receive: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3',
    };
    const audio = new Audio(sounds[type]);
    audio.volume = 0.2;
    audio.play().catch(() => {});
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
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({ 
          type: 'file', fileType: 'audio/webm', fileName: `Audio_${Date.now()}`, data: reader.result,
          id: Math.random().toString(36).substr(2, 9) 
        });
        reader.readAsDataURL(audioBlob);
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { alert("Microphone access required."); }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[1600px] mx-auto bg-[#050505] text-[#f5f5f5] font-sans overflow-hidden select-none relative">
      
      {/* --- PREMIUM CALLING OVERLAY --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[1000] bg-black/70 backdrop-blur-3xl flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="w-full max-w-sm bg-[#111111] border border-white/10 rounded-[40px] p-10 shadow-2xl flex flex-col items-center">
            
            <div className="relative mb-10">
              <div className={`w-28 h-28 rounded-full bg-zinc-900 flex items-center justify-center border border-white/5 shadow-2xl ${!isCallActive && 'animate-pulse'}`}>
                <User size={48} className="text-zinc-600" />
              </div>
              {!isCallActive && (
                 <div className="absolute -inset-4 border border-white/5 rounded-full animate-ping opacity-10" />
              )}
            </div>

            <h2 className="text-xl font-bold tracking-tight mb-2">
              {isCallActive ? "Secure Line" : "Incoming Signal"}
            </h2>
            
            <div className="flex items-center gap-2 mb-14">
              <div className={`w-1.5 h-1.5 rounded-full ${isCallActive ? 'bg-green-500 animate-pulse' : 'bg-blue-500'}`} />
              <p className="text-[10px] font-black tracking-[0.3em] uppercase text-zinc-500">
                {isCallActive ? formatTime(callSeconds) : "Establishing..."}
              </p>
            </div>

            <div className="flex items-center gap-6 w-full">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="flex-1 h-16 bg-red-500/10 text-red-500 rounded-3xl flex items-center justify-center border border-red-500/10 hover:bg-red-500 hover:text-white transition-all">
                    <PhoneOff size={24} />
                  </button>
                  <button onClick={onStartCall} className="flex-1 h-16 bg-white text-black rounded-3xl flex items-center justify-center hover:bg-zinc-200 transition-all shadow-xl">
                    <Phone size={24} />
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-6 w-full">
                   <div className="flex justify-center gap-4">
                      <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-zinc-500 hover:text-white border border-white/5 cursor-pointer"><MicOff size={20}/></div>
                      <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-zinc-500 hover:text-white border border-white/5 cursor-pointer"><Volume2 size={20}/></div>
                      <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-zinc-500 hover:text-white border border-white/5 cursor-pointer"><MoreHorizontal size={20}/></div>
                   </div>
                   <button onClick={onEndCall} className="w-full h-16 bg-zinc-800 hover:bg-red-600 text-white rounded-3xl text-[11px] font-black tracking-[0.2em] transition-all uppercase">
                    Terminate Session
                   </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER (Clean & Minimal) --- */}
      <header className="h-20 px-6 md:px-10 border-b border-white/5 flex items-center justify-between bg-black/40 backdrop-blur-xl shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-zinc-500 border border-white/5">
            <Zap size={18} fill="currentColor" className="opacity-20" />
          </div>
          <div>
            <h1 className="text-[16px] font-bold tracking-tight text-white">Signal</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className={`w-1 h-1 rounded-full ${peerJoined ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-zinc-800'}`} />
              <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">{peerJoined ? "Encrypted" : "Offline"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="h-10 px-5 bg-white text-black rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-zinc-200 transition-all flex items-center gap-2 shadow-lg">
              <Phone size={12} fill="black" /> Call
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2.5 text-zinc-700 hover:text-red-500 transition-all">
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-transparent scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group animate-in fade-in slide-in-from-bottom-2`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/5 ${isOwn ? 'bg-zinc-100 text-black' : 'bg-zinc-900 text-zinc-600'}`}><User size={14} /></div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`p-4 rounded-2xl border transition-all duration-500 ${isBurned ? 'bg-transparent border-dashed border-zinc-900 text-zinc-900' : (isOwn ? 'bg-[#1a1a1a] border-white/5 text-zinc-100 rounded-br-none shadow-xl' : 'bg-[#111111] border-white/5 text-zinc-300 rounded-bl-none shadow-md')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-bold uppercase tracking-widest opacity-20"> <Flame size={12} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[180px]">
                      {m.fileType.includes('audio') ? (
                        <audio src={m.data} controls controlsList="nodownload" onEnded={() => burnEvidence(m.id)} className="h-8 w-full invert grayscale brightness-125 opacity-30" />
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-4 text-left group/file">
                          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/5 group-hover/file:bg-white group-hover/file:text-black transition-all">
                             <FileText size={20} />
                          </div>
                          <div className="leading-tight">
                            <p className="text-xs font-bold truncate max-w-[120px] text-zinc-200">{m.fileName}</p>
                            <p className="text-[9px] text-zinc-500 font-bold uppercase mt-1 tracking-tighter">Handshake Required</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[14px] leading-relaxed font-medium tracking-tight">{m.content}</p>}
                </div>
                <span className="text-[8px] text-zinc-800 font-bold uppercase mt-2 tracking-widest">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-4 animate-in zoom-in-95">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-600 hover:text-white transition-all"><X size={32}/></button>
          <div className="max-w-4xl w-full bg-[#111] p-2 rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
            {previewFile.type.includes('image') ? <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-2xl shadow-2xl" alt="full" /> : <div className="p-20 text-center"><FileText size={80} className="mx-auto text-zinc-800 mb-6" /><p className="text-white font-black">{previewFile.name}</p></div>}
          </div>
          <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-12 py-5 bg-red-600 text-white rounded-full font-black text-[10px] tracking-widest hover:bg-red-500 transition-all shadow-xl active:scale-95 flex items-center gap-3">
            <Flame size={16} /> PERMANENT SHRED
          </button>
        </div>
      )}

      {/* --- INPUT FOOTER --- */}
      <footer className="p-4 md:p-8 bg-transparent shrink-0">
        <div className="max-w-3xl mx-auto flex gap-2 md:gap-4 items-center bg-[#111111] p-1.5 rounded-2xl border border-white/5 focus-within:border-white/10 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 text-zinc-700 hover:text-zinc-200 transition-all"><Paperclip size={18} /></button>
          
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3 rounded-xl transition-all ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse' : 'text-zinc-700 hover:text-zinc-200'}`}
          >
            <Mic size={18}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
             const file = e.target.files[0]; if(!file) return;
             const r = new FileReader(); r.onload = (ev) => onSendMessage({ type:'file', fileType:file.type, fileName:file.name, data:ev.target.result, id:Math.random().toString(36).substr(2,9) });
             r.readAsDataURL(file); e.target.value = null;
          }} />
          
          <input className="flex-1 bg-transparent py-3 text-[14px] outline-none text-zinc-200 placeholder:text-zinc-900 font-medium" placeholder="Secure message..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-white p-3 rounded-xl text-black hover:bg-zinc-200 transition-all shadow-lg active:scale-95">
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
