import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff, Shield, Download } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall, remoteStream }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);
  const remoteAudioRef = useRef(null); // Calling Fix

  // --- CALLING AUDIO FIX (Point 5) ---
  useEffect(() => {
    if (isCallActive && remoteStream && remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [isCallActive, remoteStream]);

  // --- AUTO SCROLL ---
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null);
  };

  // --- SIZE LIMIT 10MB (Point 4) ---
  const checkSize = (file) => {
    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > 10) {
      alert("PAYLOAD OVERLOAD: Max 10MB allowed.");
      return false;
    }
    return true;
  };

  // --- FILE HANDLING (Point 3) ---
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file || !checkSize(file)) return;

    const fileName = file.name;
    const extension = fileName.split('.').pop().toLowerCase();
    const dangerousExts = ['php', 'js', 'py', 'sh', 'html', 'css', 'exe', 'msi'];
    
    const reader = new FileReader();
    reader.onload = (event) => {
      let finalType = file.type;
      let finalName = fileName;

      if (dangerousExts.includes(extension)) {
        finalType = 'text/plain';
        finalName = fileName + '.txt';
      }

      onSendMessage({
        type: 'file',
        fileType: finalType,
        fileName: finalName,
        data: event.target.result,
        id: Math.random().toString(36).substr(2, 9)
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null;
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
    <div className="flex flex-col h-[100dvh] w-full bg-black text-white font-sans overflow-hidden">
      
      {/* --- HIDDEN AUDIO ELEMENT FOR CALLS --- */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {/* --- FIXED HEADER (Point 1) --- */}
      <header className="fixed top-0 left-0 right-0 z-[500] bg-black/90 backdrop-blur-2xl border-b border-white/5 px-5 py-4 md:px-10 md:py-6 flex justify-between items-center h-[75px] md:h-[95px]">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.4)]">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-sm md:text-xl font-black tracking-[0.25em] uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-red-600 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">SECURE TUNNEL</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-3 bg-red-600/10 text-red-600 rounded-xl border border-red-600/20 active:scale-90"><Phone size={18} /></button>
          )}
          <button onClick={() => window.location.reload()} className="p-3 text-zinc-700 hover:text-red-600"><Trash2 size={20} /></button>
        </div>
      </header>

      {/* --- CHAT AREA (Point 1: Padding adjusted for no overlap) --- */}
      <main className="flex-1 overflow-y-auto pt-[95px] md:pt-[115px] pb-6 px-4 md:px-12 space-y-8 bg-[#020202] scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} animate-in slide-in-from-bottom-3`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${isOwn ? 'bg-red-600 border-red-600' : 'bg-zinc-900 border-white/5 text-zinc-500'}`}><User size={14} /></div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`px-5 py-4 rounded-2xl border transition-all duration-500 ${isBurned ? 'bg-zinc-950/50 border-dashed border-zinc-900 text-zinc-800 shadow-none' : (isOwn ? 'bg-[#111] border-red-600/15 text-white rounded-br-none shadow-2xl' : 'bg-[#0c0c0c] border-white/5 text-zinc-200 rounded-bl-none shadow-xl')}`}>
                  
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[10px] font-bold opacity-30 uppercase tracking-widest"><Flame size={12}/> Shredded</div>
                  ) : m.type === 'file' ? (
                    <div className="min-w-[200px]">
                      {/* Point 2: Auto-Burn Voice Note */}
                      {m.fileType.includes('audio') ? (
                        <div className="flex items-center gap-3 bg-black/40 p-2 rounded-xl border border-white/5">
                           <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center shrink-0"><Mic size={14}/></div>
                           <audio src={m.data} controls onEnded={() => burnEvidence(m.id)} className="h-8 w-full invert opacity-80" />
                        </div>
                      ) : m.fileType === 'application/pdf' ? (
                        /* Point 3: PDF Direct Download Only */
                        <a href={m.data} download={m.fileName} className="flex items-center gap-4 p-2 group hover:bg-white/5 rounded-xl transition-all">
                           <div className="p-3 bg-red-600/20 rounded-xl"><Download size={20} className="text-red-600" /></div>
                           <div className="leading-tight overflow-hidden">
                             <p className="text-xs font-bold truncate text-white max-w-[120px]">{m.fileName}</p>
                             <p className="text-[9px] text-zinc-500 uppercase font-black italic">Download PDF</p>
                           </div>
                        </a>
                      ) : (
                        /* Point 3: Safe View for .txt/converted files */
                        <button onClick={() => setPreviewFile({ data: m.data, type: m.fileType, name: m.fileName, id: m.id })} className="flex items-center gap-4 p-1">
                          <div className="p-3 bg-zinc-900 rounded-xl border border-white/5"><FileText size={20} className="text-red-600" /></div>
                          <div className="leading-tight text-left overflow-hidden">
                            <p className="text-xs font-bold truncate text-white max-w-[120px]">{m.fileName}</p>
                            <p className="text-[9px] text-red-600 uppercase font-black tracking-widest italic">View Payload</p>
                          </div>
                        </button>
                      )}
                    </div>
                  ) : <p className="text-sm leading-relaxed font-medium tracking-wide">{m.content}</p>}
                </div>
                <span className="text-[8px] text-zinc-700 font-black tracking-[0.2em] uppercase mt-1.5 px-1">{m.sender}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </main>

      {/* --- FOOTER --- */}
      <footer className="p-5 md:p-10 bg-black shrink-0 border-t border-white/5 z-[500]">
        <div className="max-w-4xl mx-auto flex gap-3 items-center bg-[#111] p-1.5 rounded-[28px] border border-white/5 focus-within:border-red-600/40 transition-all shadow-2xl">
          <button onClick={() => fileInputRef.current.click()} className="p-3 text-zinc-600 hover:text-red-600 active:scale-90 transition-all"><Paperclip size={18} /></button>
          <button onMouseDown={startRecording} onMouseUp={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }} onTouchStart={startRecording} onTouchEnd={() => { if(mediaRecorder.current) mediaRecorder.current.stop(); setIsRecording(false); }}
            className={`p-3 rounded-full transition-all ${isRecording ? 'text-white bg-red-600 animate-pulse' : 'text-zinc-600 hover:text-red-600'}`}
          ><Mic size={18}/></button>
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          <input className="flex-1 bg-transparent py-3 text-sm outline-none text-white placeholder:text-zinc-800 font-bold uppercase tracking-wider" placeholder="INITIALIZE PAYLOAD..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} />
          <button onClick={() => { if(inputText) { onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }); setInputText(""); } }} className="bg-red-600 p-4 rounded-2xl text-white hover:bg-red-500 shadow-lg active:scale-95 transition-all"><Send size={18} /></button>
        </div>
      </footer>

      {/* --- PREVIEW MODAL --- */}
      {previewFile && (
        <div className="fixed inset-0 z-[1100] bg-black/98 flex flex-col items-center justify-center p-6 backdrop-blur-3xl animate-in fade-in">
          <button onClick={() => setPreviewFile(null)} className="absolute top-10 right-10 text-zinc-600 hover:text-white transition-all"><X size={32}/></button>
          <div className="max-w-4xl w-full flex flex-col items-center">
            <div className="relative p-2 bg-zinc-950 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl select-none">
              {previewFile.type.includes('image') ? (
                <img src={previewFile.data} className="max-h-[65vh] rounded-2xl pointer-events-none" onContextMenu={(e)=>e.preventDefault()} alt="confidential" />
              ) : (
                <div className="p-8 md:p-12 bg-zinc-900 rounded-2xl max-h-[60vh] overflow-y-auto w-full min-w-[300px] md:min-w-[600px]">
                   <p className="text-[10px] text-red-600 font-black mb-4 uppercase tracking-widest border-b border-red-600/20 pb-2">Source: {previewFile.name}</p>
                   <pre className="text-zinc-400 text-xs font-mono leading-relaxed whitespace-pre-wrap">
                      {atob(previewFile.data.split(',')[1])}
                   </pre>
                </div>
              )}
              <div className="absolute inset-0 bg-transparent z-10" />
            </div>
            <button onClick={() => burnEvidence(previewFile.id)} className="mt-12 px-14 py-5 bg-red-600 text-white rounded-full font-black text-[10px] tracking-[0.4em] uppercase flex items-center gap-3 active:scale-95 transition-all"><Flame size={20}/> SHRED EVIDENCE</button>
          </div>
        </div>
      )}

      {/* --- CALLING OVERLAY --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[1200] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95">
          <div className="bg-[#0c0c0c] border border-white/5 p-12 rounded-[48px] text-center w-full max-w-sm shadow-2xl">
            <div className="relative w-24 h-24 mx-auto mb-10">
              <div className={`absolute inset-0 bg-red-600 rounded-full blur-3xl opacity-20 ${!isCallActive && 'animate-ping'}`} />
              <div className="relative w-full h-full bg-black rounded-full flex items-center justify-center border border-red-600/40"><Phone size={36} className="text-red-600 animate-pulse" /></div>
            </div>
            <h2 className="text-white font-black text-2xl tracking-[0.3em] uppercase italic mb-1">{isCallActive ? "LINK OPEN" : "INBOUND SIGNAL"}</h2>
            <p className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-12">Encrypted Audio Channel</p>
            <div className="flex justify-center gap-8">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="p-6 bg-zinc-900 text-red-500 rounded-full border border-red-500/20 active:scale-95"><PhoneOff size={24}/></button>
                  <button onClick={onStartCall} className="p-6 bg-red-600 text-white rounded-full shadow-[0_0_30px_rgba(220,38,38,0.3)] active:scale-110 transition-transform"><Phone size={24}/></button>
                </>
              ) : ( <button onClick={onEndCall} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black text-xs tracking-[0.4em] uppercase shadow-lg active:scale-95">TERMINATE SESSION</button> )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        audio::-webkit-media-controls-panel { background-color: #111; }
        audio { filter: invert(1) hue-rotate(180deg) brightness(1.5); }
      `}</style>
    </div>
  );
}
