import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, Flame, PhoneOff, X } from 'lucide-react';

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
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [preview, setPreview] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🔥 Burn after view
  const burn = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreview(null);
  };

  // ☣️ Dangerous file detection
  const isDanger = (name) => /\.(js|html|exe|sh)$/i.test(name);

  // 📎 File upload
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      let data = ev.target.result;

      if (isDanger(file.name)) {
        try {
          data = atob(data.split(",")[1]);
        } catch {}
      }

      onSendMessage({
        type: "file",
        fileType: isDanger(file.name) ? "text/plain" : file.type,
        fileName: isDanger(file.name) ? file.name + ".txt" : file.name,
        data,
        id: Math.random().toString(36)
      });
    };

    reader.readAsDataURL(file);
  };

  // 🎤 Voice
  const startRec = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;

    mediaRecorder.current = new MediaRecorder(stream);
    audioChunks.current = [];

    mediaRecorder.current.ondataavailable = e => audioChunks.current.push(e.data);

    mediaRecorder.current.onstop = () => {
      const blob = new Blob(audioChunks.current);
      const reader = new FileReader();
      reader.onloadend = () => {
        onSendMessage({
          type: "file",
          fileType: "audio/webm",
          fileName: "voice",
          data: reader.result,
          id: Math.random().toString(36)
        });
      };
      reader.readAsDataURL(blob);
      stream.getTracks().forEach(t => t.stop());
    };

    mediaRecorder.current.start();
    setIsRecording(true);
  };

  const stopRec = () => {
    mediaRecorder.current?.stop();
    setIsRecording(false);
  };

  const sendText = () => {
    if (!inputText.trim()) return;
    onSendMessage({ content: inputText, type: "text", id: Math.random().toString(36) });
    setInputText("");
  };

  return (
    <div className="flex flex-col h-[100svh] bg-[#0f1115] text-white font-[Rajdhani]">

      {/* 📞 CALL UI */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="bg-[#1a1d23] p-8 rounded-2xl text-center">
            <Phone className="mx-auto mb-4 text-green-400 animate-pulse"/>
            <h2>{isCallActive ? "CALL ACTIVE" : "INCOMING CALL"}</h2>
            <div className="flex gap-5 mt-5 justify-center">
              {!isCallActive ? (
                <>
                  <button onClick={onEndCall} className="bg-red-600 p-3 rounded-full"><PhoneOff/></button>
                  <button onClick={onStartCall} className="bg-green-600 p-3 rounded-full"><Phone/></button>
                </>
              ) : (
                <button onClick={onEndCall} className="bg-red-600 px-6 py-2 rounded">END</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🔥 HEADER (FIXED) */}
      <header className="sticky top-0 z-40 bg-[#141821] px-4 py-3 border-b border-zinc-800 flex justify-between items-center">
        <div>
          <h1 className="font-bold text-lg">UNDERWORLD</h1>
          <p className="text-green-400 text-xs">{peerJoined ? "LINK ACTIVE" : "CONNECTING"}</p>
        </div>
        <div className="flex gap-2">
          {peerJoined && <button onClick={onStartCall}><Phone/></button>}
          <button onClick={() => window.location.reload()}><Trash2/></button>
        </div>
      </header>

      {/* 💬 CHAT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => {
          const own = m.sender === user.codename;
          const burned = viewedMessages.has(m.id);

          return (
            <div key={i} className={`flex ${own ? "justify-end" : "justify-start"} gap-2`}>
              
              <div className="w-8 h-8 bg-zinc-700 rounded-full flex items-center justify-center">
                <User size={14}/>
              </div>

              <div className={`p-3 rounded-xl max-w-[70%] ${own ? "bg-green-600/20" : "bg-[#1c1f26]"}`}>

                {burned ? (
                  <div className="flex text-xs opacity-40">
                    <Flame size={12}/> Burned
                  </div>
                ) : m.type === "file" ? (
                  <>
                    {m.fileType.includes("image") && (
                      <img
                        src={m.data}
                        onClick={() => setPreview(m)}
                        className="w-40 rounded cursor-pointer"
                      />
                    )}

                    {m.fileType.includes("audio") && (
                      <audio
                        src={m.data}
                        controls
                        onEnded={() => burn(m.id)}
                      />
                    )}

                    {m.fileType === "text/plain" && (
                      <pre className="text-xs whitespace-pre-wrap">{m.data}</pre>
                    )}

                    {!m.fileType.includes("image") &&
                      !m.fileType.includes("audio") &&
                      m.fileType !== "text/plain" && (
                        <button onClick={() => setPreview(m)}>
                          <FileText/>
                          <p className="text-xs">{m.fileName}</p>
                        </button>
                      )}
                  </>
                ) : (
                  <p>{m.content}</p>
                )}

              </div>
            </div>
          );
        })}
        <div ref={bottomRef}/>
      </div>

      {/* ✏️ INPUT */}
      <div className="p-3 bg-[#141821] border-t border-zinc-800 flex gap-2">
        <button onClick={() => fileInputRef.current.click()}><Paperclip/></button>

        <input
          className="flex-1 bg-[#1c1f26] px-3 py-2 rounded outline-none"
          placeholder="Type..."
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendText()}
        />

        <button
          onMouseDown={startRec}
          onMouseUp={stopRec}
          onTouchStart={startRec}
          onTouchEnd={stopRec}
          className={isRecording ? "text-red-500" : ""}
        >
          <Mic/>
        </button>

        <button onClick={sendText}><Send/></button>

        <input type="file" hidden ref={fileInputRef} onChange={handleFile}/>
      </div>

      {/* 👁️ PREVIEW */}
      {preview && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50">
          <button onClick={() => setPreview(null)} className="absolute top-5 right-5"><X/></button>

          {preview.fileType.includes("image") ? (
            <img src={preview.data} className="max-h-[80vh]"/>
          ) : (
            <pre className="text-white p-5 max-w-lg">{preview.data}</pre>
          )}

          <button
            onClick={() => burn(preview.id)}
            className="absolute bottom-10 bg-red-600 px-6 py-2 rounded"
          >
            BURN
          </button>
        </div>
      )}
    </div>
  );
}
