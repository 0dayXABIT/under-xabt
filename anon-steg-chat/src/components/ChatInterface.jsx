import React, { useState, useEffect, useRef } from 'react';
import { 
  PaperAirplaneIcon, 
  PaperClipIcon, 
  MicrophoneIcon, 
  StopIcon, 
  PhoneIcon, 
  XMarkIcon, 
  EyeIcon, 
  DocumentIcon 
} from '@heroicons/react/24/outline';

/**
 * ChatInterface Component
 * A secure, production-ready anonymous messaging interface.
 * Handles WebRTC-ready calling states, one-time view messages, 
 * and robust voice recording.
 */
const ChatInterface = ({
  user,
  messages,
  peerJoined,
  onSendMessage,
  onStartCall,
  incomingCall,
  isCallActive,
  onEndCall,
  remoteStream,
  isPeerTyping
}) => {
  // --- States ---
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [callState, setCallState] = useState('idle'); // idle, calling, incoming, active
  const [viewedOnceIds, setViewedOnceIds] = useState(new Set());
  
  // --- Refs ---
  const scrollRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const remoteAudioRef = useRef(null);

  // --- Effect: Auto-scroll ---
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isPeerTyping]);

  // --- Effect: Handle Call Logic ---
  useEffect(() => {
    if (incomingCall && callState === 'idle') setCallState('incoming');
    if (isCallActive) setCallState('active');
    if (!isCallActive && !incomingCall) setCallState('idle');
  }, [incomingCall, isCallActive]);

  // --- Effect: WebRTC Audio Autoplay Fix ---
  useEffect(() => {
    if (remoteStream && remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream;
      const playPromise = remoteAudioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Retry logic for mobile/safari autoplay restrictions
          const retryPlay = () => {
            remoteAudioRef.current.play();
            window.removeEventListener('click', retryPlay);
          };
          window.addEventListener('click', retryPlay);
        });
      }
    }
  }, [remoteStream]);

  // --- Messaging Logic ---
  const handleSendText = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage({ type: 'text', content: inputText });
    setInputText('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Security: Block executable files
    const forbidden = ['.exe', '.sh', '.bat', '.js'];
    if (forbidden.some(ext => file.name.toLowerCase().endsWith(ext))) {
      alert("Security: Executable files are not permitted.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const isImage = file.type.startsWith('image/');
      onSendMessage({
        type: isImage ? 'image' : 'file',
        content: event.target.result,
        fileName: file.name,
        isViewOnce: isImage // Auto-set images as view-once for privacy
      });
    };
    reader.readAsDataURL(file);
  };

  // --- Voice Recording Logic ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        // Fix: Avoid sending 0-length or empty recordings
        if (audioBlob.size < 1000) return; 

        const reader = new FileReader();
        reader.onloadend = () => {
          onSendMessage({ 
            type: 'audio', 
            content: reader.result, 
            isViewOnce: true 
          });
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access denied", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // --- View Once Management ---
  const markAsViewed = (id) => {
    setViewedOnceIds(prev => new Set(prev).add(id));
  };

  // --- Render Helpers ---
  const renderMessageContent = (msg) => {
    const isViewed = viewedOnceIds.has(msg.id);

    if (isViewed) {
      return <span className="italic text-gray-500 text-sm">Message destroyed</span>;
    }

    switch (msg.type) {
      case 'image':
        return (
          <div className="relative group cursor-pointer" onClick={() => markAsViewed(msg.id)}>
            <img 
              src={msg.content} 
              alt="Secure content" 
              className={`max-w-xs rounded-lg transition-all duration-500 ${msg.isViewOnce ? 'blur-xl hover:blur-none' : ''}`}
            />
            {msg.isViewOnce && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-100 group-hover:opacity-0 transition-opacity">
                <EyeIcon className="w-8 h-8 text-white" />
              </div>
            )}
          </div>
        );
      case 'audio':
        return (
          <div className="flex flex-col gap-2">
             <audio 
              controls 
              className="h-10" 
              onEnded={() => msg.isViewOnce && markAsViewed(msg.id)}
              src={msg.content}
            />
            {msg.isViewOnce && <span className="text-[10px] uppercase tracking-widest text-red-400">Play once</span>}
          </div>
        );
      case 'file':
        return (
          <a href={msg.content} download={msg.fileName} className="flex items-center gap-2 p-2 bg-zinc-800 rounded border border-zinc-700 hover:bg-zinc-700">
            <DocumentIcon className="w-5 h-5 text-blue-400" />
            <span className="text-sm truncate max-w-[150px]">{msg.fileName}</span>
          </a>
        );
      default:
        return <p className="text-[15px] leading-relaxed break-words">{msg.content}</p>;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-zinc-950 text-zinc-100 font-sans overflow-hidden">
      
      {/* 1. Header */}
      <header className="flex-none h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${peerJoined ? 'bg-green-500 animate-pulse' : 'bg-zinc-600'}`} />
          <span className="font-semibold text-lg tracking-tight">
            {peerJoined ? 'Secure Session' : 'Waiting for peer...'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { setCallState('calling'); onStartCall(); }}
            disabled={!peerJoined || isCallActive}
            className="p-2 hover:bg-zinc-800 rounded-full transition-colors disabled:opacity-30"
          >
            <PhoneIcon className="w-6 h-6 text-zinc-300" />
          </button>
        </div>
      </header>

      {/* 2. Chat Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth scrollbar-hide"
      >
        {messages.map((msg, idx) => {
          const isMe = msg.senderId === user.id;
          return (
            <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
              <div className={`max-w-[80%] md:max-w-[60%] rounded-2xl px-4 py-3 shadow-xl ${
                isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-zinc-800 text-zinc-100 rounded-tl-none border border-zinc-700'
              }`}>
                {renderMessageContent(msg)}
              </div>
            </div>
          );
        })}
        {isPeerTyping && (
          <div className="flex justify-start">
            <div className="bg-zinc-800 text-zinc-400 px-4 py-2 rounded-full text-xs italic animate-pulse">
              Peer is typing...
            </div>
          </div>
        )}
      </main>

      {/* 3. Footer Input */}
      <footer className="flex-none p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-zinc-900/80 border-t border-zinc-800">
        <form onSubmit={handleSendText} className="max-w-4xl mx-auto flex items-end gap-2">
          <label className="p-3 hover:bg-zinc-800 rounded-xl cursor-pointer transition-colors">
            <PaperClipIcon className="w-6 h-6 text-zinc-400" />
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>

          <div className="flex-1 bg-zinc-800 rounded-2xl flex items-end p-1 min-h-[48px] border border-zinc-700 focus-within:border-blue-500/50 transition-all">
            <textarea
              rows="1"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Secure message..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-3 px-3 resize-none max-h-32"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendText(e);
                }
              }}
            />
          </div>

          {inputText.trim() ? (
            <button 
              type="submit"
              className="p-3 bg-blue-600 hover:bg-blue-500 rounded-xl transition-all active:scale-95"
            >
              <PaperAirplaneIcon className="w-6 h-6 text-white" />
            </button>
          ) : (
            <button
              type="button"
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              className={`p-3 rounded-xl transition-all ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-zinc-800 hover:bg-zinc-700'}`}
            >
              {isRecording ? <StopIcon className="w-6 h-6 text-white" /> : <MicrophoneIcon className="w-6 h-6 text-zinc-400" />}
            </button>
          )}
        </form>
      </footer>

      {/* 4. Call Overlays (Modals) */}
      {callState !== 'idle' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950/95 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="relative mb-8">
            <div className="w-32 h-32 rounded-full bg-zinc-800 flex items-center justify-center border-2 border-blue-500/30">
              <PhoneIcon className="w-12 h-12 text-zinc-400" />
            </div>
            {callState === 'active' && <div className="absolute inset-0 rounded-full border-4 border-blue-500 animate-ping opacity-20" />}
          </div>
          
          <h2 className="text-2xl font-light mb-2 tracking-wide">
            {callState === 'calling' && 'Calling Peer...'}
            {callState === 'incoming' && 'Incoming Secure Call'}
            {callState === 'active' && 'Secure Call Active'}
          </h2>
          <p className="text-zinc-500 text-sm mb-12 uppercase tracking-widest">End-to-End Encrypted</p>

          <div className="flex gap-8">
            {callState === 'incoming' && (
              <button 
                onClick={() => setCallState('active')} 
                className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center hover:bg-green-500 transition-transform active:scale-90"
              >
                <PhoneIcon className="w-8 h-8 text-white" />
              </button>
            )}
            <button 
              onClick={() => { onEndCall(); setCallState('idle'); }} 
              className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-500 transition-transform active:scale-90"
            >
              <XMarkIcon className="w-8 h-8 text-white" />
            </button>
          </div>

          {/* Hidden WebRTC Audio Element */}
          <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
        </div>
      )}
    </div>
  );
};

export default ChatInterface;
