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
      
      {/* --- CALLING OVERLAY --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[600] bg-black/90 backdrop-blur-3xl flex items-center justify-center p-6">
          <div className="bg-zinc-900 border border-green-500/20 p-8 md:p-16 rounded-[40px] md:rounded-[50px] text-center w-full max-w-sm shadow-2xl">
            <div className="relative w-20 h-20 md:w-24 md:h-24 mx-auto mb-10">
              <div className={`absolute inset-0 bg-green-500 rounded-full blur-3xl opacity-20 ${!isCallActive && 'animate-ping'}`} />
              <div className="relative w-full h-full bg-black rounded-full flex items-center justify-center border border-green-500/30">
                <Phone size={32} className="text-green-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-white font-black text-xl md:text-2xl mb-1 tracking-widest uppercase italic">
              {isCallActive ? "LINE ACTIVE" : "SIGNAL INBOUND"}
            </h2>
            <div className="flex justify-center gap-6 md:gap-8 mt-12">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-5 md:p-6 bg-red-600/10 text-red-500 rounded-full border border-red-500/20 active:scale-90"><PhoneOff size={24}/></button>
                  <button onClick={onStartCall} className="p-5 md:p-6 bg-green-600 text-white rounded-full shadow-lg active:scale-110"><Phone size={24}/></button>
                </>
              ) : (
                <button onClick={onEndCall} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xs tracking-widest">TERMINATE SESSION</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER (Fixed Padding for Mobile) --- */}
      <header className="px-5 py-4 pt-10 md:px-10 md:py-8 bg-black border-b border-green-500/10 flex justify-between items-center backdrop-blur-xl z-50 shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="w-9 h-9 md:w-12 md:h-12 bg-green-500/10 rounded-xl md:rounded-2xl flex items-center justify-center text-green-500 border border-green-500/30">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-[12px] md:text-xl font-black tracking-[0.15em] text-white uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className={`w-1 h-1 md:w-1.5 md:h-1.5 rounded-full ${peerJoined ? 'bg-green-500 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[8px] md:text-[10px] text-zinc-500 font-bold tracking-widest uppercase">{peerJoined ? "LINK ACTIVE" : "SYNCING"}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-2.5 md:p-3 bg-green-600/10 text-green-500 rounded-xl border border-green-500/20 active:scale-90"><Phone size={16} /></button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-800 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
        </div>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 md:p-12 space-y-8 bg-[#020202] scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 md:gap-5 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group`}>
              <div className={`w-8 h-8 md:w-11 md:h-11 rounded-lg md:rounded-xl flex items-center justify-center shrink-0 border ${isOwn ? 'bg-green-600/20 border-green-500/30 text-green-500' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}><User size={14} /></div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`p-4 md:p-6 rounded-[24px] md:rounded-3xl border transition-all duration-700 ${isBurned ? 'bg-zinc-900/5 border-dashed border-zinc-800 text-zinc-900 shadow-none' : (isOwn ? 'bg-green-600/20 border-green-500/30 text-green-400 rounded-br-none shadow-[0_4px_20px_rgba(34,197,94,0.05)]' : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-bl-none shadow-xl')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-xs font-bold opacity-30 tracking-widest uppercase"> <Flame size={14} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[150px] md:min-w-[240px]">
                      {m.fileType.includes('audio') ? (
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isOwn ? 'bg-green-500/20' : 'bg-zinc-800'}`}><Mic size={14} className="text-green-500"/></div>
                          <audio src={m.data} controls controlsList="nodownload" onEnded={() => burnEvidence(m.id)} className="h-7 w-full invert grayscale opacity-80" />
                        </div>
                      ) : (
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-3 text-left">
                          {m.fileType.includes('image') ? (
                             <img src={m.data} className="w-12 h-12 object-cover rounded-lg blur-[8px] hover:blur-0 transition-all duration-500 border border-green-500/20" alt="thumb" />
                          ) : <FileText size={28} className="text-green-500" />}
                          <div className="leading-tight">
                            <p className="text-[11px] md:text-[14px] font-bold truncate max-w-[100px] text-zinc-100">{m.fileName}</p>
                            <p className="text-[8px] text-green-500 font-black uppercase mt-1">View</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-[13px] md:text-[16px] leading-relaxed font-bold tracking-tight">{m.content}</p>}
                </div>
                <span className="text-[7px] md:text-[10px] text-zinc-700 font-black tracking-widest uppercase mt-2 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER (Fixed for Mobile Viewport) --- */}
      <footer className="p-4 md:p-10 bg-black shrink-0">
        <div className="max-w-4xl mx-auto flex gap-2 md:gap-5 items-center bg-[#111] p-1.5 md:p-2 rounded-[30px] md:rounded-[45px] border border-green-500/10 focus-within:border-green-500/30 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 md:p-4 text-zinc-600 hover:text-green-500 active:scale-90"><Paperclip size={18} /></button>
          
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3 md:p-4 rounded-full transition-all ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse scale-125' : 'text-zinc-600 hover:text-green-500'}`}
          >
            <Mic size={18}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          
          <input className="flex-1 bg-transparent py-3 md:py-6 text-[13px] md:text-[17px] outline-none text-zinc-100 placeholder:text-zinc-800 font-bold" placeholder="Execute..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-green-600 p-3.5 md:p-6 rounded-[20px] md:rounded-[32px] text-white hover:bg-green-500 shadow-lg active:scale-95 transition-all">
            <Send size={18} />
          </button>
        </div>
      </footer>
      
      {/* --- PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-4 backdrop-blur-3xl">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-600 hover:text-white"><X size={30}/></button>
          <div className="max-w-4xl w-full bg-zinc-900/50 p-2 rounded-3xl border border-green-500/10">
            {previewFile.type.includes('image') ? <img src={previewFile.data} className="max-h-[70vh] mx-auto rounded-2xl" alt="full" /> : <div className="p-10 text-center"><FileText size={60} className="mx-auto text-green-500 mb-4" /><p className="text-white text-xs font-bold">{previewFile.name}</p></div>}
          </div>
          <button onClick={() => burnEvidence(previewFile.id)} className="mt-8 px-10 py-4 bg-red-600 text-white rounded-full font-black text-[10px] tracking-widest flex items-center gap-2">
            <Flame size={18} /> SHRED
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
