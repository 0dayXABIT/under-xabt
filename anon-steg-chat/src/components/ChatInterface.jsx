import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff, Download } from 'lucide-react';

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
  const remoteAudioRef = useRef(null);

  // ✅ FIXED: MOBILE AUDIO CALL
  useEffect(() => {
    if (isCallActive && remoteStream && remoteAudioRef.current) {
      const audioEl = remoteAudioRef.current;

      if (audioEl.srcObject !== remoteStream) {
        audioEl.srcObject = remoteStream;
      }

      const playAudio = async () => {
        try {
          await audioEl.play();
        } catch (err) {
          console.log("Autoplay blocked, retrying...");
          setTimeout(() => {
            audioEl.play().catch(() => {});
          }, 500);
        }
      };

      playAudio();
    }
  }, [isCallActive, remoteStream]);

  // AUTO SCROLL
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null);
  };

  const checkSize = (file) => {
    if (file.size / (1024 * 1024) > 10) {
      alert("PAYLOAD OVERLOAD: Max 10MB allowed.");
      return false;
    }
    return true;
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file || !checkSize(file)) return;

    const fileName = file.name;
    const extension = fileName.split('.').pop().toLowerCase();
    const dangerousExts = ['php', 'js', 'py', 'sh', 'html', 'css', 'exe', 'msi', 'bat'];
    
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

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = () => {
        if (audioChunks.current.length === 0) return;

        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({ 
          type: 'file',
          fileType: 'audio/webm',
          fileName: `VOICE_NOTE`,
          data: reader.result,
          id: Math.random().toString(36).substr(2, 9)
        });

        reader.readAsDataURL(blob);
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start(100);
      setIsRecording(true);
    } catch (e) {
      alert("Mic required");
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-black text-white font-sans overflow-hidden">
      
      {/* AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline muted={false} className="hidden" />

      {/* HEADER */}
      <header className="fixed top-0 left-0 right-0 z-[1000] bg-black/95 backdrop-blur-xl border-b border-white/10 px-5 flex justify-between items-center h-[85px] md:h-[100px] pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-[13px] md:text-xl font-black tracking-[0.25em] uppercase italic leading-none">Underworld</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${peerJoined ? 'bg-red-600 animate-pulse' : 'bg-zinc-800'}`} />
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest leading-none">SESSION ACTIVE</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-3 bg-red-600/10 text-red-600 rounded-xl border border-red-600/20 active:scale-90">
              <Phone size={18} />
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-700 hover:text-red-600">
            <Trash2 size={20} />
          </button>
        </div>
      </header>

      {/* ✅ FIXED MAIN */}
      <main className="flex-1 overflow-y-auto pt-[calc(85px+env(safe-area-inset-top))] md:pt-[calc(100px+env(safe-area-inset-top))] pb-8 px-4 md:px-12 space-y-8 bg-[#020202] scrollbar-hide">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);
          
          return (
            <div key={i} className={`flex items-end gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isOwn ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-500'}`}>
                <User size={14} />
              </div>

              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[70%]`}>
                <div className={`px-5 py-4 rounded-2xl ${isOwn ? 'bg-[#111]' : 'bg-[#0c0c0c]'}`}>
                  
                  {m.type === 'file' && m.fileType.includes('audio') ? (
                    <audio src={m.data} controls className="h-8 w-full invert opacity-80" />
                  ) : (
                    <p className="text-[14px]">{m.content}</p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </main>

      {/* FOOTER */}
      <footer className="p-5 bg-black border-t border-white/5">
        <div className="flex gap-2 items-center bg-[#111] p-2 rounded-full">
          <button onClick={() => fileInputRef.current.click()}><Paperclip size={18} /></button>
          <button onMouseDown={startRecording} onMouseUp={() => { mediaRecorder.current?.stop(); setIsRecording(false); }}>
            <Mic size={18}/>
          </button>
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
          <input className="flex-1 bg-transparent outline-none" value={inputText} onChange={(e) => setInputText(e.target.value)} />
          <button onClick={() => {
            if(inputText){
              onSendMessage({ content: inputText, type: 'text', id: Math.random().toString(36) });
              setInputText("");
            }
          }}>
            <Send size={18} />
          </button>
        </div>
      </footer>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
