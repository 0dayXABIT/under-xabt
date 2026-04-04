import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send, Paperclip, FileText, Trash2, Mic, Phone, X,
  PhoneOff, Download, ShieldCheck, Eye, EyeOff, AlertTriangle
} from 'lucide-react';

// ─── Avatar Generator ──────────────────────────────────────────────────────────
function generateAvatar(seed) {
  const colors = [
    ['#6366f1','#818cf8'], ['#8b5cf6','#a78bfa'], ['#ec4899','#f472b6'],
    ['#f59e0b','#fbbf24'], ['#10b981','#34d399'], ['#06b6d4','#22d3ee'],
    ['#ef4444','#f87171'], ['#64748b','#94a3b8'],
  ];
  const shapes = ['circle', 'hexagon', 'diamond', 'triangle'];
  const idx = seed ? seed.charCodeAt(0) % colors.length : 0;
  const shapeIdx = seed ? seed.charCodeAt(0) % shapes.length : 0;
  return { colors: colors[idx], shape: shapes[shapeIdx] };
}

function Avatar({ codename, size = 36, isOwn = false }) {
  const { colors } = generateAvatar(codename);
  const initials = codename
    ? codename.slice(0, 2).toUpperCase()
    : '??';
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.35, fontWeight: 700, color: '#fff',
        letterSpacing: '-0.02em', flexShrink: 0,
        boxShadow: isOwn
          ? `0 0 0 2px #0f172a, 0 0 0 3px ${colors[0]}44`
          : '0 1px 3px rgba(0,0,0,0.3)',
        fontFamily: "'DM Mono', monospace",
      }}
    >
      {initials}
    </div>
  );
}

// ─── Anonymity Badge ───────────────────────────────────────────────────────────
function AnonBadge({ codename }) {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)',
      borderRadius: 20, padding: '3px 10px 3px 7px',
      fontSize: 11, color: '#818cf8', fontFamily: "'DM Mono', monospace",
      letterSpacing: '0.04em',
    }}>
      <ShieldCheck size={11} />
      {codename}
    </div>
  );
}

