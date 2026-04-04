import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, ShieldAlert, Search, PhoneOff, Circle, Play, Pause } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [isPanic, setIsPanic] = useState(false);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef();

  // --- CORE LOGIC ---
  const burnEvidence = (id) => { 
    setViewedMessages(prev => new Set([...prev, id])); 
    setPreviewFile(null); 
  };
  
  const togglePanic = () => setIsPanic(prev => !prev);

  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === "Escape") togglePanic(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isPanic) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, viewedMessages, isPanic]);

  // --- STABLE VOICE ENGINE (NO DOWNLOAD) ---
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
          type: 'file', fileType: 'audio/webm', fileName: `Audio_${Date.now()}`, 
          data: reader.result, id: Math.random().toString(36).substr(2, 9) 
        });
        reader.readAsDataURL(audioBlob);
        recordingStream.current.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { alert("Mic access required"); }
  };

  const stopRecording = () => { if (mediaRecorder.current && isRecording) { mediaRecorder.current.stop(); setIsRecording(false); } };

  if (isPanic) return <div onDoubleClick={togglePanic} className="fixed inset-0 bg-white z-[9999]" />;

  return (
    <div className="flex flex-col h-screen w-full bg-[#030303] text-zinc-300 font-sans overflow-hidden select-none relative">
      
      {/* --- CALLING OVERLAY (Auth Style) --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-xs bg-[#0f0f0f] border border-white/10 p-10 rounded-[40px] text-center shadow-2xl">
            <div className={`w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10 ${!isCallActive && 'animate-pulse'}`}>
               <Phone size={24} className={isCallActive ? "text-green-500" : "text-zinc-400"} />
            </div>
            <h2 className="text-white text-lg font-medium tracking-tight mb-8">
              {isCallActive ? "Active Call" : "Incoming Call"}
            </h2>
            <div className="flex justify-center gap-4">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-4 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all"><PhoneOff size={20} /></button>
                  <button onClick={onStartCall} className="p-4 bg-white text-black rounded-2xl hover:bg-zinc-200 transition-all"><Phone size={20} /></button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-3.5 bg-zinc-800 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-all">End Session</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER (Auth Aesthetic) --- */}
      <header className="h-20 px-6 md:px-10 border-b border-white/5 flex items-center justify-between bg-black/40 backdrop-blur-lg shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div onDoubleClick={togglePanic} className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer transition-all border border-white/5">
            <Zap size={18} />
          </div>
          <div>
            <h1 className="text-[15px] font-semibold text-white tracking-tight">Signal</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Circle size={6} className={`${peerJoined ? 'fill-green-500 text-green-500 animate-pulse' : 'fill-zinc-800 text-zinc-800'}`} />
              <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-zinc-500">{peerJoined ? "Connected" : "Offline"}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="px-4 py-2 bg-white text-black rounded-lg text-[10px] font-bold hover:bg-zinc-200 transition-all">CALL</button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-600 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
        </div>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-transparent scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border border-white/5 ${isOwn ? 'bg-white/10 text-white' : 'bg-zinc-900 text-zinc-600'}`}>
                <User size={14} />
              </div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div className={`p-4 rounded-[22px] border transition-all duration-500 ${isBurned ? 'bg-transparent border-dashed border-zinc-900 text-zinc-800' : (isOwn ? 'bg-[#151515] border-white/10 text-white rounded-br-none shadow-xl' : 'bg-[#0f0f0f] border-white/5 text-zinc-300 rounded-bl-none shadow-lg')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-medium opacity-30 uppercase tracking-widest"> <Flame size={12} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="flex flex-col">
                      {m.fileType?.includes('audio') ? (
                        <audio src={m.data} controls className="h-8 w-48 invert brightness-200 opacity-60" onEnded={() => burnEvidence(m.id)} />
                      ) : (
                        <button onClick={() => setPreviewFile(m)} className="flex items-center gap-3 text-left group/file">
                          {m.fileType?.includes('image') ? <img src={m.data} className="w-10 h-10 rounded-lg bg-zinc-800 object-cover blur-[5px] group-hover/file:blur-0 transition-all duration-500" /> : <FileText size={20} className="text-zinc-500" />}
                          <p className="text-[12px] font-medium text-white truncate max-w-[120px]">{m.fileName}</p>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[14px] leading-relaxed font-light">{m.content}</p>}
                </div>
                <span className="text-[7px] text-zinc-700 font-bold uppercase mt-1.5 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in">
          <button onClick={() => setPreviewFile(null)} className="absolute top-8 right-8 text-zinc-600 hover:text-white transition-all"><X size={24}/></button>
          <div className="max-w-4xl w-full">
            {previewFile.fileType.includes('image') ? (
              <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-3xl shadow-2xl border border-white/5" />
            ) : (
              <div className="p-20 text-center bg-zinc-900/50 rounded-3xl border border-white/5">
                <FileText size={60} className="mx-auto text-zinc-800 mb-4" />
                <p className="text-white text-xs font-bold uppercase tracking-widest">{previewFile.fileName}</p>
              </div>
            )}
          </div>
          <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-10 py-4 bg-white text-black rounded-2xl font-bold text-[10px] uppercase tracking-[0.2em] hover:bg-red-500 hover:text-white transition-all shadow-xl active:scale-95">Shred from memory</button>
        </div>
      )}

      {/* --- FOOTER (Auth Input Style) --- */}
      <footer className="p-4 md:p-8 bg-transparent">
        <div className="max-w-3xl mx-auto flex gap-3 items-center bg-[#0f0f0f] p-1.5 rounded-2xl border border-white/5 focus-within:border-white/10 shadow-2xl transition-all">
          <button onClick={() => fileInputRef.current.click()} className="p-3 text-zinc-600 hover:text-zinc-300 transition-colors"><Paperclip size={18} /></button>
          
          <button 
            onMouseDown={startRecording} onMouseUp={stopRecording} onMouseLeave={stopRecording}
            onTouchStart={(e) => { e.preventDefault(); startRecording(); }} onTouchEnd={(e) => { e.preventDefault(); stopRecording(); }}
            className={`p-3 rounded-xl transition-all ${isRecording ? 'text-red-500 bg-red-500/5 animate-pulse scale-110' : 'text-zinc-600 hover:text-zinc-300'}`}
          >
            <Mic size={18} />
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
             const file = e.target.files[0]; if(!file) return;
             const r = new FileReader(); r.onload = (ev) => onSendMessage({ type:'file', fileType:file.type, fileName:file.name, data:ev.target.result, id:Math.random().toString(36).substr(2,9) });
             r.readAsDataURL(file); e.target.value = null;
          }} />
          
          <input className="flex-1 bg-transparent py-3 text-[14px] outline-none text-zinc-200 placeholder:text-zinc-800 font-normal tracking-tight" placeholder="Message..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key==='Enter' && inputText) { onSendMessage({ content:inputText, type:'text', id:Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content:inputText, type:'text', id:Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-white p-3.5 rounded-xl text-black hover:bg-zinc-200 transition-all flex items-center justify-center active:scale-95 shadow-lg">
            <Send size={18} />
          </button>
        </div>
      </footer>
    </div>
  );
}
