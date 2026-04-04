import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, FileText, Trash2, User, Mic, Phone, X, Zap, Flame, PhoneOff } from 'lucide-react';

export default function ChatInterface({ user, messages, peerJoined, onSendMessage, onStartCall, incomingCall, isCallActive, onEndCall }) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [viewedMessages, setViewedMessages] = useState(new Set());
  const [previewFile, setPreviewFile] = useState(null);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef();

  // ✅ Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    onSendMessage({
      content: inputText,
      type: 'text',
      id: Math.random().toString(36)
    });
    setInputText("");
  };

  const burnEvidence = (id) => {
    setViewedMessages(prev => new Set([...prev, id]));
    setPreviewFile(null);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden font-[Orbitron]">

      {/* HEADER */}
      <header className="flex items-center justify-between px-4 py-3 md:px-8 md:py-5 border-b border-green-500/10 bg-black sticky top-0 z-50">
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center border border-green-500/30 rounded-xl text-green-500">
            <Zap size={18}/>
          </div>
          <div>
            <h1 className="text-sm md:text-lg font-bold tracking-widest">UNDERWORLD</h1>
            <p className="text-[10px] text-green-500">
              {peerJoined ? "LINK ACTIVE" : "CONNECTING"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {peerJoined && !isCallActive && (
            <button onClick={onStartCall} className="p-2 bg-green-600/20 rounded-lg">
              <Phone size={16}/>
            </button>
          )}
          <button onClick={() => window.location.reload()} className="p-2 text-zinc-500 hover:text-red-500">
            <Trash2 size={16}/>
          </button>
        </div>
      </header>

      {/* CHAT AREA */}
      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-10 md:py-8 space-y-6">

        {messages.map((m, i) => {
          const isOwn = m.sender === user.codename;
          const isBurned = viewedMessages.has(m.id);

          return (
            <div key={i} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>

              <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                isBurned
                  ? "opacity-30 line-through"
                  : isOwn
                  ? "bg-green-600/20 border border-green-500/30"
                  : "bg-zinc-900 border border-zinc-800"
              }`}>

                {isBurned ? (
                  <div className="flex items-center gap-2 text-xs">
                    <Flame size={12}/> Shredded
                  </div>
                ) : m.type === 'file' ? (
                  <button onClick={() => setPreviewFile(m)}>
                    <FileText size={20}/>
                    <p className="text-xs">{m.fileName}</p>
                  </button>
                ) : (
                  <p>{m.content}</p>
                )}

              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef}/>
      </div>

      {/* INPUT */}
      <div className="p-3 md:p-5 border-t border-green-500/10 bg-black">
        <div className="flex items-center gap-2 bg-[#111] rounded-full px-3 py-2">

          <button onClick={() => fileInputRef.current.click()}>
            <Paperclip size={18}/>
          </button>

          <input
            className="flex-1 bg-transparent outline-none text-sm px-2"
            placeholder="Type..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />

          <button onClick={handleSend} className="bg-green-600 p-2 rounded-full">
            <Send size={16}/>
          </button>

        </div>
      </div>

      {/* PREVIEW */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center z-50">
          <button onClick={() => setPreviewFile(null)} className="absolute top-5 right-5">
            <X/>
          </button>

          <div className="bg-zinc-900 p-5 rounded-xl">
            <p>{previewFile.fileName}</p>
            <button onClick={() => burnEvidence(previewFile.id)} className="mt-4 text-red-500">
              SHRED
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
