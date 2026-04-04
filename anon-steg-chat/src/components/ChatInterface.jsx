import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Mic, Phone, PhoneOff } from 'lucide-react';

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
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);

  const fileRef = useRef();
  const mediaRecorder = useRef();
  const chunks = useRef([]);
  const bottomRef = useRef();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ✅ SEND TEXT
  const sendText = () => {
    if (!text.trim()) return;
    onSendMessage({
      type: "text",
      content: text,
      id: Date.now()
    });
    setText("");
  };

  // ✅ FILE UPLOAD (FIXED MOBILE)
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    onSendMessage({
      type: "file",
      fileType: file.type,
      fileName: file.name,
      data: url,
      id: Date.now()
    });

    e.target.value = null; // 🔥 important fix
  };

  // ✅ VOICE RECORD (WORKING)
  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    mediaRecorder.current = new MediaRecorder(stream);
    chunks.current = [];

    mediaRecorder.current.ondataavailable = e => {
      chunks.current.push(e.data);
    };

    mediaRecorder.current.onstop = () => {
      const blob = new Blob(chunks.current, { type: "audio/mp3" });
      const url = URL.createObjectURL(blob);

      onSendMessage({
        type: "audio",
        data: url,
        id: Date.now()
      });

      stream.getTracks().forEach(t => t.stop());
    };

    mediaRecorder.current.start();
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();
    setRecording(false);
  };

  return (
    <div className="flex flex-col h-[100svh] bg-[#0f172a] text-white">

      {/* HEADER */}
      <div className="sticky top-0 z-50 bg-[#1e293b] px-4 py-3 flex justify-between items-center shadow-md">
        <div>
          <h1 className="font-semibold text-lg">Underworld</h1>
          <p className="text-xs text-green-400">
            {peerJoined ? "Online" : "Connecting..."}
          </p>
        </div>

        {peerJoined && !isCallActive && (
          <button onClick={onStartCall}>
            <Phone />
          </button>
        )}
      </div>

      {/* CALL UI */}
      {(incomingCall || isCallActive) && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
          <div className="bg-[#1e293b] p-6 rounded-xl text-center">
            <h2 className="mb-4">
              {isCallActive ? "Call Active" : "Incoming Call"}
            </h2>

            {!isCallActive ? (
              <div className="flex gap-4 justify-center">
                <button onClick={onEndCall} className="bg-red-600 p-3 rounded-full">
                  <PhoneOff />
                </button>
                <button onClick={onStartCall} className="bg-green-600 p-3 rounded-full">
                  <Phone />
                </button>
              </div>
            ) : (
              <button onClick={onEndCall} className="bg-red-600 px-6 py-2 rounded">
                End Call
              </button>
            )}
          </div>
        </div>
      )}

      {/* CHAT */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">

        {messages.map((m, i) => {
          const own = m.sender === user.codename;

          return (
            <div key={i} className={`flex ${own ? "justify-end" : "justify-start"}`}>
              
              <div className={`max-w-[75%] p-3 rounded-2xl text-sm ${
                own ? "bg-green-600 text-white" : "bg-gray-700"
              }`}>

                {m.type === "text" && <p>{m.content}</p>}

                {m.type === "file" && m.fileType.startsWith("image") && (
                  <img src={m.data} className="rounded-lg max-h-60"/>
                )}

                {m.type === "file" && !m.fileType.startsWith("image") && (
                  <a href={m.data} target="_blank" className="underline text-blue-300">
                    {m.fileName}
                  </a>
                )}

                {m.type === "audio" && (
                  <audio controls src={m.data} className="w-full mt-2"/>
                )}

              </div>
            </div>
          );
        })}

        <div ref={bottomRef}/>
      </div>

      {/* INPUT */}
      <div className="p-3 bg-[#1e293b] flex items-center gap-2">

        <button onClick={() => fileRef.current.click()}>
          <Paperclip />
        </button>

        <input
          className="flex-1 bg-[#334155] px-3 py-2 rounded-lg outline-none"
          placeholder="Type message..."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendText()}
        />

        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          className={recording ? "text-red-500" : ""}
        >
          <Mic />
        </button>

        <button onClick={sendText} className="bg-green-600 p-2 rounded-lg">
          <Send size={16}/>
        </button>

        <input type="file" hidden ref={fileRef} onChange={handleFile}/>
      </div>
    </div>
  );
}
