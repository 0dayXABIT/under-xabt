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
  remoteStream
}) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [callStatus, setCallStatus] = useState("idle");

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);
  const remoteAudioRef = useRef(null);

  // 🔥 CALL STATE
  useEffect(() => {
    if (incomingCall && !isCallActive) setCallStatus("incoming");
    else if (isCallActive) setCallStatus("active");
    else setCallStatus("idle");
  }, [incomingCall, isCallActive]);

  // 🔥 AUDIO FIX (MOBILE)
  useEffect(() => {
    if (remoteStream && remoteAudioRef.current) {
      const audio = remoteAudioRef.current;
      audio.srcObject = remoteStream;
      audio.muted = false;

      const playAudio = () => {
        audio.play().catch(() => {
          setTimeout(() => audio.play().catch(() => {}), 300);
        });
      };

      playAudio();
    }
  }, [remoteStream]);

  // 🔥 AUTO SCROLL FIX
  useEffect(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }, [messages]);

  // 🔥 CALL HANDLERS
  const handleStartCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      setCallStatus("calling");
      onStartCall(stream);
    } catch {
      alert("Mic permission required");
    }
  };

  const handleAcceptCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setCallStatus("active");
      onStartCall(stream);
    } catch {
      alert("Mic required");
    }
  };

  const handleEndCall = () => {
    setCallStatus("idle");
    onEndCall();
  };

  // 🔥 FILE FIX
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

  // 🔥 RECORD FIX (0s BUG FIXED)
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
            type: 'file',
            fileType: 'audio/webm',
            fileName: 'VOICE_NOTE',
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
      alert("Mic required");
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-black text-white overflow-hidden">

      {/* 🔊 AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* 🔥 HEADER FIXED */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/95 border-b border-white/10 px-5 h-[80px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="text-red-600" />
          <h1 className="font-bold tracking-widest uppercase">Underworld</h1>
        </div>

        {peerJoined && !isCallActive && (
          <button onClick={handleStartCall} className="p-2">
            <Phone />
          </button>
        )}
      </header>

      {/* 🔥 CHAT FIX (NO OVERLAP) */}
      <main className="flex-1 overflow-y-auto pt-[90px] pb-[100px] px-4 space-y-6">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const burned = viewedMessages.has(m.id);

          return (
            <div key={i} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[75%]">

                {burned ? (
                  <div className="text-xs opacity-30 flex gap-2 italic">
                    <Flame size={12}/> Destroyed
                  </div>
                ) : m.type === 'text' ? (
                  <div className="bg-[#111] px-4 py-3 rounded-xl">
                    {m.content}
                  </div>
                ) : m.fileType?.includes('audio') ? (
                  <audio src={m.data} controls onEnded={() => setViewedMessages(prev => new Set([...prev, m.id]))} />
                ) : (
                  <button onClick={() => setPreviewFile(m)} className="bg-[#111] px-4 py-3 rounded-xl">
                    📎 {m.fileName}
                  </button>
                )}

              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </main>

      {/* 🔥 FOOTER FIX */}
      <footer className="fixed bottom-0 left-0 right-0 bg-black border-t border-white/10 p-3">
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
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && inputText && onSendMessage({ content: inputText, type: 'text', id: Date.now() })}
          />

          <button onClick={() => {
            if (inputText) {
              onSendMessage({ content: inputText, type: 'text', id: Date.now() });
              setInputText("");
            }
          }}>
            <Send />
          </button>

        </div>
      </footer>

      {/* 🔥 CALL UI */}
      {callStatus !== "idle" && (
        <div className="fixed inset-0 z-[999] bg-black/95 flex items-center justify-center">
          <div className="text-center">

            <div className="w-24 h-24 rounded-full bg-red-600/20 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Phone size={40} className="text-red-600" />
            </div>

            <h2 className="text-xl font-bold uppercase">
              {callStatus === "calling" && "Calling..."}
              {callStatus === "incoming" && "Incoming Call"}
              {callStatus === "active" && "Call Active"}
            </h2>

            <div className="flex gap-6 mt-10 justify-center">

              {callStatus === "incoming" && (
                <>
                  <button onClick={handleEndCall} className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
                    <PhoneOff />
                  </button>
                  <button onClick={handleAcceptCall} className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center">
                    <Phone />
                  </button>
                </>
              )}

              {callStatus === "calling" && (
                <button onClick={handleEndCall} className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
                  <PhoneOff />
                </button>
              )}

              {callStatus === "active" && (
                <button onClick={handleEndCall} className="px-8 py-4 bg-red-600 rounded-xl">
                  END CALL
                </button>
              )}

            </div>
          </div>
        </div>
      )}

      {/* 🔥 PREVIEW */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center">
          <div>
            <img src={previewFile.data} className="max-h-[70vh]" />
            <button onClick={() => {
              setViewedMessages(prev => new Set([...prev, previewFile.id]));
              setPreviewFile(null);
            }}>
              Burn
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
