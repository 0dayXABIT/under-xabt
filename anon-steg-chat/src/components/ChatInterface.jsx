import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, PhoneOff } from 'lucide-react';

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

  // --- SOUND EFFECTS ---
  const playSound = (type) => {
    const sounds = {
      send: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
      receive: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3',
    };
    const audio = new Audio(sounds[type]);
    audio.volume = 0.3;
    audio.play().catch(() => {});
  };

  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      lastMsg.sender === user.codename ? playSound('send') : playSound('receive');
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      onSendMessage({
        type: 'file', fileType: file.type, fileName: file.name, data: event.target.result,
        id: Math.random().toString(36).substr(2, 9)
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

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
          type: 'file', fileType: 'audio/webm', fileName: `REC_${Date.now()}`, data: reader.result,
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
    <div className="flex flex-col h-[100dvh] w-full max-w-[1600px] mx-auto bg-black md:border-x border-white/5 relative font-sans overflow-hidden">
      
      {/* --- CALLING OVERLAY (Enhanced) --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[600] bg-black/90 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95">
          <div className="bg-zinc-900 border border-green-500/20 p-10 md:p-16 rounded-[50px] text-center w-full max-w-sm shadow-[0_0_80px_rgba(34,197,94,0.15)]">
            <div className="relative w-24 h-24 mx-auto mb-10">
              <div className={`absolute inset-0 bg-green-500 rounded-full blur-3xl opacity-20 ${!isCallActive && 'animate-ping'}`} />
              <div className="relative w-full h-full bg-black rounded-full flex items-center justify-center border border-green-500/30">
                <Phone size={40} className="text-green-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-white font-black text-2xl mb-1 tracking-widest uppercase italic">
              {isCallActive ? "LINE ACTIVE" : "SIGNAL INBOUND"}
            </h2>
            <div className="flex justify-center gap-8 mt-12">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-6 bg-red-600/10 text-red-500 rounded-full border border-red-500/20 hover:bg-red-600 hover:text-white transition-all"><PhoneOff size={24}/></button>
                  <button onClick={onStartCall} className="p-6 bg-green-600 text-white rounded-full shadow-lg hover:scale-110 transition-all"><Phone size={24}/></button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xs tracking-widest transition-all">TERMINATE SESSION</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER --- */}
      <header className="px-6 py-5 md:px-10 md:py-8 bg-black border-b border-green-500/10 flex justify-between items-center backdrop-blur-xl z-50 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-500 border border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.2)]">
            <Zap size={22} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-sm md:text-xl font-black tracking-widest text-white uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-2 mt-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-green-500 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] md:text-[10px] text-zinc-500 font-bold tracking-widest uppercase">{peerJoined ? "LINK ACTIVE" : "SYNCING"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-3 bg-green-600/10 text-green-500 rounded-xl border border-green-500/20 hover:bg-green-600 hover:text-white transition-all"><Phone size={18} /></button>
          )}
          <button onClick={() => window.location.reload()} className="p-3 text-zinc-800 hover:text-red-500 transition-colors"><Trash2 size={20} /></button>
        </div>
      </header>

      {/* --- CHAT AREA (Green Theme Visible) --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-12 space-y-8 bg-[#020202] scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 md:gap-5 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group animate-in slide-in-from-bottom-2`}>
              <div className={`w-9 h-9 md:w-11 md:h-11 rounded-xl flex items-center justify-center shrink-0 border ${isOwn ? 'bg-green-600/20 border-green-500/30 text-green-500 shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}><User size={18} /></div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`p-4 md:p-6 rounded-3xl border transition-all duration-700 ${isBurned ? 'bg-zinc-900/5 border-dashed border-zinc-800 text-zinc-900 shadow-none' : (isOwn ? 'bg-green-600/20 border-green-500/30 text-green-400 rounded-br-none shadow-[0_4px_20px_rgba(34,197,94,0.05)]' : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none shadow-xl')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-xs font-bold opacity-30 tracking-widest uppercase"> <Flame size={14} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[180px] md:min-w-[240px]">
                      {m.fileType.includes('audio') ? (
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isOwn ? 'bg-green-500/20' : 'bg-zinc-800'}`}><Mic size={16} className="text-green-500"/></div>
                          <audio src={m.data} controls controlsList="nodownload" onEnded={() => burnEvidence(m.id)} className="h-8 w-full invert grayscale opacity-80" />
                        </div>
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-4 text-left group/file">
                          {m.fileType.includes('image') ? (
                            <div className="relative overflow-hidden rounded-xl border border-green-500/10">
                              <img src={m.data} className="w-14 h-14 object-cover blur-[10px] group-hover/file:blur-0 transition-all duration-700 shadow-lg" alt="thumb" />
                            </div>
                          ) : <FileText size={32} className="text-green-500 shadow-sm" />}
                          <div className="leading-tight">
                            <p className="text-[12px] md:text-[14px] font-bold truncate max-w-[120px] text-zinc-100">{m.fileName}</p>
                            <p className="text-[8px] md:text-[10px] text-green-500 font-black mt-1 uppercase tracking-tighter">View Evidence</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[14px] md:text-[16px] leading-relaxed font-bold tracking-tight">{m.content}</p>}
                </div>
                <span className="text-[8px] md:text-[10px] text-zinc-700 font-black tracking-widest uppercase mt-2 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER (High Visibility) --- */}
      <footer className="p-5 md:p-10 bg-black shrink-0">
        <div className="max-w-4xl mx-auto flex gap-2 md:gap-5 items-center bg-[#111] p-2 rounded-[30px] md:rounded-[45px] border border-green-500/10 focus-within:border-green-500/30 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-4 text-zinc-600 hover:text-green-500 active:scale-90 transition-all"><Paperclip size={20} /></button>
          
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-4 rounded-full transition-all ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse scale-125 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'text-zinc-600 hover:text-green-500'}`}
          >
            <Mic size={20}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          
          <input className="flex-1 bg-transparent py-4 md:py-6 text-sm md:text-[17px] outline-none text-zinc-100 placeholder:text-zinc-800 font-bold" placeholder="Execute payload..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-green-600 p-4 md:p-6 rounded-[22px] md:rounded-[32px] text-white hover:bg-green-500 shadow-[0_4px_20px_rgba(34,197,94,0.3)] transition-all active:scale-95">
            <Send size={20} />
          </button>
        </div>
      </footer>
      
      {/* --- PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-4 backdrop-blur-3xl animate-in fade-in">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-600 hover:text-white transition-all"><X size={32}/></button>
          <div className="max-w-4xl w-full bg-zinc-900/50 p-2 rounded-3xl border border-green-500/10 overflow-hidden shadow-2xl">
            {previewFile.type.includes('image') ? <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-2xl shadow-2xl" alt="full" /> : <div className="p-20 text-center"><FileText size={80} className="mx-auto text-green-500 mb-6" /><p className="text-white font-black">{previewFile.name}</p></div>}
          </div>
          <button onClick={() => burnEvidence(previewFile.id)} className="mt-10 px-12 py-5 bg-red-600 text-white rounded-full font-black text-xs tracking-widest hover:bg-red-500 transition-all shadow-xl active:scale-95 flex items-center gap-3">
            <Flame size={20} /> SHRED EVIDENCE
          </button>
        </div>
      )}

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
