import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, ShieldAlert, Search } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [isPanic, setIsPanic] = useState(false); 
  const [nukeCountdown, setNukeCountdown] = useState(null);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef();

  const playSound = (type) => {
    const sounds = {
      send: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
      burn: 'https://assets.mixkit.co/active_storage/sfx/159/159-preview.mp3',
    };
    new Audio(sounds[type]).play().catch(() => {});
  };

  // --- BURNING LOGIC ---
  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null); // Close the modal
    playSound('burn');
  };

  // --- VOICE RECORDING LOGIC ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];
      
      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          onSendMessage({ 
            type: 'file', 
            fileType: 'audio/webm', 
            fileName: `VOICE_${Date.now()}.webm`, 
            data: reader.result,
            id: Math.random().toString(36).substr(2, 9)
          });
        };
        reader.readAsDataURL(audioBlob);
        
        // Kill mic tracks immediately
        if (recordingStream.current) {
          recordingStream.current.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (err) {
      alert("Mic access blocked. Check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  // --- IMAGE PREVIEW FIX ---
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      onSendMessage({
        type: 'file',
        fileType: file.type,
        fileName: file.name,
        data: event.target.result,
        id: Math.random().toString(36).substr(2, 9)
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null; // Reset input
  };

  // --- PANIC & SCROLL ---
  const togglePanic = () => setIsPanic(prev => !prev);
  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === "Escape") togglePanic(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isPanic) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, viewedMessages, isPanic]);

  if (isPanic) return <div onDoubleClick={togglePanic} className="fixed inset-0 bg-white z-[9999] flex flex-col p-10 font-sans">...Fake Google Page...</div>;

  return (
    <div className="flex flex-col h-screen w-full max-w-[1600px] mx-auto bg-black md:border-x border-white/5 relative font-sans overflow-hidden select-none">
      
      {/* SHRED MODAL (FIXED) */}
      {previewFile && (
        <div className="fixed inset-0 z-[500] bg-black/98 flex flex-col items-center justify-center p-4 backdrop-blur-3xl">
          <div className="max-w-4xl w-full text-center relative">
            <button onClick={() => setPreviewFile(null)} className="absolute -top-12 right-0 text-white hover:text-red-500"><X size={32}/></button>
            <div className="bg-zinc-900 p-2 rounded-2xl border border-white/10">
              {previewFile.fileType?.includes('image') ? (
                <img src={previewFile.data} className="max-h-[65vh] mx-auto rounded-xl" alt="preview" />
              ) : (
                <div className="p-20"><FileText size={80} className="mx-auto text-green-500 mb-4"/><p className="text-white">{previewFile.fileName}</p></div>
              )}
            </div>
            <button 
              onClick={() => burnEvidence(previewFile.id)} 
              className="mt-8 px-10 py-5 bg-red-600 text-white font-black rounded-full flex items-center gap-3 mx-auto shadow-2xl hover:bg-red-500 transition-all"
            >
              <Flame size={20}/> SHRED EVIDENCE
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="px-6 py-6 md:px-10 border-b border-white/5 flex justify-between items-center bg-black">
        <div className="flex items-center gap-4">
          <div onDoubleClick={togglePanic} className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 border border-green-500/20 cursor-pointer shadow-[0_0_15px_rgba(34,197,94,0.1)]">
            <Zap size={24} fill="currentColor" />
          </div>
          <h1 className="text-sm font-black tracking-widest text-white uppercase italic">Underworld v5.1</h1>
        </div>
        {peerJoined && <button onClick={onStartCall} className="p-3 bg-white/5 text-green-500 rounded-xl border border-white/10 hover:scale-110 transition-transform"><Phone size={18} /></button>}
      </header>

      {/* CHAT AREA */}
      <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-8 bg-zinc-950 scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'} group`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${isOwn ? 'bg-green-600/20 border-green-500/30 text-green-500' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}><User size={20} /></div>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div className={`p-5 rounded-2xl md:rounded-[30px] border transition-all ${isBurned ? 'bg-zinc-900/10 border-dashed border-zinc-800 text-zinc-800' : (isOwn ? 'bg-green-600/10 border-green-500/20 text-white shadow-xl' : 'bg-zinc-900 border-zinc-800 text-zinc-100')}`}>
                  {isBurned ? (
                    <div className="flex items-center gap-2 italic text-[12px]"> <Flame size={14} /> Shredded </div>
                  ) : m.type === 'file' ? (
                    <button onClick={() => setPreviewFile(m)} className="flex items-center gap-4 group/item text-left">
                      {m.fileType?.includes('audio') ? (
                        <div className="flex items-center gap-3">
                          <Music size={24} className="text-green-500" />
                          <audio src={m.data} controls className="h-8 w-40 invert brightness-150" onEnded={() => burnEvidence(m.id)} />
                        </div>
                      ) : (
                        <>
                          {m.fileType?.includes('image') ? <img src={m.data} className="w-12 h-12 rounded-lg blur-[4px]" /> : <FileText size={24} className="text-green-500" />}
                          <div><p className="text-[12px] font-bold truncate max-w-[150px]">{m.fileName}</p><p className="text-[8px] text-zinc-500 font-black uppercase">Inspect payload</p></div>
                        </>
                      )}
                    </button>
                  ) : <p className="text-[15px] leading-relaxed font-medium">{m.content}</p>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* FOOTER */}
      <footer className="p-6 md:p-10 bg-black">
        <div className="max-w-4xl mx-auto flex gap-4 items-center bg-zinc-900 p-2.5 rounded-[30px] border border-zinc-800 focus-within:border-green-600/40 shadow-2xl transition-all">
          <button onClick={() => fileInputRef.current.click()} className="p-4 text-zinc-600 hover:text-white"><Paperclip size={22} /></button>
          
          {/* VOICE TRIGGER (FIXED) */}
          <button 
            onMouseDown={startRecording} 
            onMouseUp={stopRecording} 
            onMouseLeave={stopRecording}
            className={`p-4 transition-all rounded-full ${isRecording ? 'text-red-500 bg-red-500/10 animate-pulse scale-125' : 'text-zinc-600 hover:text-green-500'}`}
          >
            <Mic size={22}/>
          </button>
          
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          
          <input 
            className="flex-1 bg-transparent py-4 text-[15px] outline-none text-zinc-100 placeholder:text-zinc-800" 
            placeholder={isRecording ? "Capturing audio..." : "Deploy signal..."} 
            value={inputText} 
            onChange={(e) => setInputText(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && inputText && (onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }), setInputText(""), playSound('send'))} 
          />
          
          <button onClick={() => inputText && (onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36).substr(2,9) }), setInputText(""), playSound('send'))} className="bg-green-600 p-4 rounded-[20px] text-white hover:bg-green-500 shadow-xl"><Send size={22} /></button>
        </div>
      </footer>
    </div>
  );
}
