import React, { useState, useEffect, useRef } from 'react';
import { 
  PaperAirplaneIcon, 
  PaperClipIcon, 
  MicrophoneIcon, 
  StopIcon, 
  EyeIcon, 
  DocumentIcon,
  TrashIcon,
  CheckIcon
} from '@heroicons/react/24/outline';

const ChatInterface = ({
  user,
  messages = [],
  peerJoined,
  onSendMessage,
  isPeerTyping
}) => {

  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [viewedOnceIds, setViewedOnceIds] = useState(new Set());

  const scrollRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  // ✅ SMART AUTO SCROLL (NO FORCE SCROLL)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const isNearBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < 120;

    if (isNearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isPeerTyping]);

  // ✅ CLEANUP (MIC OFF SAFE)
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks()?.forEach(t => t.stop());
    };
  }, []);

  // ✅ SEND TEXT
  const handleSendText = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    onSendMessage({
      type: 'text',
      content: inputText.trim(),
      id: Date.now()
    });

    setInputText('');
  };

  // ✅ SECURE FILE HANDLING
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/webp',
      'audio/webm',
      'audio/mp4',
      'application/pdf'
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Unsupported or unsafe file type.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const isImg = file.type.startsWith('image/');
      onSendMessage({
        type: isImg ? 'image' : 'file',
        content: event.target.result,
        fileName: file.name,
        isViewOnce: isImg,
        id: Date.now()
      });
    };

    reader.readAsDataURL(file);
    e.target.value = null;
  };

  // ✅ FIXED RECORDING (NO 0 SEC BUG)
  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/mp4';

        const recorder = new MediaRecorder(stream, { mimeType });

        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          if (!audioChunksRef.current.length) return;

          const blob = new Blob(audioChunksRef.current, { type: mimeType });

          if (blob.size > 3000) {
            setRecordedBlob(blob);
          }

          stream.getTracks().forEach(track => track.stop());
        };

        recorder.start(200); // 🔥 FIX
        setIsRecording(true);

      } catch {
        alert("Mic access denied.");
      }
    }
  };

  // ✅ SEND VOICE
  const sendVoiceNote = () => {
    if (!recordedBlob) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      onSendMessage({
        type: 'audio',
        content: reader.result,
        isViewOnce: true,
        id: Date.now()
      });

      setRecordedBlob(null);
    };

    reader.readAsDataURL(recordedBlob);
  };

  // ✅ VIEW ONCE FIX
  const handleViewOnce = (id) => {
    setViewedOnceIds(prev => new Set(prev).add(id));
  };

  // ✅ RENDER MESSAGE
  const renderContent = (msg) => {
    if (viewedOnceIds.has(msg.id)) {
      return <span className="text-zinc-500 italic text-sm">Message destroyed</span>;
    }

    switch (msg.type) {
      case 'image':
        return (
          <div className="relative group cursor-pointer" onClick={() => handleViewOnce(msg.id)}>
            <img 
              src={msg.content} 
              className={`max-w-xs rounded-lg transition-all duration-700 ${msg.isViewOnce ? 'blur-2xl hover:blur-none' : ''}`} 
              alt="secure" 
            />
            {msg.isViewOnce && (
              <div className="absolute inset-0 flex items-center justify-center">
                <EyeIcon className="w-10 h-10 text-white/50 group-hover:hidden" />
              </div>
            )}
          </div>
        );

      case 'audio':
        return (
          <audio 
            controls 
            className="h-10 w-full" 
            src={msg.content} 
            onEnded={() => msg.isViewOnce && handleViewOnce(msg.id)}
          />
        );

      case 'file':
        return (
          <a href={msg.content} download={msg.fileName}
            className="flex items-center gap-3 p-3 bg-zinc-900 border border-zinc-700 rounded-xl">
            <DocumentIcon className="w-6 h-6 text-blue-400" />
            <span className="text-sm truncate">{msg.fileName}</span>
          </a>
        );

      default:
        return <p className="text-[16px] whitespace-pre-wrap">{msg.content}</p>;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-zinc-950 text-zinc-100 overflow-hidden">

      {/* HEADER */}
      <header className="flex-none h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/60 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${peerJoined ? 'bg-green-500' : 'bg-zinc-700'}`} />
          <h1 className="text-lg font-semibold">Secure Session</h1>
        </div>
        <div className="text-xs text-zinc-500 uppercase">Encrypted</div>
      </header>

      {/* CHAT */}
      <main ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.map((msg, idx) => {
          const isOwn = msg.senderId === user.id;
          return (
            <div key={msg.id || idx} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                isOwn ? 'bg-white text-black' : 'bg-zinc-800'
              }`}>
                {renderContent(msg)}
              </div>
            </div>
          );
        })}

        {isPeerTyping && (
          <div className="text-xs italic text-zinc-500">Typing...</div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="p-4 bg-zinc-900 border-t border-zinc-800">
        <div className="flex gap-2 items-center">

          <label>
            <PaperClipIcon className="w-6 h-6" />
            <input type="file" hidden onChange={handleFileUpload} />
          </label>

          <input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 bg-zinc-800 px-3 py-2 rounded-lg outline-none"
          />

          <button onClick={toggleRecording}>
            {isRecording ? <StopIcon className="w-6" /> : <MicrophoneIcon className="w-6" />}
          </button>

          {recordedBlob ? (
            <button onClick={sendVoiceNote}>
              <PaperAirplaneIcon className="w-6 text-red-500" />
            </button>
          ) : (
            <button onClick={handleSendText}>
              <PaperAirplaneIcon className="w-6 text-red-500" />
            </button>
          )}

        </div>
      </footer>
    </div>
  );
};

export default ChatInterface;
