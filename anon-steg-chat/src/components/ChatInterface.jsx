import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, PhoneOff } from 'lucide-react';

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

  // ✅ NEW: remote audio ref (CALL FIX)
  const remoteAudioRef = useRef(null);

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

  // ✅ FIXED: message + scroll
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      lastMsg.sender === user.codename ? playSound('send') : playSound('receive');
    }
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }, [messages]);

  // ✅ FIXED: MOBILE CALL AUDIO PLAYBACK
  useEffect(() => {
    if (isCallActive && remoteStream && remoteAudioRef.current) {
      const audio = remoteAudioRef.current;

      if (audio.srcObject !== remoteStream) {
        audio.srcObject = remoteStream;
      }

      const playAudio = async () => {
        try {
          await audio.play();
        } catch (err) {
          setTimeout(() => {
            audio.play().catch(() => {});
          }, 500);
        }
      };

      playAudio();
    }
  }, [isCallActive, remoteStream]);

  // --- FILE ---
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

  // ✅ FIXED: RECORDING (mobile safe)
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
          fileName: `REC_${Date.now()}`,
          data: reader.result,
          id: Math.random().toString(36).substr(2, 9)
        });

        reader.readAsDataURL(blob);
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start(200); // 🔥 FIX
      setIsRecording(true);
    } catch (e) { alert("Mic required"); }
  };

  // ✅ FIXED: START CALL (mobile mic attach)
  const handleStartCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      // 🔥 IMPORTANT: pass stream
      onStartCall(stream);

    } catch (err) {
      alert("Mic permission required for calling");
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[1600px] mx-auto bg-black md:border-x border-white/5 relative font-sans overflow-hidden">
      
      {/* ✅ AUDIO ELEMENT (CALL FIX) */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* --- CALLING OVERLAY --- */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 z-[600] bg-black/90 backdrop-blur-3xl flex items-center justify-center p-6">
          <div className="bg-zinc-900 border border-green-500/20 p-10 rounded-[50px] text-center w-full max-w-sm">
            <h2 className="text-white font-black text-2xl mb-4">
              {isCallActive ? "LINE ACTIVE" : "SIGNAL INBOUND"}
            </h2>
            <div className="flex justify-center gap-8 mt-8">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall}><PhoneOff /></button>
                  <button onClick={handleStartCall}><Phone /></button>
                </>
              ) : (
                <button onClick={onEndCall}>END</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER --- */}
      <header className="px-6 py-5 bg-black border-b border-green-500/10 flex justify-between items-center">
        <h1 className="text-white">Underworld</h1>

        {peerJoined && !isCallActive && (
          <button onClick={handleStartCall}>
            <Phone />
          </button>
        )}
      </header>

      {/* --- CHAT --- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((m, i) => (
          <div key={i}>{m.content}</div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* --- FOOTER --- */}
      <footer className="p-4 bg-black">
        <div className="flex gap-2">
          <button onClick={() => fileInputRef.current.click()}>
            <Paperclip />
          </button>

          <button onMouseDown={startRecording} onMouseUp={() => {
            mediaRecorder.current?.stop();
            setIsRecording(false);
          }}>
            <Mic />
          </button>

          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />

          <input value={inputText} onChange={(e) => setInputText(e.target.value)} />

          <button onClick={() => {
            if (inputText) {
              onSendMessage({ content: inputText, type: 'text' });
              setInputText("");
            }
          }}>
            <Send />
          </button>
        </div>
      </footer>
    </div>
  );
}
