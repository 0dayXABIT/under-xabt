import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send, Paperclip, FileText, Trash2, Mic, Phone, X,
  PhoneOff, Download, ShieldCheck, Eye, AlertTriangle, Flame
} from 'lucide-react';

// ─── Avatar ────────────────────────────────────────────────────────────────────
function generateAvatar(seed) {
  const palettes = [
    ['#6366f1','#818cf8'], ['#8b5cf6','#a78bfa'], ['#ec4899','#f472b6'],
    ['#f59e0b','#fbbf24'], ['#10b981','#34d399'], ['#06b6d4','#22d3ee'],
    ['#ef4444','#f87171'], ['#64748b','#94a3b8'],
  ];
  const idx = seed ? seed.charCodeAt(0) % palettes.length : 0;
  return palettes[idx];
}

function Avatar({ codename, size = 32, isOwn = false }) {
  const [c1, c2] = generateAvatar(codename);
  const initials = codename ? codename.slice(0, 2).toUpperCase() : '??';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: `linear-gradient(135deg, ${c1}, ${c2})`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.floor(size * 0.34), fontWeight: 700, color: '#fff',
      letterSpacing: '-0.01em', flexShrink: 0,
      fontFamily: "'DM Mono', monospace",
      boxShadow: isOwn
        ? `0 0 0 2px #060a12, 0 0 0 3.5px ${c1}66`
        : '0 1px 4px rgba(0,0,0,0.4)',
    }}>
      {initials}
    </div>
  );
}

