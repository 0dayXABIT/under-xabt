import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send, Paperclip, FileText, Trash2, Mic, X,
  ShieldCheck, AlertTriangle, Flame
} from 'lucide-react';

(function injectGlobals() {
  if (typeof document === 'undefined') return;
  if (!document.querySelector('meta[name="viewport"]')) {
    const m = document.createElement('meta');
    m.name = 'viewport';
    m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(m);
  }
  const id = '__ci_global_style__';
  if (!document.getElementById(id)) {
    const s = document.createElement('style');
    s.id = id;
    s.textContent = `
      html, body { height: 100%; margin: 0; padding: 0; background: #060a12; }
      #root, [data-reactroot] { height: 100%; display: flex; flex-direction: column; }
    `;
    document.head.appendChild(s);
  }
})();

function generateAvatar(seed) {
  const palettes = [
    ['#6366f1', '#818cf8'], ['#8b5cf6', '#a78bfa'], ['#ec4899', '#f472b6'],
    ['#f59e0b', '#fbbf24'], ['#10b981', '#34d399'], ['#06b6d4', '#22d3ee'],
    ['#ef4444', '#f87171'], ['#64748b', '#94a3b8'],
  ];
  return palettes[seed ? seed.charCodeAt(0) % palettes.length : 0];
}

function Avatar({ codename, size = 32, isOwn = false }) {
  const [c1, c2] = generateAvatar(codename);
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: `linear-gradient(135deg,${c1},${c2})`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.floor(size * 0.34), fontWeight: 700, color: '#fff',
      letterSpacing: '-0.01em', flexShrink: 0,
      fontFamily: "'DM Mono',monospace",
      boxShadow: isOwn ? `0 0 0 2px #060a12,0 0 0 3.5px ${c1}66` : '0 1px 4px rgba(0,0,0,0.4)',
    }}>
      {codename ? codename.slice(0, 2).toUpperCase() : '??'}
    </div>
  );
}

