import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff } from 'lucide-react';

export default function ChatInterface({
  user,
  messages,
  peerJoined,
  onSendMessage,
  onStartCall,
  incomingCall,
  isCallActive,
  onEndCall,
  remoteStream,
  onTyping
}) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [typing, setTyping] = useState(false);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const typingTimeout = useRef(null);

  // ✅ CALL AUDIO FIX (MOBILE SAFE)
  useEffect(() => {
    if (isCallActive && remoteStream && remoteAudioRef.current) {
      const audio = remoteAudioRef.current;
      audio.srcObject = remoteStream;

      audio.play().catch(() => {
        setTimeout(() => audio.play().catch(() => {}), 500);
      });
    }
  }, [isCallActive, remoteStream]);

  // ✅ AUTO SCROLL
  useEffect(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }, [messages]);

  // ✅ TYPING INDICATOR
  const handleTyping = (value) => {
    setInputText(value);
    onTyping?.(true);

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      onTyping?.(false);
    }, 1200);
  };

  // ✅ ONE-TIME DELETE
  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null);
  };

  // ✅ FILE HANDLING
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
        id: Date.now()
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  // ✅ VOICE RECORD FIX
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
        if (!audioChunks.current.length) return;

        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();

        reader.onloadend = () => {
          onSendMessage({
            type: 'audio',
            data: reader.result,
            id: Date.now()
          });
        };

        reader.readAsDataURL(blob);
        recordingStream.current.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start(200);
      setIsRecording(true);

    } catch {
      alert("Microphone permission required");
    }
  };

  // ✅ CALL START FIX
  const handleStartCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      onStartCall(stream);
    } catch {
      alert("Microphone required for calling");
    }
  };

  const sendText = () => {
    if (!inputText.trim()) return;

    onSendMessage({
      type: 'text',
      content: inputText,
      id: Date.now()
    });

    setInputText("");
    onTyping?.(false);
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-black text-white overflow-hidden">

      {/* AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* HEADER */}
      <header className="fixed top-0 w-full z-50 bg-black border-b border-white/10 px-5 h-[80px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="text-red-600" />
          <h1 className="font-bold tracking-widest">UNDERWORLD</h1>
        </div>

        {peerJoined && !isCallActive && (
          <button onClick={handleStartCall}>
            <Phone />
          </button>
        )}
      </header>

      {/* CHAT */}
      <main className="flex-1 overflow-y-auto pt-[90px] px-4 space-y-6">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const burned = viewedMessages.has(m.id);

          return (
            <div key={i} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[75%]">

                {burned ? (
                  <div className="text-xs opacity-30 italic flex items-center gap-2">
                    <Flame size={12}/> Destroyed
                  </div>
                ) : m.type === "text" ? (
                  <div className="bg-[#111] px-4 py-3 rounded-xl">
                    {m.content}
                  </div>
                ) : m.type === "audio" ? (
                  <audio
                    src={m.data}
                    controls
                    onEnded={() => burnEvidence(m.id)}
                  />
                ) : (
                  <button onClick={() => setPreviewFile(m)}>
                    <div className="bg-[#111] px-4 py-3 rounded-xl">
                      📎 {m.fileName}
                    </div>
                  </button>
                )}

              </div>
            </div>
          );
        })}

        {/* TYPING */}
        {typing && (
          <div className="text-xs opacity-50 italic">Typing...</div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* FOOTER */}
      <footer className="p-4 border-t border-white/10">
        <div className="flex items-center gap-2 bg-[#111] p-2 rounded-full">

          <button onClick={() => fileInputRef.current.click()}>
            <Paperclip />
          </button>

          <button
            onMouseDown={startRecording}
            onMouseUp={() => {
              mediaRecorder.current?.stop();
              setIsRecording(false);
            }}
          >
            <Mic />
          </button>

          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />

          <input
            className="flex-1 bg-transparent outline-none"
            value={inputText}
            onChange={(e) => handleTyping(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
          />

          <button onClick={sendText}>
            <Send />
          </button>

        </div>
      </footer>

      {/* PREVIEW */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center">
          <div>
            {previewFile.fileType?.includes("image") ? (
              <img src={previewFile.data} className="max-h-[70vh]" />
            ) : (
              <FileText size={60} />
            )}
            <button onClick={() => burnEvidence(previewFile.id)}>Burn</button>
          </div>
        </div>
      )}

      {/* CALL UI */}
      {isCallActive && (
        <div className="fixed inset-0 bg-black flex items-center justify-center">
          <button onClick={onEndCall}>
            <PhoneOff size={40} />
          </button>
        </div>
      )}
    </div>
  );
}