// ─── Waveform animation for recording ─────────────────────────────────────────
function WaveformIcon() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 2, height: 16 }}>
      {[1, 3, 2, 4, 2, 3, 1].map((h, i) => (
        <span key={i} style={{
          display: 'block', width: 2, borderRadius: 2,
          background: '#ef4444',
          height: `${h * 3}px`,
          animation: `wave 0.8s ease-in-out ${i * 0.1}s infinite alternate`,
        }} />
      ))}
    </span>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function ChatInterface({
  user, messages, peerJoined, onSendMessage,
  onStartCall, incomingCall, isCallActive, onEndCall, remoteStream
}) {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [burnedIds, setBurnedIds] = useState(() => new Set());
  const [previewFile, setPreviewFile] = useState(null);
  const [callState, setCallState] = useState('idle'); // idle | incoming | outgoing | active
  const [showDestroyConfirm, setShowDestroyConfirm] = useState(false);
  const [revealedIds, setRevealedIds] = useState(new Set());

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordingStream = useRef(null);
  const fileInputRef = useRef();
  const messagesEndRef = useRef();
  const messagesContainerRef = useRef();
  const remoteAudioRef = useRef();
  const inputRef = useRef();

  // ── Sync callState with props ────────────────────────────────────────────────
  useEffect(() => {
    if (isCallActive) setCallState('active');
    else if (incomingCall) setCallState('incoming');
    else setCallState('idle');
  }, [isCallActive, incomingCall]);

  // ── Audio stream — assign srcObject only, never auto-play here ───────────────
  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream || null;
    }
    return () => {
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    };
  }, [remoteStream]);

  // ── Cleanup recording stream on unmount ─────────────────────────────────────
  useEffect(() => {
    return () => {
      recordingStream.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  // ── Auto-scroll — only when new messages arrive ──────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Burn a message ───────────────────────────────────────────────────────────
  const burnMessage = useCallback((id) => {
    setBurnedIds(prev => new Set(prev).add(id));
    setPreviewFile(null);
  }, []);

  // ── Toggle message reveal ────────────────────────────────────────────────────
  const toggleReveal = useCallback((id) => {
    setRevealedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  // ── File size guard ──────────────────────────────────────────────────────────
  const checkSize = (file) => {
    if (file.size / (1024 * 1024) > 10) {
      alert('Max file size is 10MB.');
      return false;
    }
    return true;
  };

  // ── Safe file handler with allowlist ────────────────────────────────────────
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !checkSize(file)) return;

    const ALLOWED_MIME = [
      'image/jpeg','image/png','image/gif','image/webp',
      'application/pdf',
      'text/plain','text/csv','text/markdown',
      'audio/webm','audio/ogg','audio/mp4',
    ];

    const reader = new FileReader();
    reader.onload = (ev) => {
      const isAllowed = ALLOWED_MIME.includes(file.type);
      onSendMessage({
        type: 'file',
        fileType: isAllowed ? file.type : 'text/plain',
        fileName: isAllowed ? file.name : file.name + '.txt',
        data: ev.target.result,
        id: crypto.randomUUID(),
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  // ── Voice recording — with proper touch guard ────────────────────────────────
  const startRecording = async (e) => {
    e.preventDefault(); // prevent ghost mouse events on touch
    if (mediaRecorder.current?.state === 'recording') return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const mr = new MediaRecorder(stream);
      mediaRecorder.current = mr;
      audioChunks.current = [];
      mr.ondataavailable = (ev) => audioChunks.current.push(ev.data);
      mr.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => onSendMessage({
          type: 'file', fileType: 'audio/webm',
          fileName: 'Voice note',
          data: reader.result,
          id: crypto.randomUUID(),
        });
        reader.readAsDataURL(blob);
        recordingStream.current?.getTracks().forEach(t => t.stop());
      };
      mr.start();
      setIsRecording(true);
    } catch {
      alert('Microphone access is required to record.');
    }
  };

  const stopRecording = (e) => {
    e.preventDefault();
    if (mediaRecorder.current?.state === 'recording') {
      mediaRecorder.current.stop();
    }
    setIsRecording(false);
  };

  // ── Send text message ────────────────────────────────────────────────────────
  const sendText = () => {
    const text = inputText.trim();
    if (!text) return;
    onSendMessage({ content: text, type: 'text', id: crypto.randomUUID() });
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendText();
    }
  };

  // ── Accept call — play() inside user gesture ─────────────────────────────────
  const handleAcceptCall = async () => {
    setCallState('active');
    await onStartCall?.();
    // play() called synchronously inside user gesture — passes autoplay policy
    if (remoteAudioRef.current) {
      remoteAudioRef.current.play().catch(() => {});
    }
  };

  const handleStartCall = async () => {
    setCallState('outgoing');
    await onStartCall?.();
    if (remoteAudioRef.current) {
      remoteAudioRef.current.play().catch(() => {});
    }
  };

  const handleEndCall = () => {
    setCallState('idle');
    onEndCall?.();
  };

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const formatTime = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isTextSafe = (data) => {
    try { atob(data.split(',')[1]); return true; } catch { return false; }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .ci-root {
          display: flex; flex-direction: column;
          height: 100dvh; width: 100%;
          background: #080c14;
          font-family: 'DM Sans', sans-serif;
          color: #e2e8f0;
          overflow: hidden;
          position: relative;
        }

        /* Subtle grid texture */
        .ci-root::before {
          content: '';
          position: absolute; inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none; z-index: 0;
        }

        /* ── Header ── */
        .ci-header {
          position: relative; z-index: 100;
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 16px;
          height: 64px;
          background: rgba(8,12,20,0.95);
          border-bottom: 1px solid rgba(255,255,255,0.06);
          backdrop-filter: blur(20px);
          flex-shrink: 0;
        }

        .ci-header-left { display: flex; align-items: center; gap: 12px; }

        .ci-logo {
          width: 36px; height: 36px; border-radius: 10px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }

        .ci-title {
          font-family: 'DM Mono', monospace;
          font-size: 14px; font-weight: 500;
          color: #f1f5f9; letter-spacing: 0.08em;
        }

        .ci-subtitle {
          font-size: 11px; color: #475569;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.06em;
          display: flex; align-items: center; gap: 6px;
          margin-top: 2px;
        }

        .ci-status-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: #64748b; transition: background 0.3s;
        }
        .ci-status-dot.online { background: #10b981; animation: pulse 2s infinite; }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .ci-header-actions { display: flex; align-items: center; gap: 8px; }

        .ci-icon-btn {
          width: 36px; height: 36px; border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.04);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #64748b;
          transition: all 0.15s; flex-shrink: 0;
        }
        .ci-icon-btn:hover { background: rgba(255,255,255,0.08); color: #94a3b8; }
        .ci-icon-btn.danger:hover { background: rgba(239,68,68,0.12); color: #ef4444; border-color: rgba(239,68,68,0.2); }
        .ci-icon-btn.call { color: #6366f1; border-color: rgba(99,102,241,0.25); background: rgba(99,102,241,0.08); }
        .ci-icon-btn.call:hover { background: rgba(99,102,241,0.16); }

        /* ── Messages area ── */
        .ci-messages {
          flex: 1; overflow-y: auto; overflow-x: hidden;
          position: relative; z-index: 1;
          padding: 20px 16px 8px;
          display: flex; flex-direction: column; gap: 2px;
          scroll-behavior: smooth;
        }

        /* Thin custom scrollbar */
        .ci-messages::-webkit-scrollbar { width: 3px; }
        .ci-messages::-webkit-scrollbar-track { background: transparent; }
        .ci-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 2px; }

        /* ── Date separator ── */
        .ci-date-sep {
          display: flex; align-items: center; gap: 12px;
          margin: 16px 0 8px;
        }
        .ci-date-sep-line {
          flex: 1; height: 1px; background: rgba(255,255,255,0.06);
        }
        .ci-date-sep-text {
          font-size: 10px; color: #334155;
          font-family: 'DM Mono', monospace; letter-spacing: 0.08em;
          white-space: nowrap;
        }

        /* ── Message group ── */
        .ci-msg-group {
          display: flex; flex-direction: column; gap: 1px;
          margin-bottom: 12px;
        }

        .ci-msg-row {
          display: flex; align-items: flex-end; gap: 8px;
        }
        .ci-msg-row.own { flex-direction: row-reverse; }

        .ci-avatar-slot { width: 32px; flex-shrink: 0; }

        /* ── Bubble ── */
        .ci-bubble {
          max-width: min(72%, 440px);
          padding: 10px 14px;
          border-radius: 18px;
          position: relative;
          word-break: break-word;
          transition: opacity 0.3s;
          animation: bubbleIn 0.2s ease-out;
        }
        @keyframes bubbleIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .ci-bubble.theirs {
          background: #151d2e;
          border: 1px solid rgba(255,255,255,0.07);
          border-bottom-left-radius: 4px;
          color: #cbd5e1;
        }
        .ci-bubble.own {
          background: linear-gradient(135deg, #4f46e5, #6366f1);
          border-bottom-right-radius: 4px;
          color: #fff;
        }
        .ci-bubble.burned {
          background: rgba(15,20,30,0.6);
          border: 1px dashed rgba(255,255,255,0.08);
          opacity: 0.5;
        }

        .ci-bubble-text {
          font-size: 14px; line-height: 1.55;
          font-weight: 400;
        }

        .ci-bubble-meta {
          display: flex; align-items: center; gap: 6px;
          margin-top: 4px;
        }
        .ci-bubble-time {
          font-size: 10px; opacity: 0.45;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.04em;
        }

        .ci-sender-name {
          font-size: 11px; color: #475569;
          font-family: 'DM Mono', monospace;
          margin-bottom: 4px; margin-left: 40px;
        }
        .ci-sender-name.own {
          text-align: right; margin-left: 0; margin-right: 40px;
        }

        /* ── Burned state ── */
        .ci-burned-label {
          display: flex; align-items: center; gap: 6px;
          font-size: 11px; color: #334155;
          font-family: 'DM Mono', monospace; font-style: italic;
        }

        /* ── Burn button ── */
        .ci-burn-btn {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 8px; border-radius: 6px; margin-top: 6px;
          font-size: 10px; font-family: 'DM Mono', monospace;
          letter-spacing: 0.06em;
          cursor: pointer; border: none; outline: none;
          background: rgba(239,68,68,0.12);
          color: #f87171;
          transition: all 0.15s;
        }
        .ci-burn-btn:hover { background: rgba(239,68,68,0.2); }

        /* ── File bubbles ── */
        .ci-file-card {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 12px;
          background: rgba(0,0,0,0.2); border-radius: 12px;
          cursor: pointer; transition: background 0.15s;
          min-width: 180px;
        }
        .ci-file-card:hover { background: rgba(0,0,0,0.35); }

        .ci-file-icon {
          width: 36px; height: 36px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          background: rgba(255,255,255,0.1); flex-shrink: 0;
        }

        .ci-file-name {
          font-size: 12px; font-weight: 500;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          max-width: 160px;
        }
        .ci-file-type {
          font-size: 10px; opacity: 0.5;
          font-family: 'DM Mono', monospace;
          text-transform: uppercase;
        }

        audio.ci-audio {
          width: 100%; min-width: 180px; max-width: 260px;
          height: 36px; border-radius: 18px;
          filter: invert(1) hue-rotate(180deg) brightness(0.9) saturate(1.5);
          outline: none;
        }

        /* ── Footer / Input area ── */
        .ci-footer {
          position: relative; z-index: 100;
          padding: 12px 16px 12px;
          padding-bottom: max(12px, env(safe-area-inset-bottom, 12px));
          background: rgba(8,12,20,0.97);
          border-top: 1px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
        }

        .ci-input-row {
          display: flex; align-items: flex-end; gap: 8px;
        }

        .ci-input-wrap {
          flex: 1;
          background: #0f1929;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          display: flex; align-items: flex-end;
          padding: 4px 4px 4px 14px;
          gap: 4px;
          transition: border-color 0.2s;
          min-height: 48px;
        }
        .ci-input-wrap:focus-within {
          border-color: rgba(99,102,241,0.4);
        }

        .ci-textarea {
          flex: 1; background: transparent; border: none; outline: none;
          color: #e2e8f0; font-family: 'DM Sans', sans-serif;
          font-size: 14px; line-height: 1.5; resize: none;
          min-height: 36px; max-height: 120px;
          padding: 6px 0; align-self: center;
          caret-color: #6366f1;
        }
        .ci-textarea::placeholder { color: #2d3f5a; }

        .ci-input-action {
          width: 36px; height: 36px; border-radius: 10px;
          background: transparent; border: none;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #334155;
          transition: all 0.15s; flex-shrink: 0;
        }
        .ci-input-action:hover { color: #64748b; background: rgba(255,255,255,0.04); }
        .ci-input-action.recording {
          color: #ef4444; background: rgba(239,68,68,0.12);
          animation: recPulse 1s ease-in-out infinite;
        }
        @keyframes recPulse { 0%,100%{opacity:1} 50%{opacity:0.6} }

        .ci-send-btn {
          width: 48px; height: 48px; border-radius: 14px;
          background: linear-gradient(135deg, #4f46e5, #6366f1);
          border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #fff; flex-shrink: 0;
          transition: all 0.15s; box-shadow: 0 4px 12px rgba(99,102,241,0.3);
        }
        .ci-send-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(99,102,241,0.4); }
        .ci-send-btn:active { transform: translateY(0); }
        .ci-send-btn:disabled { opacity: 0.3; box-shadow: none; transform: none; }

        /* ── Peer status bar ── */
        .ci-peer-bar {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 14px; margin-bottom: 8px;
          background: rgba(16,185,129,0.06);
          border: 1px solid rgba(16,185,129,0.12);
          border-radius: 12px;
          font-size: 12px; color: #34d399;
          font-family: 'DM Mono', monospace;
        }

        /* ── Preview Modal ── */
        .ci-modal-backdrop {
          position: fixed; inset: 0; z-index: 500;
          background: rgba(4,8,15,0.96);
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 24px;
          backdrop-filter: blur(24px);
          animation: fadeIn 0.15s ease;
        }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }

        .ci-modal-close {
          position: absolute; top: 20px; right: 20px;
          width: 40px; height: 40px; border-radius: 12px;
          background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; color: #64748b;
          transition: all 0.15s;
        }
        .ci-modal-close:hover { color: #e2e8f0; background: rgba(255,255,255,0.1); }

        .ci-preview-box {
          max-width: min(90vw, 640px); width: 100%;
          background: #0d1526;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 20px; overflow: hidden;
        }

        .ci-preview-header {
          padding: 14px 16px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          display: flex; align-items: center; gap: 10px;
        }

        .ci-preview-body {
          padding: 16px; max-height: 60vh; overflow-y: auto;
        }

        .ci-preview-code {
          font-family: 'DM Mono', monospace;
          font-size: 12px; color: #94a3b8;
          line-height: 1.7; white-space: pre-wrap;
        }

        .ci-burn-action-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          width: 100%; padding: 14px;
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 12px; margin-top: 12px;
          cursor: pointer; color: #f87171;
          font-size: 12px; font-weight: 500;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.08em; transition: all 0.15s;
        }
        .ci-burn-action-btn:hover { background: rgba(239,68,68,0.18); }

        /* ── Calling overlay ── */
        .ci-call-overlay {
          position: fixed; inset: 0; z-index: 600;
          background: rgba(4,8,15,0.97);
          display: flex; align-items: center; justify-content: center;
          padding: 24px;
          backdrop-filter: blur(32px);
          animation: fadeIn 0.2s ease;
        }

        .ci-call-card {
          background: #0d1526;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 28px; padding: 40px 32px;
          text-align: center; width: 100%; max-width: 320px;
        }

        .ci-call-avatar-wrap {
          position: relative; width: 88px; height: 88px;
          margin: 0 auto 24px;
        }

        .ci-call-ring {
          position: absolute; inset: -8px; border-radius: 50%;
          border: 2px solid rgba(99,102,241,0.3);
          animation: ringPulse 1.5s ease-out infinite;
        }
        .ci-call-ring:nth-child(2) { animation-delay: 0.5s; }
        @keyframes ringPulse {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(1.5); opacity: 0; }
        }

        .ci-call-title {
          font-size: 22px; font-weight: 600; color: #f1f5f9;
          letter-spacing: -0.02em; margin-bottom: 6px;
        }
        .ci-call-sub {
          font-size: 11px; color: #334155;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.08em; margin-bottom: 32px;
        }

        .ci-call-actions { display: flex; gap: 16px; justify-content: center; }

        .ci-call-btn {
          width: 60px; height: 60px; border-radius: 20px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; border: none; transition: all 0.15s;
        }
        .ci-call-btn.accept {
          background: linear-gradient(135deg, #10b981, #059669);
          color: #fff; box-shadow: 0 4px 16px rgba(16,185,129,0.3);
        }
        .ci-call-btn.accept:hover { transform: scale(1.05); }
        .ci-call-btn.decline {
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.2);
          color: #ef4444;
        }
        .ci-call-btn.decline:hover { background: rgba(239,68,68,0.2); }
        .ci-call-btn.end-call {
          flex: 1; border-radius: 14px;
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.2);
          color: #ef4444; font-size: 12px; font-weight: 500;
          font-family: 'DM Mono', monospace; letter-spacing: 0.08em;
          gap: 8px;
        }
        .ci-call-btn.end-call:hover { background: rgba(239,68,68,0.2); }

        /* ── Destroy confirm dialog ── */
        .ci-confirm-overlay {
          position: fixed; inset: 0; z-index: 700;
          background: rgba(4,8,15,0.92);
          display: flex; align-items: center; justify-content: center;
          padding: 24px; backdrop-filter: blur(16px);
          animation: fadeIn 0.15s ease;
        }
        .ci-confirm-card {
          background: #0d1526;
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 20px; padding: 28px 24px;
          max-width: 320px; width: 100%; text-align: center;
        }
        .ci-confirm-icon {
          width: 48px; height: 48px; border-radius: 14px;
          background: rgba(239,68,68,0.1); margin: 0 auto 16px;
          display: flex; align-items: center; justify-content: center;
          color: #ef4444;
        }
        .ci-confirm-title { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
        .ci-confirm-body { font-size: 13px; color: #475569; line-height: 1.55; margin-bottom: 20px; }
        .ci-confirm-btns { display: flex; gap: 10px; }
        .ci-confirm-cancel {
          flex: 1; padding: 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px; color: #64748b;
          font-size: 13px; cursor: pointer; transition: all 0.15s;
        }
        .ci-confirm-cancel:hover { color: #94a3b8; background: rgba(255,255,255,0.08); }
        .ci-confirm-ok {
          flex: 1; padding: 12px;
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 12px; color: #f87171;
          font-size: 13px; cursor: pointer; transition: all 0.15s;
        }
        .ci-confirm-ok:hover { background: rgba(239,68,68,0.2); }

        /* ── Wave animation ── */
        @keyframes wave {
          from { transform: scaleY(0.4); }
          to   { transform: scaleY(1); }
        }

        /* ── Empty state ── */
        .ci-empty {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 12px; padding: 40px;
          color: #1e293b;
        }
        .ci-empty-icon {
          width: 56px; height: 56px; border-radius: 18px;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.05);
          display: flex; align-items: center; justify-content: center;
        }
        .ci-empty-text { font-size: 13px; color: #1e293b; font-family: 'DM Mono', monospace; }

        /* ── Responsive ── */
        @media (min-width: 640px) {
          .ci-messages { padding: 24px 24px 8px; }
          .ci-footer { padding: 16px 24px; padding-bottom: max(16px, env(safe-area-inset-bottom, 16px)); }
          .ci-header { padding: 0 24px; }
          .ci-bubble { max-width: min(65%, 480px); }
        }

        @media (min-width: 1024px) {
          .ci-messages { padding: 28px 40px 8px; }
          .ci-footer { padding: 16px 40px; }
          .ci-header { padding: 0 40px; }
        }
      `}</style>

      {/* Hidden audio — not display:none, just visually hidden */}
      <audio
        ref={remoteAudioRef}
        playsInline
        style={{ position:'absolute', width:0, height:0, opacity:0, pointerEvents:'none' }}
      />

      <div className="ci-root">

        {/* ── HEADER ── */}
        <header className="ci-header">
          <div className="ci-header-left">
            <div className="ci-logo">
              <ShieldCheck size={18} color="#fff" strokeWidth={2} />
            </div>
            <div>
              <div className="ci-title">CIPHER</div>
              <div className="ci-subtitle">
                <span className={`ci-status-dot ${peerJoined ? 'online' : ''}`} />
                {peerJoined ? 'Peer connected · end-to-end' : 'Awaiting peer'}
              </div>
            </div>
          </div>

          <div className="ci-header-actions">
            {user?.codename && <AnonBadge codename={user.codename} />}
            {peerJoined && callState === 'idle' && (
              <button className="ci-icon-btn call" onClick={handleStartCall} title="Start voice call">
                <Phone size={16} />
              </button>
            )}
            <button
              className="ci-icon-btn danger"
              onClick={() => setShowDestroyConfirm(true)}
              title="Destroy session"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </header>

        {/* ── MESSAGES ── */}
        <main className="ci-messages" ref={messagesContainerRef}>

          {peerJoined && (
            <div className="ci-peer-bar">
              <ShieldCheck size={13} />
              Secure session established · messages are ephemeral
            </div>
          )}

          {messages.length === 0 && (
            <div className="ci-empty">
              <div className="ci-empty-icon">
                <ShieldCheck size={24} color="#1e293b" />
              </div>
              <div className="ci-empty-text">No messages yet</div>
            </div>
          )}

          {/* Date separator (shown once at top) */}
          {messages.length > 0 && (
            <div className="ci-date-sep">
              <div className="ci-date-sep-line" />
              <div className="ci-date-sep-text">
                {new Date().toLocaleDateString([], { weekday:'long', month:'short', day:'numeric' })}
              </div>
              <div className="ci-date-sep-line" />
            </div>
          )}

          {messages.map((m, i) => {
            const isOwn = m.sender === user?.codename;
            const isBurned = burnedIds.has(m.id);
            const isRevealed = revealedIds.has(m.id);
            const showAvatar = !isOwn && (i === 0 || messages[i-1]?.sender !== m.sender);
            const showName = !isOwn && (i === 0 || messages[i-1]?.sender !== m.sender);

            return (
              <div key={m.id || i} className="ci-msg-group">
                {showName && (
                  <div className={`ci-sender-name ${isOwn ? 'own' : ''}`}>
                    {m.sender}
                  </div>
                )}
                <div className={`ci-msg-row ${isOwn ? 'own' : ''}`}>
                  {/* Avatar slot */}
                  <div className="ci-avatar-slot">
                    {showAvatar && !isOwn && (
                      <Avatar codename={m.sender} size={32} />
                    )}
                  </div>

                  {/* Bubble */}
                  <div className={`ci-bubble ${isOwn ? 'own' : 'theirs'} ${isBurned ? 'burned' : ''}`}>
                    {isBurned ? (
                      <div className="ci-burned-label">
                        <X size={11} /> Message destroyed
                      </div>
                    ) : m.type === 'file' ? (
                      <FileMessageContent
                        m={m} isOwn={isOwn} isRevealed={isRevealed}
                        onReveal={() => toggleReveal(m.id)}
                        onPreview={() => setPreviewFile({ ...m })}
                        onBurn={() => burnMessage(m.id)}
                      />
                    ) : (
                      <>
                        <div className="ci-bubble-text">{m.content}</div>
                        <div className="ci-bubble-meta">
                          <span className="ci-bubble-time">{formatTime(m.timestamp)}</span>
                          {isOwn && (
                            <button className="ci-burn-btn" onClick={() => burnMessage(m.id)}>
                              <X size={9} /> burn
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Own avatar */}
                  {isOwn && (
                    <div className="ci-avatar-slot" style={{ display:'flex', justifyContent:'flex-end' }}>
                      {(i === 0 || messages[i-1]?.sender !== m.sender) && (
                        <Avatar codename={m.sender} size={32} isOwn />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} style={{ height: 1 }} />
        </main>

        {/* ── FOOTER ── */}
        <footer className="ci-footer">
          <div className="ci-input-row">
            <div className="ci-input-wrap">
              {/* Attach */}
              <button
                className="ci-input-action"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
                type="button"
              >
                <Paperclip size={17} />
              </button>

              <input type="file" ref={fileInputRef} hidden onChange={handleFile} />

              {/* Text input */}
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
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}
              />

              {/* Mic */}
              <button
                className={`ci-input-action ${isRecording ? 'recording' : ''}`}
                onPointerDown={startRecording}
                onPointerUp={stopRecording}
                onPointerLeave={stopRecording}
                title="Hold to record voice note"
                type="button"
              >
                {isRecording ? <WaveformIcon /> : <Mic size={17} />}
              </button>
            </div>

            {/* Send */}
            <button
              className="ci-send-btn"
              onClick={sendText}
              disabled={!inputText.trim()}
              title="Send message"
              type="button"
            >
              <Send size={18} />
            </button>
          </div>
        </footer>
      </div>

      {/* ── FILE PREVIEW MODAL ── */}
      {previewFile && (
        <div className="ci-modal-backdrop" onClick={() => setPreviewFile(null)}>
          <button className="ci-modal-close" onClick={() => setPreviewFile(null)}>
            <X size={18} />
          </button>
          <div className="ci-preview-box" onClick={e => e.stopPropagation()}>
            <div className="ci-preview-header">
              <FileText size={16} color="#6366f1" />
              <span style={{ fontSize:13, fontWeight:500, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {previewFile.fileName}
              </span>
            </div>
            <div className="ci-preview-body">
              {previewFile.fileType?.includes('image') ? (
                <img
                  src={previewFile.data} alt="preview"
                  style={{ maxWidth:'100%', borderRadius:10, display:'block' }}
                  onContextMenu={e => e.preventDefault()}
                />
              ) : previewFile.fileType === 'text/plain' && isTextSafe(previewFile.data) ? (
                <pre className="ci-preview-code">
                  {atob(previewFile.data.split(',')[1])}
                </pre>
              ) : (
                <div style={{ textAlign:'center', padding:'20px 0', color:'#334155', fontSize:13 }}>
                  Binary file — download to view
                </div>
              )}
            </div>
            <div style={{ padding:'0 16px 16px' }}>
              <a
                href={previewFile.data}
                download={previewFile.fileName}
                style={{
                  display:'flex', alignItems:'center', justifyContent:'center', gap:8,
                  padding:'12px', borderRadius:12, marginBottom:8,
                  background:'rgba(99,102,241,0.1)', border:'1px solid rgba(99,102,241,0.2)',
                  color:'#818cf8', fontSize:12, textDecoration:'none',
                  fontFamily:"'DM Mono',monospace", letterSpacing:'0.06em',
                }}
              >
                <Download size={13} /> Download
              </a>
              <button
                className="ci-burn-action-btn"
                onClick={() => burnMessage(previewFile.id)}
              >
                <X size={13} /> Destroy this file
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CALLING OVERLAY ── */}
      {callState !== 'idle' && (
        <div className="ci-call-overlay">
          <div className="ci-call-card">
            <div className="ci-call-avatar-wrap">
              {callState !== 'active' && (
                <>
                  <div className="ci-call-ring" />
                  <div className="ci-call-ring" style={{ animationDelay:'0.5s' }} />
                </>
              )}
              <Avatar codename="PEER" size={88} />
            </div>

            <div className="ci-call-title">
              {callState === 'incoming' && 'Incoming call'}
              {callState === 'outgoing' && 'Calling…'}
              {callState === 'active' && 'Call active'}
            </div>
            <div className="ci-call-sub">
              {callState === 'active' ? 'Encrypted voice channel' : 'Anonymous voice channel'}
            </div>

            <div className="ci-call-actions">
              {callState === 'incoming' && (
                <>
                  <button className="ci-call-btn decline" onClick={handleEndCall} title="Decline">
                    <PhoneOff size={22} />
                  </button>
                  <button className="ci-call-btn accept" onClick={handleAcceptCall} title="Accept">
                    <Phone size={22} />
                  </button>
                </>
              )}
              {callState === 'outgoing' && (
                <button className="ci-call-btn decline" onClick={handleEndCall} title="Cancel">
                  <PhoneOff size={22} />
                </button>
              )}
              {callState === 'active' && (
                <button
                  className="ci-call-btn end-call"
                  onClick={handleEndCall}
                  style={{ display:'flex' }}
                >
                  <PhoneOff size={16} /> End call
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── DESTROY CONFIRM ── */}
      {showDestroyConfirm && (
        <div className="ci-confirm-overlay" onClick={() => setShowDestroyConfirm(false)}>
          <div className="ci-confirm-card" onClick={e => e.stopPropagation()}>
            <div className="ci-confirm-icon">
              <AlertTriangle size={22} />
            </div>
            <div className="ci-confirm-title">Destroy session?</div>
            <div className="ci-confirm-body">
              This will permanently delete all messages and end the secure session. This cannot be undone.
            </div>
            <div className="ci-confirm-btns">
              <button className="ci-confirm-cancel" onClick={() => setShowDestroyConfirm(false)}>
                Cancel
              </button>
              <button className="ci-confirm-ok" onClick={() => window.location.reload()}>
                Destroy
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── File message sub-component ────────────────────────────────────────────────
function FileMessageContent({ m, isOwn, isRevealed, onReveal, onPreview, onBurn }) {
  if (m.fileType?.includes('audio')) {
    return (
      <div>
        <audio
          className="ci-audio"
          src={m.data}
          controls
          playsInline
        />
        {isOwn && (
          <button className="ci-burn-btn" style={{ marginTop:6 }} onClick={onBurn}>
            <X size={9} /> burn
          </button>
        )}
      </div>
    );
  }

  if (m.fileType === 'application/pdf') {
    return (
      <a href={m.data} download={m.fileName} style={{ textDecoration:'none' }}>
        <div className="ci-file-card">
          <div className="ci-file-icon">
            <Download size={16} color="#818cf8" />
          </div>
          <div>
            <div className="ci-file-name">{m.fileName}</div>
            <div className="ci-file-type">PDF</div>
          </div>
        </div>
      </a>
    );
  }

  if (m.fileType?.includes('image')) {
    return (
      <div>
        <div
          style={{ position:'relative', cursor:'pointer', borderRadius:12, overflow:'hidden' }}
          onClick={onPreview}
        >
          {!isRevealed && (
            <div
              style={{
                position:'absolute', inset:0, zIndex:2,
                background:'rgba(8,12,20,0.85)',
                backdropFilter:'blur(20px)',
                display:'flex', flexDirection:'column',
                alignItems:'center', justifyContent:'center',
                gap:8, borderRadius:12,
              }}
              onClick={e => { e.stopPropagation(); onReveal(); }}
            >
              <Eye size={20} color="#475569" />
              <span style={{ fontSize:11, color:'#475569', fontFamily:"'DM Mono',monospace" }}>
                Tap to reveal
              </span>
            </div>
          )}
          <img
            src={m.data} alt={m.fileName}
            style={{
              display:'block', maxWidth:'100%', maxHeight:240,
              borderRadius:12, width:'100%', objectFit:'cover',
              filter: isRevealed ? 'none' : 'blur(20px)',
              transition: 'filter 0.3s',
            }}
            onContextMenu={e => e.preventDefault()}
          />
        </div>
        {isOwn && (
          <button className="ci-burn-btn" style={{ marginTop:6 }} onClick={onBurn}>
            <X size={9} /> burn
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <button className="ci-file-card" onClick={onPreview} style={{ background:'none', border:'none', width:'100%', textAlign:'left', color:'inherit' }}>
        <div className="ci-file-icon">
          <FileText size={16} color="#818cf8" />
        </div>
        <div>
          <div className="ci-file-name">{m.fileName}</div>
          <div className="ci-file-type">
            {m.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}
          </div>
        </div>
      </button>
      {isOwn && (
        <button className="ci-burn-btn" style={{ marginTop:6 }} onClick={onBurn}>
          <X size={9} /> burn
        </button>
      )}
    </div>
  );
}
