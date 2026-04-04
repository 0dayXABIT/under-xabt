import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Shield, Flame, PhoneOff, Play, Pause } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);

  // --- AUTO SCROLL ---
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
          type: 'file', fileType: 'audio/webm', fileName: `VOICE_NOTE`, data: reader.result,
          id: Math.random().toString(36).substr(2, 9)
        });
        reader.readAsDataURL(new Blob(audioChunks.current, { type: 'audio/webm' }));
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { alert("Mic Permission Denied"); }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[1600px] mx-auto bg-[#0a0a0a] relative font-sans overflow-hidden">
      
      {/* --- BACKGROUND WALLPAPER (Point 6) --- */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />

      {/* --- CALLING OVERLAY (Point 1 & 5: Red Theme) --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-[#111] border border-red-600/20 p-10 rounded-[40px] text-center w-full max-w-sm shadow-[0_0_50px_rgba(255,0,0,0.1)]">
            <div className="relative w-20 h-20 mx-auto mb-8">
              <div className={`absolute inset-0 bg-red-600 rounded-full blur-2xl opacity-20 ${!isCallActive && 'animate-ping'}`} />
              <div className="relative w-full h-full bg-black rounded-full flex items-center justify-center border border-red-600/30">
                <Phone size={32} className="text-red-600 animate-pulse" />
              </div>
            </div>
            <h2 className="text-white font-black text-xl tracking-[0.2em] uppercase italic mb-10">
              {isCallActive ? "SESSION ACTIVE" : "SIGNAL INBOUND"}
            </h2>
            <div className="flex justify-center gap-6">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-5 bg-zinc-900 text-red-500 rounded-full border border-red-500/20 active:scale-90"><PhoneOff size={24}/></button>
                  <button onClick={onStartCall} className="p-5 bg-red-600 text-white rounded-full shadow-lg active:scale-110"><Phone size={24}/></button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-4 bg-red-600 text-white rounded-2xl font-black text-[10px] tracking-[0.3em] uppercase">TERMINATE</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER (Point 3 & 5: Sticky & Red Theme) --- */}
      <header className="sticky top-0 px-6 py-5 bg-black/80 border-b border-red-600/10 flex justify-between items-center backdrop-blur-md z-[500] shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-red-600/10 rounded-xl flex items-center justify-center text-red-600 border border-red-600/20 shadow-[0_0_15px_rgba(220,38,38,0.2)]">
            <Shield size={20} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-sm md:text-lg font-black tracking-[0.2em] text-white uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-red-600 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] text-zinc-500 font-bold tracking-[0.1em] uppercase">{peerJoined ? "LINK ENCRYPTED" : "SYNCING"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-2.5 bg-red-600/10 text-red-600 rounded-xl border border-red-600/20 active:scale-90"><Phone size={18} /></button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-800 hover:text-red-600 transition-colors"><Trash2 size={18} /></button>
        </div>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-6 scrollbar-hide z-10">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} animate-in slide-in-from-bottom-2`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${isOwn ? 'bg-red-600 text-white border-red-600' : 'bg-zinc-900 border-zinc-800 text-zinc-600'}`}><User size={14} /></div>
              
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`p-4 rounded-2xl border transition-all duration-500 ${isBurned ? 'bg-zinc-950 border-dashed border-zinc-900 text-zinc-800 shadow-none' : (isOwn ? 'bg-[#151515] border-white/5 text-white rounded-br-none' : 'bg-[#111] border-white/5 text-zinc-300 rounded-bl-none shadow-xl')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-bold opacity-30 uppercase tracking-widest"> <Flame size={12} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[160px] max-w-full">
                      {/* Point 2: Voice Note UI Fix */}
                      {m.fileType.includes('audio') ? (
                        <div className="flex items-center gap-3 bg-black/20 p-2 rounded-xl border border-white/5">
                          <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center shrink-0"><Mic size={14} className="text-white"/></div>
                          <audio src={m.data} controls controlsList="nodownload noplaybackrate" onEnded={() => burnEvidence(m.id)} className="h-8 w-full invert grayscale" />
                        </div>
                      ) : (
                        /* Point 4: One-Time View Images */
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-3 text-left group">
                          {m.fileType.includes('image') ? (
                            <div className="relative w-12 h-12 overflow-hidden rounded-lg border border-red-600/20">
                               <img src={m.data} className="w-full h-full object-cover blur-[10px] group-hover:blur-sm transition-all" alt="one-time" />
                               <div className="absolute inset-0 flex items-center justify-center bg-black/40"><Flame size={16} className="text-red-600" /></div>
                            </div>
                          ) : <FileText size={24} className="text-red-600" />}
                          <div className="leading-tight overflow-hidden">
                            <p className="text-[11px] font-bold truncate text-white">{m.fileName}</p>
                            <p className="text-[8px] text-red-600 font-black uppercase mt-1">1-Time Payload</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[14px] leading-relaxed font-medium tracking-tight whitespace-pre-wrap">{m.content}</p>}
                </div>
                <span className="text-[8px] text-zinc-700 font-black tracking-widest uppercase mt-1.5 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER (Point 5: Red Send Button) --- */}
      <footer className="p-4 md:p-8 bg-transparent shrink-0 z-20">
        <div className="max-w-3xl mx-auto flex gap-2 items-center bg-[#111] p-1.5 rounded-2xl border border-white/5 focus-within:border-red-600/30 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 text-zinc-600 hover:text-red-600 active:scale-90 transition-all"><Paperclip size={18} /></button>
          
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3 rounded-xl transition-all ${isRecording ? 'text-white bg-red-600 animate-pulse' : 'text-zinc-600 hover:text-red-600'}`}
          >
            <Mic size={18}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          
          <input className="flex-1 bg-transparent py-3 text-sm outline-none text-white placeholder:text-zinc-800 font-medium" placeholder="Initialize payload..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-red-600 p-3.5 rounded-xl text-white hover:bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.3)] transition-all active:scale-90 shrink-0">
            <Send size={18} />
          </button>
        </div>
      </footer>
      
      {/* --- PREVIEW MODAL (Point 4: No Download View) --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-4 backdrop-blur-3xl animate-in fade-in">
          <button onClick={() => setPreviewFile(null)} className="absolute top-8 right-8 text-zinc-500 hover:text-white"><X size={32}/></button>
          <div className="max-w-4xl w-full flex flex-col items-center">
            <div className="relative group p-2 bg-[#111] border border-red-600/20 rounded-3xl overflow-hidden select-none">
              {previewFile.type.includes('image') ? (
                <img src={previewFile.data} className="max-h-[60vh] rounded-2xl pointer-events-none" onContextMenu={(e)=>e.preventDefault()} alt="confidential" />
              ) : (
                <div className="p-20 text-center"><FileText size={80} className="mx-auto text-red-600 mb-6" /><p className="text-white font-black">{previewFile.name}</p></div>
              )}
              {/* Overlay to prevent long-press save on mobile */}
              <div className="absolute inset-0 bg-transparent z-10" />
            </div>
            
            <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-12 py-5 bg-red-600 text-white rounded-full font-black text-[10px] tracking-[0.3em] hover:bg-red-500 transition-all shadow-xl active:scale-95 flex items-center gap-3">
              <Flame size={20} /> SHRED EVIDENCE
            </button>
            <p className="mt-4 text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Evidence will be destroyed after closing</p>
          </div>
        </div>
      )}

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        audio::-webkit-media-controls-enclosure { background-color: transparent; }
        audio::-webkit-media-controls-panel { background-color: #111; }
      `}</style>
    </div>
  );
}