// ─── Waveform ──────────────────────────────────────────────────────────────────
function WaveformIcon() {
  return (
    <span style={{ display:'flex', alignItems:'center', gap:2, height:16 }}>
      {[1,3,2,4,2,3,1].map((h,i) => (
        <span key={i} style={{
          display:'block', width:2, borderRadius:2,
          background:'#ef4444', height:`${h*3}px`,
          animation:`ciWave 0.8s ease-in-out ${i*0.1}s infinite alternate`,
        }}/>
      ))}
    </span>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function ChatInterface({
  user, messages, peerJoined,
  onSendMessage,
  onBurnMessage,           // (id: string) => void  — parent relays burn to peer
  onStartCall, incomingCall, isCallActive, onEndCall, remoteStream,
}) {
  const [inputText, setInputText]            = useState('');
  const [isRecording, setIsRecording]        = useState(false);
  const [burnedIds, setBurnedIds]            = useState(() => new Set());
  const [previewFile, setPreviewFile]        = useState(null);
  const [callState, setCallState]            = useState('idle'); // idle|incoming|outgoing|active
  const [showDestroyConfirm, setShowDestroy] = useState(false);
  const [revealedIds, setRevealedIds]        = useState(() => new Set());

  const mediaRecorder   = useRef(null);
  const audioChunks     = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef    = useRef();
  const messagesEndRef  = useRef();
  const remoteAudioRef  = useRef();
  const inputRef        = useRef();

  // ── Sync callState with props ────────────────────────────────────────────────
  useEffect(() => {
    if (isCallActive)      setCallState('active');
    else if (incomingCall) setCallState('incoming');
    else                   setCallState('idle');
  }, [isCallActive, incomingCall]);

  // ── Remote audio — srcObject only, NO auto-play ──────────────────────────────
  useEffect(() => {
    const el = remoteAudioRef.current;
    if (el) el.srcObject = remoteStream || null;
    return () => { if (el) el.srcObject = null; };
  }, [remoteStream]);

  // ── Cleanup mic on unmount ───────────────────────────────────────────────────
  useEffect(() => () => {
    recordingStream.current?.getTracks().forEach(t => t.stop());
  }, []);

  // ── Auto-scroll ──────────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Honour burn signals from peer (parent sets message.burned = true) ────────
  useEffect(() => {
    messages.forEach(m => {
      if (m.burned) {
        setBurnedIds(prev => {
          if (prev.has(m.id)) return prev;
          return new Set(prev).add(m.id);
        });
      }
    });
  }, [messages]);

  // ── Burn — any participant, notifies peer via onBurnMessage ──────────────────
  const burnMessage = useCallback((id) => {
    setBurnedIds(prev => new Set(prev).add(id));
    setPreviewFile(null);
    onBurnMessage?.(id);   // parent sends signal to peer so both sides see burn
  }, [onBurnMessage]);

  // ── Reveal image then auto-destroy after 10 s ────────────────────────────────
  const revealAndBurnLater = useCallback((id) => {
    setRevealedIds(prev => new Set(prev).add(id));
    setTimeout(() => burnMessage(id), 10_000);
  }, [burnMessage]);

  // ── File guard (allowlist) ───────────────────────────────────────────────────
  const ALLOWED_MIME = [
    'image/jpeg','image/png','image/gif','image/webp',
    'application/pdf','text/plain','text/csv','text/markdown',
    'audio/webm','audio/ogg','audio/mp4',
  ];

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size / 1024 / 1024 > 10) { alert('Max 10 MB.'); return; }
    const reader = new FileReader();
    reader.onload = ev => onSendMessage({
      type: 'file',
      fileType: ALLOWED_MIME.includes(file.type) ? file.type : 'text/plain',
      fileName: ALLOWED_MIME.includes(file.type) ? file.name : file.name + '.txt',
      data: ev.target.result,
      id: crypto.randomUUID(),
    });
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  // ── Voice recording — pointer events avoid double-fire on touch ──────────────
  const startRecording = async (e) => {
    e.preventDefault();
    if (mediaRecorder.current?.state === 'recording') return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const mr = new MediaRecorder(stream);
      mediaRecorder.current = mr;
      audioChunks.current = [];
      mr.ondataavailable = ev => audioChunks.current.push(ev.data);
      mr.onstop = () => {
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({
          type:'file', fileType:'audio/webm', fileName:'Voice note',
          data: reader.result, id: crypto.randomUUID(),
        });
        reader.readAsDataURL(new Blob(audioChunks.current, { type:'audio/webm' }));
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mr.start();
      setIsRecording(true);
    } catch { alert('Microphone access required.'); }
  };

  const stopRecording = (e) => {
    e.preventDefault();
    if (mediaRecorder.current?.state === 'recording') mediaRecorder.current.stop();
    setIsRecording(false);
  };

  // ── Send text ────────────────────────────────────────────────────────────────
  const sendText = () => {
    const t = inputText.trim();
    if (!t) return;
    onSendMessage({ content: t, type:'text', id: crypto.randomUUID() });
    setInputText('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
  };

  // ── Call handlers — play() inside user gesture (mobile autoplay policy) ──────
  const handleAcceptCall = async () => {
    setCallState('active');
    await onStartCall?.();
    remoteAudioRef.current?.play().catch(()=>{});
  };
  const handleStartCall = async () => {
    setCallState('outgoing');
    await onStartCall?.();
    remoteAudioRef.current?.play().catch(()=>{});
  };
  const handleEndCall = () => { setCallState('idle'); onEndCall?.(); };

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const fmt = iso => iso
    ? new Date(iso).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })
    : '';

  const isSafeText = data => {
    try { atob(data.split(',')[1]); return true; } catch { return false; }
  };

  // ── Open file preview; if receiver opens it → auto-burn ─────────────────────
  const openPreview = (m) => {
    setPreviewFile({ ...m });
    if (m.sender !== user?.codename) {
      // receiver viewing the file — destroy it for both sides
      burnMessage(m.id);
    }
  };

  // ════════════════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .ci-root {
          display: flex; flex-direction: column;
          width: 100%; height: 100dvh;
          background: #060a12;
          font-family: 'DM Sans', sans-serif;
          color: #e2e8f0;
          overflow: hidden;
          position: relative;
        }

        /* Subtle dot-grid texture */
        .ci-root::before {
          content: '';
          position: absolute; inset: 0; pointer-events: none; z-index: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.025) 1px, transparent 1px);
          background-size: 44px 44px;
        }

        /* ━━━ HEADER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
           FIX: uses padding-top: env(safe-area-inset-top) so iPhone notch /
           dynamic island never covers the header content. flex-shrink:0 keeps
           it from collapsing. No position:fixed — it participates in the flex
           column so no first-message-overlap issue.
        */
        .ci-header {
          flex-shrink: 0;
          position: relative; z-index: 200;
          display: flex; align-items: stretch;
          flex-direction: column;
          background: rgba(6,10,18,0.97);
          border-bottom: 1px solid rgba(255,255,255,0.06);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          /* safe-area padding so content clears the notch */
          padding-top: env(safe-area-inset-top, 0px);
          padding-left: env(safe-area-inset-left, 0px);
          padding-right: env(safe-area-inset-right, 0px);
        }

        .ci-header-inner {
          display: flex; align-items: center; justify-content: space-between;
          height: 56px;
          padding: 0 14px;
          gap: 8px;
          width: 100%;
        }

        .ci-header-left {
          display: flex; align-items: center; gap: 10px;
          min-width: 0; flex: 1; overflow: hidden;
        }

        .ci-logo {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 14px rgba(99,102,241,0.4);
        }

        /* ── UNDERWORLD glowing title ── */
        .ci-title {
          font-family: 'DM Mono', monospace;
          font-size: clamp(11px, 3.8vw, 15px);
          font-weight: 500;
          letter-spacing: 0.22em;
          white-space: nowrap;
          color: #c4b5fd;
          text-shadow:
            0 0 6px rgba(167,139,250,0.95),
            0 0 14px rgba(139,92,246,0.75),
            0 0 30px rgba(99,102,241,0.55),
            0 0 60px rgba(79,70,229,0.35);
          animation: ciGlow 3s ease-in-out infinite alternate;
        }
        @keyframes ciGlow {
          from {
            text-shadow:
              0 0 4px rgba(167,139,250,0.8),
              0 0 12px rgba(139,92,246,0.6),
              0 0 26px rgba(99,102,241,0.45),
              0 0 52px rgba(79,70,229,0.25);
          }
          to {
            text-shadow:
              0 0 8px rgba(196,181,253,1),
              0 0 18px rgba(167,139,250,0.9),
              0 0 38px rgba(139,92,246,0.65),
              0 0 76px rgba(99,102,241,0.4);
          }
        }

        .ci-subtitle {
          font-size: 10px; color: #334155;
          font-family: 'DM Mono', monospace; letter-spacing: 0.05em;
          display: flex; align-items: center; gap: 5px;
          white-space: nowrap; margin-top: 1px;
        }
        .ci-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: #1e293b; flex-shrink: 0; transition: background 0.4s;
        }
        .ci-dot.live { background: #10b981; animation: ciPulse 2s ease-in-out infinite; }
        @keyframes ciPulse { 0%,100%{opacity:1} 50%{opacity:0.45} }

        .ci-header-right {
          display: flex; align-items: center; gap: 6px; flex-shrink: 0;
        }

        /* Anon badge — hides on very small phones to avoid overflow */
        .ci-anon {
          display: inline-flex; align-items: center; gap: 4px;
          background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.22);
          border-radius: 20px; padding: 3px 9px 3px 6px;
          font-size: 10px; color: #818cf8; font-family: 'DM Mono', monospace;
          letter-spacing: 0.04em; white-space: nowrap;
          max-width: 100px; overflow: hidden; text-overflow: ellipsis;
        }
        @media (max-width: 360px) { .ci-anon { display: none; } }

        .ci-hbtn {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          border: 1px solid rgba(255,255,255,0.07);
          background: rgba(255,255,255,0.04);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #475569; transition: all 0.14s;
        }
        .ci-hbtn:hover { background: rgba(255,255,255,0.08); color: #94a3b8; }
        .ci-hbtn.call {
          color: #818cf8; border-color: rgba(99,102,241,0.25);
          background: rgba(99,102,241,0.08);
          box-shadow: 0 0 10px rgba(99,102,241,0.18);
        }
        .ci-hbtn.call:hover { background: rgba(99,102,241,0.16); }
        .ci-hbtn.danger:hover {
          color: #f87171; border-color: rgba(239,68,68,0.25);
          background: rgba(239,68,68,0.1);
        }

        /* ━━━ MESSAGES ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
           flex:1 + min-height:0 is the key — lets the container shrink and
           scroll inside the flex column without pushing footer off screen.
        */
        .ci-messages {
          flex: 1; min-height: 0;
          overflow-y: auto; overflow-x: hidden;
          position: relative; z-index: 1;
          display: flex; flex-direction: column;
          padding: 14px 12px 6px;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        .ci-messages::-webkit-scrollbar { width: 2px; }
        .ci-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.07); border-radius: 2px; }
        @media (min-width: 480px)  { .ci-messages { padding: 18px 18px 6px; } }
        @media (min-width: 768px)  { .ci-messages { padding: 22px 30px 6px; } }
        @media (min-width: 1024px) { .ci-messages { padding: 26px 48px 6px; } }

        /* Date separator */
        .ci-sep {
          display: flex; align-items: center; gap: 10px; margin: 10px 0 14px;
        }
        .ci-sep-line { flex: 1; height: 1px; background: rgba(255,255,255,0.05); }
        .ci-sep-txt {
          font-size: 9px; color: #1e293b;
          font-family: 'DM Mono', monospace; letter-spacing: 0.1em; white-space: nowrap;
        }

        /* Peer connected bar */
        .ci-peer-bar {
          display: flex; align-items: center; gap: 7px;
          padding: 7px 12px; margin-bottom: 12px;
          background: rgba(16,185,129,0.05); border: 1px solid rgba(16,185,129,0.1);
          border-radius: 10px; font-size: 11px; color: #34d399;
          font-family: 'DM Mono', monospace;
        }

        /* Message group */
        .ci-group { display: flex; flex-direction: column; margin-bottom: 12px; }

        .ci-name {
          font-size: 10px; color: #334155;
          font-family: 'DM Mono', monospace; letter-spacing: 0.05em;
          margin-bottom: 4px; margin-left: 40px;
        }
        .ci-name.own { text-align: right; margin-left: 0; margin-right: 40px; }

        .ci-row { display: flex; align-items: flex-end; gap: 8px; }
        .ci-row.own { flex-direction: row-reverse; }

        .ci-av-slot { width: 32px; flex-shrink: 0; display: flex; align-items: flex-end; }

        /* Bubble */
        .ci-bubble {
          max-width: min(76%, 420px);
          padding: 10px 13px; border-radius: 18px;
          word-break: break-word;
          animation: ciBubble 0.18s ease-out;
        }
        @keyframes ciBubble {
          from { opacity:0; transform:translateY(5px) scale(0.98); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        .ci-bubble.theirs {
          background: #131c2e; border: 1px solid rgba(255,255,255,0.07);
          border-bottom-left-radius: 4px; color: #cbd5e1;
        }
        .ci-bubble.own {
          background: linear-gradient(135deg,#4338ca,#5b21b6);
          border-bottom-right-radius: 4px; color: #ede9fe;
          box-shadow: 0 2px 12px rgba(79,70,229,0.22);
        }
        .ci-bubble.burned {
          background: rgba(10,14,24,0.5);
          border: 1px dashed rgba(255,255,255,0.06); opacity: 0.45;
        }

        .ci-btext { font-size: 14px; line-height: 1.55; }
        .ci-bmeta { display:flex; align-items:center; gap:6px; margin-top:5px; flex-wrap:wrap; }
        .ci-btime { font-size:10px; opacity:0.4; font-family:'DM Mono',monospace; }

        /* Burn button — shown to BOTH sender and receiver */
        .ci-burnbtn {
          display: inline-flex; align-items: center; gap: 3px;
          padding: 2px 7px; border-radius: 5px;
          font-size: 10px; font-family: 'DM Mono', monospace; letter-spacing: 0.05em;
          cursor: pointer; border: none; outline: none;
          background: rgba(239,68,68,0.1); color: #f87171; transition: all 0.12s;
        }
        .ci-burnbtn:hover { background: rgba(239,68,68,0.2); }

        .ci-burned-lbl {
          display: flex; align-items: center; gap: 5px;
          font-size: 11px; color: #1e3a5f;
          font-family: 'DM Mono', monospace; font-style: italic;
        }

        /* File card */
        .ci-fcard {
          display: flex; align-items: center; gap: 10px;
          padding: 9px 11px; background: rgba(0,0,0,0.18); border-radius: 12px;
          cursor: pointer; transition: background 0.12s; min-width: 170px;
          border: none; color: inherit; text-align: left; width: 100%;
        }
        .ci-fcard:hover { background: rgba(0,0,0,0.32); }
        .ci-ficon {
          width: 34px; height: 34px; border-radius: 8px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          background: rgba(255,255,255,0.08);
        }
        .ci-fname {
          font-size: 12px; font-weight: 500;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px;
        }
        .ci-ftype { font-size:9px; opacity:0.45; font-family:'DM Mono',monospace; text-transform:uppercase; margin-top:1px; }

        audio.ci-aud {
          width: 100%; min-width: 170px; max-width: 240px; height: 34px; border-radius: 17px;
          filter: invert(1) hue-rotate(180deg) brightness(0.85) saturate(1.4);
          outline: none; display: block;
        }

        /* Reveal overlay */
        .ci-reveal-wrap { position:relative; cursor:pointer; border-radius:12px; overflow:hidden; }
        .ci-reveal-mask {
          position:absolute; inset:0; z-index:2;
          background:rgba(6,10,18,0.82); backdrop-filter:blur(18px);
          display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;
          border-radius:12px;
        }
        .ci-reveal-txt { font-size:10px; color:#475569; font-family:'DM Mono',monospace; }

        /* ━━━ FOOTER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
           FIX: padding-bottom uses safe-area-inset-bottom so the input bar
           stays above the home indicator on iPhone. flex-shrink:0 keeps it
           from being squashed.
        */
        .ci-footer {
          flex-shrink: 0; position: relative; z-index: 200;
          padding: 10px 12px;
          padding-bottom: max(10px, env(safe-area-inset-bottom, 10px));
          padding-left: max(12px, env(safe-area-inset-left, 12px));
          padding-right: max(12px, env(safe-area-inset-right, 12px));
          background: rgba(6,10,18,0.98);
          border-top: 1px solid rgba(255,255,255,0.05);
        }

        .ci-input-row { display: flex; align-items: flex-end; gap: 8px; }

        .ci-input-wrap {
          flex: 1; min-width: 0;
          background: #0d1625; border: 1px solid rgba(255,255,255,0.07);
          border-radius: 16px; display: flex; align-items: flex-end;
          padding: 4px 6px 4px 12px; gap: 4px;
          transition: border-color 0.2s; min-height: 46px;
        }
        .ci-input-wrap:focus-within { border-color: rgba(99,102,241,0.38); }

        .ci-textarea {
          flex: 1; min-width: 0;
          background: transparent; border: none; outline: none;
          color: #e2e8f0; font-family: 'DM Sans', sans-serif;
          font-size: 14px; line-height: 1.5; resize: none;
          min-height: 34px; max-height: 110px;
          padding: 5px 0; align-self: center; caret-color: #818cf8;
        }
        .ci-textarea::placeholder { color: #1e3a5f; }

        .ci-iact {
          width: 34px; height: 34px; flex-shrink: 0; border-radius: 9px;
          background: transparent; border: none; cursor: pointer; color: #253a55;
          display: flex; align-items: center; justify-content: center; transition: all 0.12s;
        }
        .ci-iact:hover { color: #475569; background: rgba(255,255,255,0.04); }
        .ci-iact.rec {
          color: #ef4444; background: rgba(239,68,68,0.1);
          animation: ciRecPulse 1s ease-in-out infinite;
        }
        @keyframes ciRecPulse { 0%,100%{opacity:1} 50%{opacity:0.55} }

        .ci-send {
          width: 46px; height: 46px; flex-shrink: 0; border-radius: 13px;
          background: linear-gradient(135deg,#4338ca,#5b21b6);
          border: none; cursor: pointer; color: #fff;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s; box-shadow: 0 3px 10px rgba(79,70,229,0.35);
        }
        .ci-send:hover { transform: translateY(-1px); box-shadow: 0 5px 14px rgba(79,70,229,0.45); }
        .ci-send:active { transform: translateY(0); }
        .ci-send:disabled { opacity: 0.22; box-shadow: none; transform: none; cursor: default; }

        /* Empty state */
        .ci-empty {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 10px; padding: 40px;
        }
        .ci-empty-ring {
          width: 52px; height: 52px; border-radius: 16px;
          border: 1px solid rgba(99,102,241,0.12);
          display: flex; align-items: center; justify-content: center; color: #1e293b;
        }
        .ci-empty-txt { font-size: 12px; color: #1e293b; font-family: 'DM Mono', monospace; }

        /* ━━━ PREVIEW MODAL ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
        .ci-modal-bd {
          position: fixed; inset: 0; z-index: 500;
          background: rgba(3,6,12,0.96); backdrop-filter: blur(28px);
          display: flex; flex-direction: column;
          align-items: center; justify-content: center; padding: 16px;
          animation: ciFade 0.15s ease;
        }
        @keyframes ciFade { from{opacity:0} to{opacity:1} }
        .ci-modal-close {
          position: absolute; top: 16px; right: 16px;
          width: 38px; height: 38px; border-radius: 11px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #475569; transition: all 0.12s;
        }
        .ci-modal-close:hover { color: #e2e8f0; }
        .ci-preview-box {
          width: 100%; max-width: min(90vw,600px);
          background: #0c1422; border: 1px solid rgba(255,255,255,0.08); border-radius: 18px; overflow: hidden;
        }
        .ci-preview-head {
          padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.06);
          display: flex; align-items: center; gap: 9px;
        }
        .ci-preview-body { padding: 14px; max-height: 55vh; overflow-y: auto; }
        .ci-preview-code {
          font-family: 'DM Mono', monospace; font-size: 11px; color: #64748b;
          line-height: 1.7; white-space: pre-wrap;
        }
        .ci-preview-foot { padding: 0 14px 14px; display: flex; flex-direction: column; gap: 8px; }
        .ci-dl-btn {
          display: flex; align-items: center; justify-content: center; gap: 6px;
          padding: 11px; border-radius: 11px;
          background: rgba(99,102,241,0.08); border: 1px solid rgba(99,102,241,0.18);
          color: #818cf8; font-size: 11px; text-decoration: none;
          font-family: 'DM Mono', monospace; letter-spacing: 0.06em; transition: all 0.12s;
        }
        .ci-dl-btn:hover { background: rgba(99,102,241,0.14); }
        .ci-burn-big {
          display: flex; align-items: center; justify-content: center; gap: 7px;
          padding: 11px; border-radius: 11px; cursor: pointer;
          background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.18);
          color: #f87171; font-size: 11px; font-family: 'DM Mono', monospace;
          letter-spacing: 0.06em; transition: all 0.12s;
        }
        .ci-burn-big:hover { background: rgba(239,68,68,0.16); }

        /* ━━━ CALL OVERLAY ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
        .ci-call-bd {
          position: fixed; inset: 0; z-index: 600;
          background: rgba(3,6,12,0.97); backdrop-filter: blur(32px);
          display: flex; align-items: center; justify-content: center;
          padding: 24px; animation: ciFade 0.2s ease;
        }
        .ci-call-card {
          background: #0c1422; border: 1px solid rgba(255,255,255,0.06);
          border-radius: 24px; padding: 36px 28px; text-align: center;
          width: 100%; max-width: 300px;
        }
        .ci-call-av { position: relative; width: 84px; height: 84px; margin: 0 auto 22px; }
        .ci-call-ring {
          position: absolute; inset: -10px; border-radius: 50%;
          border: 2px solid rgba(99,102,241,0.28);
          animation: ciRing 1.6s ease-out infinite;
        }
        .ci-call-ring:nth-child(2) { animation-delay: 0.55s; }
        @keyframes ciRing { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.55);opacity:0} }
        .ci-call-ttl { font-size: 20px; font-weight: 600; color: #f1f5f9; letter-spacing: -0.02em; margin-bottom: 5px; }
        .ci-call-sub { font-size: 10px; color: #1e3a5f; font-family: 'DM Mono', monospace; letter-spacing: 0.08em; margin-bottom: 28px; }
        .ci-call-acts { display: flex; gap: 14px; justify-content: center; }
        .ci-cbtn {
          width: 58px; height: 58px; border-radius: 18px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; border: none; transition: all 0.13s;
        }
        .ci-cbtn.accept { background: linear-gradient(135deg,#059669,#10b981); color: #fff; box-shadow: 0 3px 12px rgba(16,185,129,0.3); }
        .ci-cbtn.accept:hover { transform: scale(1.05); }
        .ci-cbtn.decline { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); color: #f87171; }
        .ci-cbtn.decline:hover { background: rgba(239,68,68,0.18); }
        .ci-end-btn {
          flex: 1; height: 52px; border-radius: 14px; cursor: pointer;
          background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2);
          color: #f87171; font-size: 12px; font-family: 'DM Mono', monospace; letter-spacing: 0.07em;
          display: flex; align-items: center; justify-content: center; gap: 7px; transition: all 0.12s;
        }
        .ci-end-btn:hover { background: rgba(239,68,68,0.18); }

        /* ━━━ DESTROY CONFIRM ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
        .ci-confirm-bd {
          position: fixed; inset: 0; z-index: 700;
          background: rgba(3,6,12,0.92); backdrop-filter: blur(18px);
          display: flex; align-items: center; justify-content: center; padding: 24px;
          animation: ciFade 0.15s ease;
        }
        .ci-confirm-card {
          background: #0c1422; border: 1px solid rgba(239,68,68,0.18);
          border-radius: 20px; padding: 26px 22px; max-width: 310px; width: 100%; text-align: center;
        }
        .ci-confirm-ic {
          width: 46px; height: 46px; border-radius: 13px; margin: 0 auto 14px;
          background: rgba(239,68,68,0.09); display: flex; align-items: center; justify-content: center; color: #ef4444;
        }
        .ci-confirm-ttl { font-size: 16px; font-weight: 600; margin-bottom: 7px; }
        .ci-confirm-body { font-size: 12px; color: #334155; line-height: 1.6; margin-bottom: 20px; }
        .ci-confirm-row { display: flex; gap: 10px; }
        .ci-confirm-cancel {
          flex: 1; padding: 11px; border-radius: 11px; cursor: pointer;
          background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07);
          color: #475569; font-size: 12px; transition: all 0.12s;
        }
        .ci-confirm-cancel:hover { color: #94a3b8; }
        .ci-confirm-ok {
          flex: 1; padding: 11px; border-radius: 11px; cursor: pointer;
          background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2);
          color: #f87171; font-size: 12px; transition: all 0.12s;
        }
        .ci-confirm-ok:hover { background: rgba(239,68,68,0.18); }

        @keyframes ciWave { from{transform:scaleY(0.35)} to{transform:scaleY(1)} }
      `}</style>

      {/* Hidden audio — NOT display:none (would break mobile audio context) */}
      <audio
        ref={remoteAudioRef}
        playsInline
        style={{ position:'absolute', width:0, height:0, opacity:0, pointerEvents:'none' }}
      />

      <div className="ci-root">

        {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
        <header className="ci-header">
          <div className="ci-header-inner">
            <div className="ci-header-left">
              <div className="ci-logo">
                <ShieldCheck size={17} color="#fff" strokeWidth={2}/>
              </div>
              <div style={{ minWidth:0, overflow:'hidden' }}>
                <div className="ci-title">UNDERWORLD</div>
                <div className="ci-subtitle">
                  <span className={`ci-dot${peerJoined?' live':''}`}/>
                  {peerJoined ? 'Peer connected · E2E' : 'Awaiting peer…'}
                </div>
              </div>
            </div>

            <div className="ci-header-right">
              {user?.codename && (
                <div className="ci-anon">
                  <ShieldCheck size={10}/>&nbsp;{user.codename}
                </div>
              )}
              {peerJoined && callState === 'idle' && (
                <button className="ci-hbtn call" onClick={handleStartCall} title="Voice call">
                  <Phone size={15}/>
                </button>
              )}
              <button className="ci-hbtn danger" onClick={()=>setShowDestroy(true)} title="Destroy session">
                <Trash2 size={15}/>
              </button>
            </div>
          </div>
        </header>

        {/* ══ MESSAGES ════════════════════════════════════════════════════════ */}
        <main className="ci-messages">

          {peerJoined && (
            <div className="ci-peer-bar">
              <ShieldCheck size={12}/> Session secured · ephemeral messages
            </div>
          )}

          {messages.length === 0 && (
            <div className="ci-empty">
              <div className="ci-empty-ring"><ShieldCheck size={22}/></div>
              <div className="ci-empty-txt">No messages yet</div>
            </div>
          )}

          {messages.length > 0 && (
            <div className="ci-sep">
              <div className="ci-sep-line"/>
              <div className="ci-sep-txt">
                {new Date().toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})}
              </div>
              <div className="ci-sep-line"/>
            </div>
          )}

          {messages.map((m, i) => {
            const isOwn     = m.sender === user?.codename;
            const isBurned  = burnedIds.has(m.id);
            const isRevealed= revealedIds.has(m.id);
            const showHead  = i === 0 || messages[i-1]?.sender !== m.sender;

            return (
              <div key={m.id || i} className="ci-group">
                {showHead && (
                  <div className={`ci-name${isOwn?' own':''}`}>{m.sender}</div>
                )}
                <div className={`ci-row${isOwn?' own':''}`}>
                  {/* Peer avatar */}
                  <div className="ci-av-slot">
                    {!isOwn && showHead && <Avatar codename={m.sender} size={32}/>}
                  </div>

                  {/* Bubble */}
                  <div className={`ci-bubble ${isOwn?'own':'theirs'}${isBurned?' burned':''}`}>
                    {isBurned ? (
                      <div className="ci-burned-lbl">
                        <Flame size={11}/> Destroyed
                      </div>
                    ) : m.type === 'file' ? (
                      <FileBubble
                        m={m} isOwn={isOwn} isRevealed={isRevealed}
                        onOpen={() => openPreview(m)}
                        onReveal={() => revealAndBurnLater(m.id)}
                        onBurn={() => burnMessage(m.id)}
                      />
                    ) : (
                      <>
                        <div className="ci-btext">{m.content}</div>
                        <div className="ci-bmeta">
                          <span className="ci-btime">{fmt(m.timestamp)}</span>
                          {/* FIX: burn button shown to BOTH sender and receiver */}
                          <button className="ci-burnbtn" onClick={() => burnMessage(m.id)}>
                            <Flame size={9}/> burn
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Own avatar */}
                  <div className="ci-av-slot" style={{justifyContent:'flex-end'}}>
                    {isOwn && showHead && <Avatar codename={m.sender} size={32} isOwn/>}
                  </div>
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} style={{height:1}}/>
        </main>

        {/* ══ FOOTER ══════════════════════════════════════════════════════════ */}
        <footer className="ci-footer">
          <input type="file" ref={fileInputRef} hidden onChange={handleFile}/>
          <div className="ci-input-row">
            <div className="ci-input-wrap">
              <button
                className="ci-iact"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
                type="button"
              >
                <Paperclip size={16}/>
              </button>

              <textarea
                ref={inputRef}
                className="ci-textarea"
                placeholder="Send a message…"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                onInput={e => {
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 110) + 'px';
                }}
              />

              <button
                className={`ci-iact${isRecording?' rec':''}`}
                onPointerDown={startRecording}
                onPointerUp={stopRecording}
                onPointerLeave={stopRecording}
                title="Hold to record voice note"
                type="button"
              >
                {isRecording ? <WaveformIcon/> : <Mic size={16}/>}
              </button>
            </div>

            <button
              className="ci-send"
              onClick={sendText}
              disabled={!inputText.trim()}
              title="Send message"
              type="button"
            >
              <Send size={17}/>
            </button>
          </div>
        </footer>
      </div>

      {/* ══ FILE PREVIEW MODAL ══════════════════════════════════════════════ */}
      {previewFile && (
        <div className="ci-modal-bd" onClick={() => setPreviewFile(null)}>
          <button className="ci-modal-close" onClick={() => setPreviewFile(null)}>
            <X size={17}/>
          </button>
          <div className="ci-preview-box" onClick={e => e.stopPropagation()}>
            <div className="ci-preview-head">
              <FileText size={14} color="#818cf8"/>
              <span style={{
                fontSize:12, fontWeight:500, flex:1,
                overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
              }}>
                {previewFile.fileName}
              </span>
            </div>
            <div className="ci-preview-body">
              {previewFile.fileType?.includes('image') ? (
                <img
                  src={previewFile.data} alt="preview"
                  style={{maxWidth:'100%', borderRadius:9, display:'block'}}
                  onContextMenu={e => e.preventDefault()}
                />
              ) : previewFile.fileType === 'text/plain' && isSafeText(previewFile.data) ? (
                <pre className="ci-preview-code">{atob(previewFile.data.split(',')[1])}</pre>
              ) : (
                <div style={{textAlign:'center', padding:'18px 0', color:'#1e3a5f', fontSize:12}}>
                  Binary file — download to view
                </div>
              )}
            </div>
            <div className="ci-preview-foot">
              <a href={previewFile.data} download={previewFile.fileName} className="ci-dl-btn">
                <Download size={12}/> Download
              </a>
              <button className="ci-burn-big" onClick={() => burnMessage(previewFile.id)}>
                <Flame size={12}/> Destroy this file
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ CALL OVERLAY ════════════════════════════════════════════════════ */}
      {callState !== 'idle' && (
        <div className="ci-call-bd">
          <div className="ci-call-card">
            <div className="ci-call-av">
              {callState !== 'active' && (
                <><div className="ci-call-ring"/><div className="ci-call-ring"/></>
              )}
              <Avatar codename="PEER" size={84}/>
            </div>
            <div className="ci-call-ttl">
              {callState==='incoming' && 'Incoming call'}
              {callState==='outgoing' && 'Calling…'}
              {callState==='active'   && 'Call active'}
            </div>
            <div className="ci-call-sub">
              {callState==='active' ? 'Encrypted voice channel' : 'Anonymous voice channel'}
            </div>
            <div className="ci-call-acts">
              {callState === 'incoming' && (
                <>
                  <button className="ci-cbtn decline" onClick={handleEndCall}><PhoneOff size={20}/></button>
                  <button className="ci-cbtn accept" onClick={handleAcceptCall}><Phone size={20}/></button>
                </>
              )}
              {callState === 'outgoing' && (
                <button className="ci-cbtn decline" onClick={handleEndCall}><PhoneOff size={20}/></button>
              )}
              {callState === 'active' && (
                <button className="ci-end-btn" onClick={handleEndCall}>
                  <PhoneOff size={15}/> End call
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ DESTROY CONFIRM ═════════════════════════════════════════════════ */}
      {showDestroyConfirm && (
        <div className="ci-confirm-bd" onClick={() => setShowDestroy(false)}>
          <div className="ci-confirm-card" onClick={e => e.stopPropagation()}>
            <div className="ci-confirm-ic"><AlertTriangle size={20}/></div>
            <div className="ci-confirm-ttl">Destroy session?</div>
            <div className="ci-confirm-body">
              All messages will be permanently deleted and the session closed. Cannot be undone.
            </div>
            <div className="ci-confirm-row">
              <button className="ci-confirm-cancel" onClick={() => setShowDestroy(false)}>Cancel</button>
              <button className="ci-confirm-ok" onClick={() => window.location.reload()}>Destroy</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── File bubble sub-component ─────────────────────────────────────────────────
// FIX: burn button shown to ALL participants, not just sender
function FileBubble({ m, isOwn, isRevealed, onOpen, onReveal, onBurn }) {
  if (m.fileType?.includes('audio')) {
    return (
      <div>
        <audio className="ci-aud" src={m.data} controls playsInline/>
        <div style={{marginTop:6}}>
          <button className="ci-burnbtn" onClick={onBurn}><Flame size={9}/> burn</button>
        </div>
      </div>
    );
  }

  if (m.fileType === 'application/pdf') {
    return (
      <div>
        <a href={m.data} download={m.fileName} style={{textDecoration:'none',color:'inherit'}}>
          <div className="ci-fcard">
            <div className="ci-ficon"><Download size={15} color="#818cf8"/></div>
            <div>
              <div className="ci-fname">{m.fileName}</div>
              <div className="ci-ftype">PDF</div>
            </div>
          </div>
        </a>
        <div style={{marginTop:6}}>
          <button className="ci-burnbtn" onClick={onBurn}><Flame size={9}/> burn</button>
        </div>
      </div>
    );
  }

  if (m.fileType?.includes('image')) {
    return (
      <div>
        <div className="ci-reveal-wrap" onClick={isRevealed ? onOpen : onReveal}>
          {!isRevealed && (
            <div className="ci-reveal-mask">
              <Eye size={18} color="#334155"/>
              <span className="ci-reveal-txt">Tap to reveal · auto-destroys in 10 s</span>
            </div>
          )}
          <img
            src={m.data} alt={m.fileName}
            style={{
              display:'block', maxWidth:'100%', maxHeight:220,
              borderRadius:12, width:'100%', objectFit:'cover',
              filter: isRevealed ? 'none' : 'blur(22px)',
              transition: 'filter 0.35s',
            }}
            onContextMenu={e => e.preventDefault()}
          />
        </div>
        <div style={{marginTop:6}}>
          <button className="ci-burnbtn" onClick={onBurn}><Flame size={9}/> burn now</button>
        </div>
      </div>
    );
  }

  // Generic / text file
  return (
    <div>
      <button className="ci-fcard" onClick={onOpen}>
        <div className="ci-ficon"><FileText size={15} color="#818cf8"/></div>
        <div>
          <div className="ci-fname">{m.fileName}</div>
          <div className="ci-ftype">{m.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}</div>
        </div>
      </button>
      <div style={{marginTop:6}}>
        <button className="ci-burnbtn" onClick={onBurn}><Flame size={9}/> burn</button>
      </div>
    </div>
  );
}
