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
  onEndCall
}) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // 🔄 Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ☣️ Dangerous file detection
  const isDangerousFile = (type, name) => {
    return type.includes("javascript") || type.includes("html") || name.match(/\.(js|html|exe|sh)$/);
  };

  // 📎 File Upload
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      let data = event.target.result;
      let finalType = file.type;
      let finalName = file.name;

      if (isDangerousFile(file.type, file.name)) {
        finalType = "text/plain";
        finalName = file.name + ".txt";
        try {
          data = atob(data.split(",")[1]);
        } catch {}
      }

      onSendMessage({
        type: "file",
        fileType: finalType,
        fileName: finalName,
        data,
        id: Math.random().toString(36).substr(2, 9)
      });
    };

    reader.readAsDataURL(file);
  };

  // 🔥 Burn message
  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
  };

  // 🎤 Recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;

      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = e => audioChunks.current.push(e.data);

      mediaRecorder.current.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: "audio/webm" });

        const reader = new FileReader();
        reader.onloadend = () => {
          onSendMessage({
            type: "file",
            fileType: "audio/webm",
            fileName: "voice_note",
            data: reader.result,
            id: Math.random().toString(36).substr(2, 9)
          });
        };

        reader.readAsDataURL(blob);
        recordingStream.current.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch {
      alert("Mic permission required");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  const sendText = () => {
    if (!inputText.trim()) return;

    onSendMessage({
      content: inputText,
      type: "text",
      id: Math.random().toString(36).substr(2, 9)
    });

    setInputText("");
  };

  return (
    <div className="flex flex-col h-[100svh] bg-[#0b0f0c] text-white font-[Rajdhani]">

      {/* 📞 CALL OVERLAY */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="bg-[#111] p-8 rounded-3xl text-center border border-green-500/20">
            <Phone className="mx-auto text-green-500 mb-4 animate-pulse" size={40} />
            <h2 className="text-lg font-bold">
              {isCallActive ? "CALL ACTIVE" : "INCOMING CALL"}
            </h2>

            <div className="flex justify-center gap-6 mt-6">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="bg-red-600 p-4 rounded-full">
                    <PhoneOff />
                  </button>
                  <button onClick={onStartCall} className="bg-green-600 p-4 rounded-full">
                    <Phone />
                  </button>
                </>
              ) : (
                <button onClick={onEndCall} className="bg-red-600 px-6 py-3 rounded-xl">
                  END CALL
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="flex justify-between items-center px-4 py-3 bg-[#0d0d0d] border-b border-green-500/10 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Zap className="text-green-500" />
          <div>
            <h1 className="font-bold text-[16px] tracking-widest">UNDERWORLD</h1>
            <p className="text-green-500 text-xs">
              {peerJoined ? "LINK ACTIVE" : "CONNECTING"}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="bg-green-600/20 p-2 rounded-lg">
              <Phone size={16} />
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-400">
            <Trash2 size={16} />
          </button>
        </div>
      </header>

      {/* CHAT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const burned = viewedMessages.has(m.id);

          return (
            <div key={i} className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"}`}>

              {/* 👤 Avatar */}
              <div className="w-8 h-8 flex items-center justify-center bg-zinc-800 rounded-full">
                <User size={14} />
              </div>

              <div className={`p-3 rounded-xl max-w-[70%] ${
                burned ? "opacity-30 line-through" :
                isOwn ? "bg-green-600/20 border border-green-500/20" :
                "bg-zinc-800"
              }`}>

                {burned ? (
                  <div className="flex gap-2 text-xs">
                    <Flame size={12}/> Burned
                  </div>
                ) : m.type === "file" ? (
                  <>
                    {m.fileType.includes("audio") ? (
                      <audio src={m.data} controls onEnded={() => burnEvidence(m.id)} />
                    ) : m.fileType.includes("image") ? (
                      <button onClick={() => burnEvidence(m.id)}>
                        <FileText />
                        <p className="text-xs">Encrypted Image</p>
                      </button>
                    ) : (
                      <pre className="text-xs whitespace-pre-wrap">{m.data}</pre>
                    )}
                  </>
                ) : (
                  <p>{m.content}</p>
                )}

              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <div className="p-3 bg-[#0d0d0d] border-t border-green-500/10">
        <div className="flex items-center gap-2 bg-[#151515] rounded-full px-3 py-2">

          <button onClick={() => fileInputRef.current.click()}>
            <Paperclip />
          </button>

          <input
            className="flex-1 bg-transparent outline-none text-[15px]"
            placeholder="Type message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
          />

          {/* 🎤 Record */}
          <button
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={isRecording ? "text-red-500 animate-pulse" : ""}
          >
            <Mic />
          </button>

          <button onClick={sendText} className="bg-green-600 p-2 rounded-full">
            <Send size={16} />
          </button>

          <input type="file" hidden ref={fileInputRef} onChange={handleFile} />
        </div>
      </div>

    </div>
  );
}