export default function ChatInterface({
  user, messages = [], peerJoined,
  onSendMessage, onBurnMessage,
}) {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [burnedIds, setBurnedIds] = useState(() => new Set());
  const [showDestroy, setShowDestroy] = useState(false);
  const [systemMessages, setSystemMessages] = useState([]);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef();
  const inputRef = useRef();

  useEffect(() => {
    if (peerJoined) {
      const joinMsg = {
        id: 'system-' + Date.now(),
        type: 'system',
        content: `${peerJoined} joined the Underworld.`,
        timestamp: new Date().toISOString()
      };
      setSystemMessages(prev => [...prev, joinMsg]);
    }
  }, [peerJoined]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, systemMessages]);

  const burnMessage = useCallback((id) => {
    setBurnedIds(prev => new Set(prev).add(id));
    onBurnMessage?.(id);
  }, [onBurnMessage]);

  const ALLOWED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'audio/webm', 'audio/ogg', 'audio/mp4'];

  const handleFile = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = ev => onSendMessage({
      type: 'file', fileType: f.type,
      fileName: f.name,
      data: ev.target.result, id: crypto.randomUUID(),
    });
    r.readAsDataURL(f);
    e.target.value = null;
  };

  const startRecording = async e => {
    e.preventDefault();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const mr = new MediaRecorder(stream);
      mediaRecorder.current = mr;
      audioChunks.current = [];
      mr.ondataavailable = ev => audioChunks.current.push(ev.data);
      mr.onstop = () => {
        const r = new FileReader();
        r.onloadend = () => onSendMessage({
          type: 'file', fileType: 'audio/webm', fileName: 'Voice note',
          data: r.result, id: crypto.randomUUID(),
        });
        r.readAsDataURL(new Blob(audioChunks.current, { type: 'audio/webm' }));
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mr.start(); setIsRecording(true);
    } catch { alert('Microphone access required.'); }
  };

  const stopRecording = e => {
    e.preventDefault();
    if (mediaRecorder.current?.state === 'recording') mediaRecorder.current.stop();
    setIsRecording(false);
  };

  const sendText = () => {
    const t = inputText.trim();
    if (!t) return;
    onSendMessage({ content: t, type: 'text', id: crypto.randomUUID() });
    setInputText('');
  };

  const fmt = iso => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const allMessages = [...messages, ...systemMessages].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
        .ci-root { position: fixed; inset: 0; display: flex; flex-direction: column; background: #060a12; font-family: 'DM Sans', sans-serif; color: #e2e8f0; overflow: hidden; }
        .ci-header { flex-shrink: 0; background: rgba(6,10,18,0.98); border-bottom: 1px solid rgba(255,255,255,0.07); height: 56px; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; z-index: 10; }
        .ci-logo { width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg,#4f46e5,#7c3aed); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 14px rgba(99,102,241,0.45); }
        .ci-title { font-family: 'DM Mono', monospace; font-size: 14px; color: #c4b5fd; letter-spacing: 0.2em; }
        .ci-hbtn { width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; }
        .ci-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
        .ci-system-msg { align-self: center; font-size: 10px; color: #475569; font-family: 'DM Mono', monospace; background: rgba(255,255,255,0.03); padding: 4px 12px; border-radius: 12px; }
        .ci-bubble { max-width: 80%; padding: 10px; border-radius: 18px; position: relative; }
        .ci-bubble.own { align-self: flex-end; background: linear-gradient(135deg,#4338ca,#5b21b6); border-bottom-right-radius: 4px; }
        .ci-bubble.theirs { align-self: flex-start; background: #131c2e; border: 1px solid rgba(255,255,255,0.07); border-bottom-left-radius: 4px; }
        .ci-bubble.burned { background: rgba(255,255,255,0.02); border: 1px dashed rgba(255,255,255,0.1); color: #1e293b; }
        .ci-img-preview { max-width: 100%; border-radius: 12px; display: block; margin-bottom: 6px; pointer-events: none; user-select: none; }
        .ci-footer { padding: 10px; background: rgba(6,10,18,0.98); border-top: 1px solid rgba(255,255,255,0.06); }
        .ci-input-wrap { display: flex; gap: 8px; background: #0d1625; border-radius: 16px; padding: 6px 12px; align-items: center; }
        .ci-textarea { flex: 1; background: transparent; border: none; color: #fff; outline: none; resize: none; font-size: 14px; }
        .ci-burn-indicator { font-size: 9px; color: #f87171; font-family: 'DM Mono', monospace; display: flex; align-items: center; gap: 4px; margin-top: 4px; }
      `}</style>

      <div className="ci-root">
        <header className="ci-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="ci-logo"><ShieldCheck size={17} color="#fff" /></div>
            <div className="ci-title">UNDERWORLD</div>
          </div>
          <button className="ci-hbtn" onClick={() => setShowDestroy(true)}><Trash2 size={15} /></button>
        </header>

        <main className="ci-messages">
          {allMessages.map((m) => {
            if (m.type === 'system') return <div key={m.id} className="ci-system-msg">{m.content}</div>;
            const isOwn = m.sender === user?.codename;
            const isBurned = burnedIds.has(m.id);

            return (
              <div key={m.id} className={`ci-bubble ${isOwn ? 'own' : 'theirs'} ${isBurned ? 'burned' : ''}`}>
                {isBurned ? (
                  <div className="ci-burn-indicator"><Flame size={10} /> Message Burned</div>
                ) : (
                  <MessageContent m={m} onBurn={() => burnMessage(m.id)} />
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </main>

        <footer className="ci-footer">
          <input type="file" ref={fileInputRef} hidden onChange={handleFile} accept="image/*,audio/*" />
          <div className="ci-input-wrap">
            <button style={{ background: 'none', border: 'none', color: '#475569' }} onClick={() => fileInputRef.current.click()}><Paperclip size={18} /></button>
            <textarea className="ci-textarea" placeholder="Type a secret..." value={inputText} onChange={e => setInputText(e.target.value)} rows={1} />
            <button style={{ background: 'none', border: 'none', color: isRecording ? '#ef4444' : '#475569' }} onPointerDown={startRecording} onPointerUp={stopRecording}><Mic size={18} /></button>
            <button style={{ background: '#4f46e5', border: 'none', borderRadius: '8px', padding: '6px' }} onClick={sendText}><Send size={16} color="#fff" /></button>
          </div>
        </footer>
      </div>

      {showDestroy && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', z-index: 100 }}>
          <div style={{ background: '#0c1422', padding: 20, borderRadius: 16, textAlign: 'center', border: '1px solid #ef4444' }}>
            <p>Nuke everything?</p>
            <button onClick={() => window.location.reload()} style={{ background: '#ef4444', border: 'none', padding: '8px 16px', borderRadius: 8, color: '#fff', marginTop: 10 }}>Confirm Destroy</button>
          </div>
        </div>
      )}
    </>
  );
}

function MessageContent({ m, onBurn }) {
  useEffect(() => {
    // Auto-destruct for Images and Voice Notes
    if (m.type === 'file') {
      const timer = setTimeout(() => {
        onBurn();
      }, 6000); // 6 Seconds for images/files
      return () => clearTimeout(timer);
    }
  }, [m, onBurn]);

  if (m.type === 'text') return <div>{m.content}</div>;

  if (m.fileType?.includes('image')) return (
    <div onContextMenu={e => e.preventDefault()}>
      <img src={m.data} className="ci-img-preview" alt="Underworld Encrypted" />
      <div className="ci-burn-indicator"><Flame size={10} /> Auto-burning in 6s...</div>
    </div>
  );

  if (m.fileType?.includes('audio')) return (
    <div>
      <audio src={m.data} controls controlsList="nodownload" onEnded={onBurn} style={{ height: 30, width: 200, filter: 'invert(1)' }} />
      <div className="ci-burn-indicator"><Flame size={10} /> Burns after playback</div>
    </div>
  );

  return <div><FileText size={16} /> {m.fileName}</div>;
}
