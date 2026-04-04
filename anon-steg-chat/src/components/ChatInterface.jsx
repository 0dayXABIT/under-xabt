import React, { useState, useEffect, useRef } from 'react';
import { 
  PaperAirplaneIcon, 
  PaperClipIcon, 
  MicrophoneIcon, 
  StopIcon, 
  EyeIcon, 
  DocumentIcon,
  TrashIcon
} from '@heroicons/react/24/outline';

const ChatInterface = ({
  user,
  messages,
  peerJoined,
  onSendMessage,
  isPeerTyping
}) => {
  // --- States ---
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [viewedOnceIds, setViewedOnceIds] = useState(new Set());
  
  // --- Refs ---
  const scrollRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Auto-scroll logic
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isPeerTyping, isRecording]);

  // --- Messaging Logic ---
  const handleSendText = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage({ type: 'text', content: inputText });
    setInputText('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Security: Block executables
    if (['.exe', '.sh', '.bat', '.js'].some(ext => file.name.toLowerCase().endsWith(ext))) {
      alert("Security: Executable files are blocked.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      onSendMessage({
        type: file.type.startsWith('image/') ? 'image' : 'file',
        content: event.target.result,
        fileName: file.name,
        isViewOnce: file.type.startsWith('image/')
      });
    };
    reader.readAsDataURL(file);
  };

  // --- Tap-to-Record Voice Logic ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (blob.size > 1000) setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      alert("Microphone access is required for voice notes.");
    }
  };

  const stopAndPreview = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendVoiceNote = () => {
    if (!audioBlob) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      onSendMessage({ type: 'audio', content: reader.result, isViewOnce: true });
      setAudioBlob(null);
    };
    reader.readAsDataURL(audioBlob);
  };

  // --- View Once Logic ---
  const markAsViewed = (id) => setViewedOnceIds(prev => new Set(prev).add(id));

  const renderMessageContent = (msg) => {
    if (viewedOnceIds.has(msg.id)) {
      return <span className="italic text-zinc-500 text-sm">Message destroyed</span>;
    }

    switch (msg.type) {
      case 'image':
        return (
          <div className="relative group cursor-pointer" onClick={() => markAsViewed(msg.id)}>
            <img src={msg.content} alt="Secure" className={`max-w-xs rounded-lg transition-all ${msg.isViewOnce ? 'blur-xl hover:blur-none' : ''}`} />
            {msg.isViewOnce && <div className="absolute inset-0 flex items-center justify-center"><EyeIcon className="w-8 h-8 text-white opacity-70" /></div>}
          </div>
        );
      case 'audio':
        return (
          <audio controls className="h-10" onEnded={() => msg.isViewOnce && markAsViewed(msg.id)} src={msg.content} />
        );
      case 'file':
        return (
          <a href={msg.content} download={msg.fileName} className="flex items-center gap-2 p-2 bg-zinc-700/50 rounded border border-zinc-600">
            <DocumentIcon className="w-5 h-5 text-blue-400" />
            <span className="text-sm truncate max-w-[120px]">{msg.fileName}</span>
          </a>
        );
      default:
        return <p className="text-[15px] leading-relaxed">{msg.content}</p>;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-zinc-950 text-zinc-100 font-sans overflow-hidden">
      
      {/* Header */}
      <header className="flex-none h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/80 backdrop-blur-md z-20">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${peerJoined ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-zinc-600'}`} />
          <span className="font-medium text-zinc-200">Secure Anonymous Chat</span>
        </div>
      </header>

      {/* Message Area */}
      <main ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 scrollbar-hide">
        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className={`flex ${msg.senderId === user.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow-lg ${
              msg.senderId === user.id ? 'bg-zinc-100 text-black rounded-tr-none' : 'bg-zinc-800 text-zinc-100 rounded-tl-none border border-zinc-700'
            }`}>
              {renderMessageContent(msg)}
            </div>
          </div>
        ))}
        {isPeerTyping && <div className="text-xs text-zinc-500 italic animate-pulse">Peer is typing...</div>}
      </main>

      {/* Footer / Input Area */}
      <footer className="flex-none p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-zinc-900/90 border-t border-zinc-800">
        <div className="max-w-5xl mx-auto flex items-end gap-3">
          
          {/* File Attachment */}
          {!isRecording && !audioBlob && (
            <label className="p-3 mb-1 hover:bg-zinc-800 rounded-full cursor-pointer transition-all">
              <PaperClipIcon className="w-6 h-6 text-zinc-400" />
              <input type="file" className="hidden" onChange={handleFileUpload} />
            </label>
          )}

          {/* Main Input Field - Enlarged */}
          <div className="flex-1 bg-zinc-800 rounded-2xl border border-zinc-700 focus-within:border-zinc-500 transition-all flex items-end overflow-hidden">
            {isRecording ? (
              <div className="flex-1 py-4 px-4 text-red-500 font-medium animate-pulse flex items-center gap-2">
                <span className="w-2 h-2 bg-red-500 rounded-full" /> Recording Audio...
              </div>
            ) : audioBlob ? (
              <div className="flex-1 py-3 px-4 flex items-center justify-between bg-zinc-700/30">
                <span className="text-sm text-zinc-300">Voice message ready</span>
                <button onClick={() => setAudioBlob(null)} className="text-zinc-500 hover:text-red-400">
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <textarea
                rows="1"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a secure message..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-base py-4 px-4 resize-none max-h-40 min-h-[56px]"
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendText())}
              />
            )}
          </div>

          {/* Action Buttons (Right Aligned) */}
          <div className="flex-none mb-1">
            {isRecording ? (
              <button onClick={stopAndPreview} className="p-4 bg-zinc-100 text-black rounded-2xl hover:bg-white transition-all shadow-xl">
                <StopIcon className="w-7 h-7" />
              </button>
            ) : audioBlob ? (
              <button onClick={sendVoiceNote} className="p-4 bg-red-600 text-white rounded-2xl hover:bg-red-500 transition-all shadow-xl scale-110">
                <PaperAirplaneIcon className="w-7 h-7" />
              </button>
            ) : inputText.trim() ? (
              <button onClick={handleSendText} className="p-4 bg-red-600 text-white rounded-2xl hover:bg-red-500 transition-all shadow-xl scale-110">
                <PaperAirplaneIcon className="w-7 h-7" />
              </button>
            ) : (
              <button onClick={startRecording} className="p-4 bg-zinc-800 text-zinc-300 rounded-2xl hover:bg-zinc-700 transition-all border border-zinc-700">
                <MicrophoneIcon className="w-7 h-7" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ChatInterface;
