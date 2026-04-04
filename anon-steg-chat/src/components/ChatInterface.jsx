import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff, Shield } from 'lucide-react';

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
    } catch (e) { alert("Mic required"); }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[#000000] text-white font-sans overflow-hidden selection:bg-red-600/30">
      
      {/* --- STICKY HEADER (Exact Live UI Style) --- */}
      <header className="sticky top-0 z-[100] w-full bg-black/60 backdrop-blur-xl border-b border-white/5 px-5 py-4 md:px-10 md:py-6 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]">
            <Zap size={20} fill="currentColor" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm md:text-xl font-black tracking-[0.25em] uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-red-600 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] text-zinc-500 font-bold tracking-widest uppercase">
                {peerJoined ? "ENCRYPTED SESSION" : "WAITING FOR PEER"}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 md:gap-4">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-3 bg-red-600/10 text-red-600 rounded-xl border border-red-600/20 hover:bg-red-600 hover:text-white transition-all active:scale-90 shadow-lg">
              <Phone size={18} />
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-3 text-zinc-700 hover:text-red-600 transition-colors">
            <Trash2 size={20} />
          </button>
        </div>
      </header>

      {/* --- CHAT AREA (Professional Spacing) --- */}
      <main className="flex-1 overflow-y-auto p-4 md:p-12 space-y-8 bg-[#020202] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/10 via-black to-black scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          
          return (
            <div key={i} className={`flex items-end gap-3 md:gap-5 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group animate-in slide-in-from-bottom-3`}>
              <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center shrink-0 border ${isOwn ? 'bg-red-600 border-red-600 text-white' : 'bg-zinc-900 border-white/5 text-zinc-500'}`}>
                <User size={16} />
              </div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`relative px-5 py-4 rounded-2xl border transition-all duration-500 ${isBurned ? 'bg-zinc-950/50 border-dashed border-zinc-800' : (isOwn ? 'bg-[#111111] border-red-600/20 text-white rounded-br-none shadow-2xl' : 'bg-[#0c0c0c] border-white/5 text-zinc-200 rounded-bl-none shadow-xl')}`}>
                  
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-bold opacity-30 tracking-[0.2em] uppercase"> <Flame size={12} /> Data Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[200px] md:min-w-[280px]">
                      {m.fileType.includes('audio') ? (
                        <div className="flex flex-col gap-2">
                           <div className="flex items-center gap-3 bg-black/40 p-3 rounded-xl border border-white/5">
                            <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center shrink-0 shadow-lg"><Mic size={14} className="text-white"/></div>
                            <audio src={m.data} controls className="h-8 w-full invert opacity-80" />
                          </div>
                          <span className="text-[8px] text-red-600 font-black uppercase tracking-tighter ml-1">Secure Voice Memo</span>
                        </div>
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-4 text-left p-1">
                          {m.fileType.includes('image') ? (
                            <div className="relative w-14 h-14 overflow-hidden rounded-xl border border-red-600/30">
                               <img src={m.data} className="w-full h-full object-cover blur-[12px]" alt="thumb" />
                               <div className="absolute inset-0 flex items-center justify-center bg-black/50"><Flame size={18} className="text-red-600" /></div>
                            </div>
                          ) : <div className="p-3 bg-zinc-900 rounded-xl border border-white/5"><FileText size={24} className="text-red-600" /></div>}
                          <div className="leading-tight overflow-hidden">
                            <p className="text-xs font-bold truncate text-zinc-100 max-w-[120px]">{m.fileName}</p>
                            <p className="text-[9px] text-red-600 font-black uppercase mt-1 tracking-widest italic">Decrypt Payload</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-sm md:text-[15px] leading-relaxed font-medium tracking-wide">{m.content}</p>}
                </div>
                <span className="text-[8px] text-zinc-700 font-black tracking-[0.2em] uppercase mt-2 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </main>

      {/* --- CALL OVERLAY (Professional Full-Screen) --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[999] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95">
          <div className="bg-[#0c0c0c] border border-white/5 p-12 rounded-[48px] text-center w-full max-w-sm shadow-[0_0_100px_rgba(220,38,38,0.1)]">
            <div className="relative w-24 h-24 mx-auto mb-12">
              <div className={`absolute inset-0 bg-red-600 rounded-full blur-3xl opacity-20 ${!isCallActive && 'animate-ping'}`} />
              <div className="relative w-full h-full bg-black rounded-full flex items-center justify-center border border-red-600/40">
                <Phone size={36} className="text-red-600 animate-pulse" />
              </div>
            </div>
            <h2 className="text-white font-black text-2xl tracking-[0.3em] uppercase italic mb-1">
              {isCallActive ? "LINK OPEN" : "INCOMING"}
            </h2>
            <p className="text-zinc-600 text-[10px] font-bold tracking-widest uppercase mb-12">Encrypted Audio Tunnel</p>
            <div className="flex justify-center gap-8">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-6 bg-zinc-900 text-red-500 rounded-full border border-red-500/20 active:scale-95"><PhoneOff size={24}/></button>
                  <button onClick={onStartCall} className="p-6 bg-red-600 text-white rounded-full shadow-[0_0_30px_rgba(220,38,38,0.4)] active:scale-110 transition-transform"><Phone size={24}/></button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xs tracking-[0.4em] uppercase shadow-lg active:scale-95">TERMINATE SESSION</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- FOOTER (High-End Input Bar) --- */}
      <footer className="p-5 md:p-10 bg-black shrink-0 border-t border-white/5">
        <div className="max-w-4xl mx-auto flex gap-3 md:gap-5 items-center bg-[#111111] p-2 rounded-[28px] md:rounded-[36px] border border-white/5 focus-within:border-red-600/40 transition-all shadow-2xl group">
          <button onClick={() => fileInputRef.current.click()} className="p-3.5 text-zinc-600 hover:text-red-600 active:scale-90 transition-all"><Paperclip size={20} /></button>
          
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3.5 rounded-full transition-all ${isRecording ? 'text-white bg-red-600 animate-pulse scale-125 shadow-lg' : 'text-zinc-600 hover:text-red-600'}`}
          >
            <Mic size={20}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={(e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => onSendMessage({ type: 'file', fileType: file.type, fileName: file.name, data: event.target.result, id: Math.random().toString(36).substr(2, 9) });
            reader.readAsDataURL(file);
          }} />
          
          <input className="flex-1 bg-transparent py-4 text-sm md:text-base outline-none text-white placeholder:text-zinc-800 font-bold" placeholder="EXECUTE PAYLOAD..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-red-600 p-4 md:p-5 rounded-2xl md:rounded-3xl text-white hover:bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.2)] active:scale-95 transition-all">
            <Send size={20} />
          </button>
        </div>
      </footer>

      {/* --- SECURE PREVIEW (Point 4: Anti-Download) --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-6 backdrop-blur-3xl animate-in fade-in duration-300">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-600 hover:text-white transition-all"><X size={32}/></button>
          <div className="max-w-4xl w-full flex flex-col items-center">
            <div className="relative group p-2 bg-zinc-950 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl select-none">
              {previewFile.type.includes('image') ? (
                <img src={previewFile.data} className="max-h-[65vh] rounded-2xl pointer-events-none" onContextMenu={(e)=>e.preventDefault()} alt="confidential" />
              ) : (
                <div className="p-24 text-center bg-zinc-900 rounded-2xl">
                  <Shield size={64} className="mx-auto text-red-600 mb-6 animate-pulse" />
                  <p className="text-white font-black tracking-widest uppercase text-xs">{previewFile.name}</p>
                </div>
              )}
              {/* Shield Overlay */}
              <div className="absolute inset-0 bg-transparent z-10" />
            </div>
            
            <button onClick={() => burnEvidence(previewFile.id)} className="mt-12 px-14 py-5 bg-red-600 text-white rounded-full font-black text-[10px] tracking-[0.4em] uppercase hover:bg-red-500 transition-all shadow-2xl active:scale-95 flex items-center gap-3">
              <Flame size={20} /> PERMANENTLY SHRED
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        /* Professional Audio Player Overrides */
        audio { filter: invert(1) hue-rotate(180deg) brightness(1.5); width: 100%; height: 32px; }
        @media (max-width: 640px) {
          header h1 { letter-spacing: 0.15em; }
          footer input { font-size: 13px; }
        }
      `}</style>
    </div>
  );
}
