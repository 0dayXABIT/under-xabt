import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, ShieldAlert, Search, PhoneIncoming, PhoneOff, Circle } from 'lucide-react';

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

  // --- UTILS ---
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

  // --- VOICE ENGINE ---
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
          type: 'file', fileType: 'audio/webm', fileName: `VOICE_${Date.now()}.webm`, 
          data: reader.result, id: Math.random().toString(36).substr(2, 9) 
        });
        reader.readAsDataURL(audioBlob);
        recordingStream.current.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { alert("Mic Access Denied"); }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  // --- PANIC RENDER ---
  if (isPanic) return (
    <div onDoubleClick={togglePanic} className="fixed inset-0 bg-white z-[9999] flex flex-col p-10 font-sans animate-in fade-in">
      <div className="max-w-4xl mx-auto w-full">
        <h1 className="text-4xl font-bold text-blue-600 mb-8">Google</h1>
        <div className="h-12 w-full border rounded-full mb-10 shadow-sm px-6 flex items-center text-gray-400 font-medium">Search documentation...</div>
        <div className="space-y-6">
          <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
          <div className="h-4 w-full bg-gray-100 rounded"></div>
          <div className="h-4 w-1/2 bg-gray-100 rounded"></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen w-full max-w-[1600px] mx-auto bg-[#080808] text-zinc-300 font-sans overflow-hidden select-none relative">
      
      {/* --- 1. CALLING OVERLAY (Pickup/Decline Logic) --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95 duration-300">
          <div className="w-full max-w-md bg-zinc-900/50 border border-white/10 p-12 rounded-[50px] text-center shadow-2xl">
            <div className="relative inline-block mb-8">
              <div className="absolute inset-0 bg-green-500 rounded-full blur-2xl opacity-20 animate-pulse"></div>
              <div className="relative w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center border border-white/5">
                <Phone size={40} className={isCallActive ? "text-green-500" : "text-zinc-400 animate-bounce"} />
              </div>
            </div>
            <h2 className="text-white text-2xl font-black tracking-widest mb-2 uppercase italic">
              {isCallActive ? "Line Secured" : "Signal Incoming"}
            </h2>
            <p className="text-zinc-500 text-xs tracking-[0.3em] uppercase mb-12">Handshake Protocol Active</p>
            
            <div className="flex justify-center gap-6">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="group p-6 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-full border border-red-500/20 transition-all">
                    <PhoneOff size={28} />
                  </button>
                  <button onClick={onStartCall} className="group p-6 bg-green-500 hover:bg-green-400 text-white rounded-full shadow-[0_0_30px_rgba(34,197,94,0.3)] transition-all">
                    <Phone size={28} />
                  </button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-5 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black tracking-widest text-sm uppercase shadow-lg">
                  Terminate Session
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- 2. HEADER (Status & Branding) --- */}
      <header className="h-20 px-6 md:px-10 border-b border-white/5 flex items-center justify-between bg-black/50 backdrop-blur-xl shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div onDoubleClick={togglePanic} className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 border border-green-500/20 cursor-pointer hover:scale-105 active:scale-95 transition-all">
            <Zap size={22} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-[0.2em] text-white uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-2 mt-1">
              <Circle size={6} className={`${peerJoined ? 'fill-green-500 text-green-500 animate-pulse' : 'fill-zinc-700 text-zinc-700'}`} />
              <span className="text-[9px] font-bold tracking-widest uppercase text-zinc-500">
                {peerJoined ? "Target Online" : "Waiting for Peer"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Only show call button if peer is joined and no call is active */}
          {peerJoined && !isCallActive && !incomingCall && (
            <button onClick={onStartCall} className="p-3 bg-green-500/10 text-green-500 rounded-xl border border-green-500/20 hover:bg-green-500 hover:text-white transition-all shadow-lg">
              <Phone size={18} />
            </button>
          )}
          <button onClick={() => { if(window.confirm("Nuke session?")) window.location.reload(); }} className="p-3 bg-white/5 text-zinc-500 hover:text-red-500 rounded-xl border border-white/5 transition-all">
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      {/* --- 3. CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-8 bg-[#0a0a0a] scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group animate-in fade-in slide-in-from-bottom-3`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${isOwn ? 'bg-green-600/10 border-green-500/20 text-green-500' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                <User size={18} />
              </div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div className={`p-4 md:p-6 rounded-2xl md:rounded-[30px] border transition-all duration-500 ${isBurned ? 'bg-zinc-900/10 border-dashed border-zinc-800 text-zinc-800' : (isOwn ? 'bg-green-600/10 border-green-500/20 text-white rounded-br-none shadow-xl' : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none shadow-lg')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[11px] font-bold"> <Flame size={14} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <button onClick={() => setPreviewFile(m)} className="flex items-center gap-4 text-left group/file">
                      {m.fileType.includes('image') ? (
                        <div className="relative">
                          <img src={m.data} className="w-12 h-12 rounded-lg blur-[6px] group-hover/file:blur-0 transition-all duration-500" alt="thumb" />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/file:opacity-100"><Eye size={16} className="text-white"/></div>
                        </div>
                      ) : <FileText size={28} className="text-green-500" />}
                      <div className="leading-tight">
                        <p className="text-[13px] font-bold truncate max-w-[150px]">{m.fileName}</p>
                        <p className="text-[9px] text-zinc-500 font-black uppercase mt-1 tracking-tighter">Inspect Evidence</p>
                      </div>
                    </button>
                  ) : <p className="text-[15px] leading-relaxed font-medium">{m.content}</p>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- 4. IMAGE PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-4 md:p-10 backdrop-blur-3xl">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-500 hover:text-white transition-colors">
            <X size={32} />
          </button>
          <div className="max-w-4xl w-full bg-zinc-900/50 p-2 rounded-3xl border border-white/5 shadow-2xl">
            {previewFile.fileType.includes('image') ? (
              <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-2xl object-contain" alt="evidence" />
            ) : (
              <div className="p-20 text-center"><FileText size={80} className="mx-auto text-green-500 mb-6" /><p className="text-white font-black">{previewFile.fileName}</p></div>
            )}
          </div>
          <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-16 py-6 bg-red-600 hover:bg-red-500 text-white font-black rounded-full flex items-center gap-4 transition-all shadow-xl shadow-red-900/20 uppercase tracking-widest text-sm">
            <Flame size={20} /> Shred Evidence
          </button>
        </div>
      )}

      {/* --- 5. FOOTER (Input) --- */}
      <footer className="p-4 md:p-8 bg-black/50 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto flex gap-3 md:gap-5 items-center bg-zinc-900/80 p-2 md:p-3 rounded-[30px] md:rounded-[40px] border border-white/5 focus-within:border-green-500/30 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-4 text-zinc-500 hover:text-white transition-colors">
            <Paperclip size={22} />
          </button>
          <button onMouseDown={startRecording} onMouseUp={stopRecording} onMouseLeave={stopRecording} className={`p-4 rounded-full transition-all ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse scale-125' : 'text-zinc-500 hover:text-green-500'}`}>
            <Mic size={22} />
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
            const file = e.target.files[0]; if(!file) return;
            const r = new FileReader(); r.onload = (ev) => onSendMessage({ type:'file', fileType:file.type, fileName:file.name, data:ev.target.result, id:Math.random().toString(36).substr(2,9) });
            r.readAsDataURL(file); e.target.value = null;
          }} />
          
          <input className="flex-1 bg-transparent py-4 text-[15px] outline-none text-zinc-100 placeholder:text-zinc-700 font-medium" placeholder={isRecording ? "Recording Audio..." : "Type a secure message..."} value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key==='Enter' && inputText) { onSendMessage({ content:inputText, type:'text', id:Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content:inputText, type:'text', id:Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-green-600 p-4 md:p-5 rounded-[22px] md:rounded-[30px] text-white hover:bg-green-500 transition-all shadow-xl shadow-green-900/20 flex items-center justify-center">
            <Send size={22} />
          </button>
        </div>
      </footer>
    </div>
  );
}
