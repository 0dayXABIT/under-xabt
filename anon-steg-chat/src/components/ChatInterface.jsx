import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Music, FileText, Trash2, User, Mic, Phone, X, Zap, Eye, Flame, PhoneOff } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall, remoteStream }) {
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

  // 🔥 CALL STATE LOGIC
  useEffect(() => {
    if (incomingCall && !isCallActive) {
      setCallStatus("incoming");
    } else if (isCallActive) {
      setCallStatus("active");
    } else {
      setCallStatus("idle");
    }
  }, [incomingCall, isCallActive]);

  // 🔥 AUDIO FIX
  useEffect(() => {
    if (remoteStream && remoteAudioRef.current) {
      const audio = remoteAudioRef.current;
      audio.srcObject = remoteStream;
      audio.play().catch(() => {
        setTimeout(() => audio.play().catch(() => {}), 500);
      });
    }
  }, [remoteStream]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🔥 CALL FUNCTIONS
  const handleStartCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setCallStatus("calling");
      onStartCall(stream);
    } catch {
      alert("Mic required");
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

  // 🔥 FILE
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

  // 🔥 RECORD FIX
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
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({
          type: 'file',
          fileType: 'audio/webm',
          fileName: "VOICE_NOTE",
          data: reader.result,
          id: Date.now()
        });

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

      {/* AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* HEADER */}
      <header className="px-6 py-5 bg-black border-b border-green-500/10 flex justify-between items-center">
        <h1 className="text-white">Underworld</h1>

        {peerJoined && !isCallActive && (
          <button onClick={handleStartCall}>
            <Phone />
          </button>
        )}
      </header>

      {/* CHAT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((m, i) => (
          <div key={i}>{m.content}</div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* FOOTER */}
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

      {/* 🔥 CALL UI */}
      {callStatus !== "idle" && (
        <div className="fixed inset-0 z-[999] bg-black/95 flex items-center justify-center">

          <div className="text-center">

            <div className="w-24 h-24 rounded-full bg-green-600/20 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Phone size={40} className="text-green-500" />
            </div>

            <h2 className="text-white text-xl font-bold uppercase">
              {callStatus === "calling" && "Calling..."}
              {callStatus === "incoming" && "Incoming Call"}
              {callStatus === "active" && "Call Active"}
            </h2>

            <div className="flex justify-center gap-6 mt-10">

              {callStatus === "incoming" && (
                <>
                  <button onClick={handleEndCall} className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center">
                    <PhoneOff />
                  </button>

                  <button onClick={handleAcceptCall} className="w-16 h-16 rounded-full bg-green-600 flex items-center justify-center">
                    <Phone />
                  </button>
                </>
              )}

              {callStatus === "calling" && (
                <button onClick={handleEndCall} className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center">
                  <PhoneOff />
                </button>
              )}

              {callStatus === "active" && (
                <button onClick={handleEndCall} className="px-8 py-4 bg-red-600 rounded-xl font-bold">
                  END CALL
                </button>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
