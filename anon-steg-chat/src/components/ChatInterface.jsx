import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Trash2, User, Mic, Phone } from 'lucide-react';

export default function ChatInterface({
  user,
  messages,
  peerJoined,
  onSendMessage,
  onStartCall,
  isCallActive,
  remoteStream
}) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef(null);
  const remoteAudioRef = useRef(null);

  // ✅ CALL AUDIO FIX (MOBILE SAFE)
  useEffect(() => {
    if (remoteStream && remoteAudioRef.current) {
      const audio = remoteAudioRef.current;
      audio.srcObject = remoteStream;

      const play = async () => {
        try {
          await audio.play();
        } catch {
          setTimeout(() => audio.play().catch(() => {}), 500);
        }
      };

      play();
    }
  }, [remoteStream]);

  // ✅ AUTO SCROLL FIX
  useEffect(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }, [messages]);

  // ✅ RECORDING FIX (NO 0 SEC)
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;

      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunks.current.push(e.data);
        }
      };

      mediaRecorder.current.onstop = () => {
        if (audioChunks.current.length === 0) return;

        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);

        onSendMessage({
          type: 'audio',
          url,
          id: Date.now(),
          sender: user.codename
        });

        recordingStream.current.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start(200); // 🔥 FIX
      setIsRecording(true);

    } catch {
      alert("Mic permission required");
    }
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();
    setIsRecording(false);
  };

  // ✅ FILE FIX
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    onSendMessage({
      type: 'file',
      url,
      name: file.name,
      id: Date.now(),
      sender: user.codename
    });

    e.target.value = null;
  };

  // ✅ SEND TEXT
  const sendText = () => {
    if (!inputText.trim()) return;

    onSendMessage({
      type: 'text',
      content: inputText,
      id: Date.now(),
      sender: user.codename
    });

    setInputText("");
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-black text-white">

      {/* AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* HEADER */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black border-b border-white/10 h-[85px] md:h-[100px] flex items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3">
          <div className="text-red-600 font-bold">UNDERWORLD</div>
        </div>

        {peerJoined && !isCallActive && (
          <button onClick={onStartCall} className="text-red-600">
            <Phone size={20} />
          </button>
        )}

        <button onClick={() => window.location.reload()}>
          <Trash2 size={18} />
        </button>
      </header>

      {/* ✅ CHAT AREA FIXED */}
      <main className="flex-1 overflow-y-auto pt-[calc(85px+env(safe-area-inset-top))] md:pt-[calc(100px+env(safe-area-inset-top))] pb-6 px-4 space-y-4">

        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;

          return (
            <div key={i} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              
              <div className="max-w-[75%]">

                {/* TEXT */}
                {m.type === "text" && (
                  <div className="bg-[#111] px-4 py-3 rounded-xl">
                    {m.content}
                  </div>
                )}

                {/* AUDIO */}
                {m.type === "audio" && (
                  <audio controls src={m.url} className="w-full" />
                )}

                {/* FILE */}
                {m.type === "file" && (
                  <a href={m.url} download={m.name} className="block bg-[#111] px-4 py-3 rounded-xl">
                    📎 {m.name}
                  </a>
                )}

              </div>

            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </main>

      {/* FOOTER */}
      <footer className="p-4 border-t border-white/10">
        <div className="flex gap-2 items-center bg-[#111] rounded-full px-3 py-2">

          <button onClick={() => fileInputRef.current.click()}>
            <Paperclip size={18} />
          </button>

          <button
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={isRecording ? "text-red-600" : ""}
          >
            <Mic size={18} />
          </button>

          <input type="file" ref={fileInputRef} hidden onChange={handleFile} />

          <input
            className="flex-1 bg-transparent outline-none text-white"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
          />

          <button onClick={sendText}>
            <Send size={18} />
          </button>

        </div>
      </footer>

    </div>
  );
}
