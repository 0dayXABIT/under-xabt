// import React, { useState, useRef, useEffect, useCallback } from 'react';
// import {
//   Send, Paperclip, FileText, Trash2, Mic, X,
//   ShieldCheck, Eye, AlertTriangle, Flame
// } from 'lucide-react';

// (function injectGlobals() {
//   if (typeof document === 'undefined') return;
//   if (!document.querySelector('meta[name="viewport"]')) {
//     const m = document.createElement('meta');
//     m.name = 'viewport';
//     m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
//     document.head.appendChild(m);
//   }
//   const id = '__ci_global_style__';
//   if (!document.getElementById(id)) {
//     const s = document.createElement('style');
//     s.id = id;
//     s.textContent = `
//       html, body { height: 100%; margin: 0; padding: 0; background: #060a12; }
//       #root, [data-reactroot] { height: 100%; display: flex; flex-direction: column; }
//     `;
//     document.head.appendChild(s);
//   }
// })();

// function generateAvatar(seed) {
//   const palettes = [
//     ['#6366f1', '#818cf8'], ['#8b5cf6', '#a78bfa'], ['#ec4899', '#f472b6'],
//     ['#f59e0b', '#fbbf24'], ['#10b981', '#34d399'], ['#06b6d4', '#22d3ee'],
//     ['#ef4444', '#f87171'], ['#64748b', '#94a3b8'],
//   ];
//   return palettes[seed ? seed.charCodeAt(0) % palettes.length : 0];
// }

// function Avatar({ codename, size = 32, isOwn = false }) {
//   const [c1, c2] = generateAvatar(codename);
//   return (
//     <div style={{
//       width: size, height: size, borderRadius: '50%',
//       background: `linear-gradient(135deg,${c1},${c2})`,
//       display: 'flex', alignItems: 'center', justifyContent: 'center',
//       fontSize: Math.floor(size * 0.34), fontWeight: 700, color: '#fff',
//       letterSpacing: '-0.01em', flexShrink: 0,
//       fontFamily: "'DM Mono',monospace",
//       boxShadow: isOwn ? `0 0 0 2px #060a12,0 0 0 3.5px ${c1}66` : '0 1px 4px rgba(0,0,0,0.4)',
//     }}>
//       {codename ? codename.slice(0, 2).toUpperCase() : '??'}
//     </div>
//   );
// }

// function WaveformIcon() {
//   return (
//     <span style={{ display: 'flex', alignItems: 'center', gap: 2, height: 16 }}>
//       {[1, 3, 2, 4, 2, 3, 1].map((h, i) => (
//         <span key={i} style={{
//           display: 'block', width: 2, borderRadius: 2, background: '#ef4444',
//           height: `${h * 3}px`,
//           animation: `ciWave .8s ease-in-out ${i * .1}s infinite alternate`,
//         }} />
//       ))}
//     </span>
//   );
// }

// export default function ChatInterface({
//   user, messages = [], peerJoined,
//   onSendMessage, onBurnMessage,
// }) {
//   const [inputText, setInputText] = useState('');
//   const [isRecording, setIsRecording] = useState(false);
//   const [burnedIds, setBurnedIds] = useState(() => new Set());
//   const [previewFile, setPreviewFile] = useState(null);
//   const [showDestroy, setShowDestroy] = useState(false);
//   const [revealedIds, setRevealedIds] = useState(() => new Set());
//   const [systemMessages, setSystemMessages] = useState([]);

//   const mediaRecorder = useRef(null);
//   const audioChunks = useRef([]);
//   const recordingStream = useRef(null);
//   const fileInputRef = useRef();
//   const messagesEndRef = useRef();
//   const inputRef = useRef();

//   // Peer Joined Notification Logic
//   useEffect(() => {
//     if (peerJoined) {
//       const joinMsg = {
//         id: 'system-' + Date.now(),
//         type: 'system',
//         content: `Peer has joined the Underworld.`,
//         timestamp: new Date().toISOString()
//       };
//       setSystemMessages(prev => [...prev, joinMsg]);
//     }
//   }, [peerJoined]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
//   }, [messages, systemMessages]);

//   useEffect(() => {
//     messages.forEach(m => {
//       if (m.burned) setBurnedIds(prev => prev.has(m.id) ? prev : new Set(prev).add(m.id));
//     });
//   }, [messages]);

//   const burnMessage = useCallback((id) => {
//     setBurnedIds(prev => new Set(prev).add(id));
//     setPreviewFile(null);
//     onBurnMessage?.(id);
//   }, [onBurnMessage]);

//   const revealAndBurnLater = useCallback((id) => {
//     setRevealedIds(prev => new Set(prev).add(id));
//     setTimeout(() => burnMessage(id), 10_000);
//   }, [burnMessage]);

//   const ALLOWED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf',
//     'text/plain', 'text/csv', 'text/markdown', 'audio/webm', 'audio/ogg', 'audio/mp4'];

//   const handleFile = e => {
//     const f = e.target.files?.[0];
//     if (!f) return;
//     if (f.size > 10 * 1024 * 1024) { alert('Max 10 MB.'); return; }
//     const r = new FileReader();
//     r.onload = ev => onSendMessage({
//       type: 'file', fileType: ALLOWED.includes(f.type) ? f.type : 'text/plain',
//       fileName: ALLOWED.includes(f.type) ? f.name : f.name + '.txt',
//       data: ev.target.result, id: crypto.randomUUID(),
//     });
//     r.readAsDataURL(f);
//     e.target.value = null;
//   };

//   const startRecording = async e => {
//     e.preventDefault();
//     if (mediaRecorder.current?.state === 'recording') return;
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
//       recordingStream.current = stream;
//       const mr = new MediaRecorder(stream);
//       mediaRecorder.current = mr;
//       audioChunks.current = [];
//       mr.ondataavailable = ev => audioChunks.current.push(ev.data);
//       mr.onstop = () => {
//         const r = new FileReader();
//         r.onloadend = () => onSendMessage({
//           type: 'file', fileType: 'audio/webm', fileName: 'Voice note',
//           data: r.result, id: crypto.randomUUID(),
//         });
//         r.readAsDataURL(new Blob(audioChunks.current, { type: 'audio/webm' }));
//         recordingStream.current?.getTracks().forEach(t => t.stop());
//       };
//       mr.start(); setIsRecording(true);
//     } catch { alert('Microphone access required.'); }
//   };

//   const stopRecording = e => {
//     e.preventDefault();
//     if (mediaRecorder.current?.state === 'recording') mediaRecorder.current.stop();
//     setIsRecording(false);
//   };

//   const sendText = () => {
//     const t = inputText.trim();
//     if (!t) return;
//     onSendMessage({ content: t, type: 'text', id: crypto.randomUUID() });
//     setInputText('');
//     if (inputRef.current) inputRef.current.style.height = 'auto';
//   };

//   const handleKeyDown = e => {
//     if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
//   };

//   const fmt = iso => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
//   const isSafeText = d => { try { atob(d.split(',')[1]); return true; } catch { return false; } };

//   const openPreview = m => {
//     setPreviewFile({ ...m });
//     if (m.sender !== user?.codename) burnMessage(m.id);
//   };

//   // Combine regular and system messages for display
//   const allMessages = [...messages, ...systemMessages].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

//   return (
//     <>
//       <style>{`
//         @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
//         *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
//         .ci-root { position: fixed; inset: 0; display: flex; flex-direction: column; background: #060a12; font-family: 'DM Sans', sans-serif; color: #e2e8f0; overflow: hidden; background-image: linear-gradient(rgba(99,102,241,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.025) 1px, transparent 1px); background-size: 44px 44px; }
//         .ci-header { flex-shrink: 0; width: 100%; background: rgba(6,10,18,0.98); border-bottom: 1px solid rgba(255,255,255,0.07); padding-top: env(safe-area-inset-top, 0px); padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px); z-index: 10; }
//         .ci-header-row { display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 14px; gap: 8px; width: 100%; }
//         .ci-header-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; overflow: hidden; }
//         .ci-logo { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; background: linear-gradient(135deg,#4f46e5,#7c3aed); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 14px rgba(99,102,241,0.45); }
//         .ci-title-block { min-width: 0; }
//         .ci-title { font-family: 'DM Mono', monospace; font-size: 14px; font-weight: 500; letter-spacing: 0.2em; white-space: nowrap; color: #c4b5fd; text-shadow: 0 0 6px rgba(167,139,250,0.95); animation: ciGlow 3s ease-in-out infinite alternate; }
//         @keyframes ciGlow { from { text-shadow: 0 0 4px rgba(167,139,250,0.8); } to { text-shadow: 0 0 8px rgba(196,181,253,1); } }
//         .ci-subtitle { font-size: 10px; color: #334155; font-family: 'DM Mono', monospace; letter-spacing: 0.05em; display: flex; align-items: center; gap: 5px; white-space: nowrap; margin-top: 2px; }
//         .ci-dot { width: 5px; height: 5px; border-radius: 50%; background: #1e293b; flex-shrink: 0; transition: background .4s; }
//         .ci-dot.live { background:#10b981; animation:ciPulse 2s ease-in-out infinite; }
//         @keyframes ciPulse { 0%,100%{opacity:1} 50%{opacity:.45} }
//         .ci-header-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
//         .ci-anon { display: inline-flex; align-items: center; gap: 4px; background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.22); border-radius: 20px; padding: 3px 8px 3px 6px; font-size: 10px; color: #818cf8; font-family: 'DM Mono',monospace; letter-spacing: .04em; max-width: 90px; overflow: hidden; text-overflow: ellipsis; }
//         .ci-hbtn { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; transition: all .14s; -webkit-tap-highlight-color: transparent; }
//         .ci-hbtn.danger:hover { color:#f87171; border-color:rgba(239,68,68,0.25); background:rgba(239,68,68,0.1); }
//         .ci-messages { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; padding: 14px 12px 8px; overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch; padding-bottom: max(8px, env(safe-area-inset-bottom, 8px)); }
//         .ci-messages::-webkit-scrollbar { width: 2px; }
//         .ci-messages::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.07); border-radius:2px; }
//         .ci-sep { display:flex; align-items:center; gap:10px; margin:10px 0 14px; }
//         .ci-sep-line { flex:1; height:1px; background:rgba(255,255,255,0.05); }
//         .ci-sep-txt { font-size:9px; color:#1e293b; font-family:'DM Mono',monospace; letter-spacing:.1em; white-space:nowrap; }
//         .ci-peer-bar { display:flex; align-items:center; gap:7px; padding:7px 12px; margin-bottom:12px; background:rgba(16,185,129,0.05); border:1px solid rgba(16,185,129,0.1); border-radius:10px; font-size:11px; color:#34d399; font-family:'DM Mono',monospace; flex-shrink:0; }
//         .ci-system-msg { align-self: center; font-size: 10px; color: #475569; font-family: 'DM Mono', monospace; background: rgba(255,255,255,0.03); padding: 4px 12px; border-radius: 12px; margin: 8px 0; }
//         .ci-group { display:flex; flex-direction:column; margin-bottom:12px; }
//         .ci-name { font-size:10px; color:#334155; font-family:'DM Mono',monospace; margin-bottom:4px; margin-left:40px; }
//         .ci-name.own { text-align:right; margin-left:0; margin-right:40px; }
//         .ci-row { display:flex; align-items:flex-end; gap:8px; }
//         .ci-row.own { flex-direction:row-reverse; }
//         .ci-av-slot { width:32px; flex-shrink:0; display:flex; align-items:flex-end; }
//         .ci-bubble { max-width: min(76%, 420px); padding:10px 13px; border-radius:18px; word-break:break-word; animation:ciBubble .18s ease-out; }
//         @keyframes ciBubble { from{opacity:0;transform:translateY(5px) scale(.98)} to{opacity:1;transform:translateY(0) scale(1)} }
//         .ci-bubble.theirs { background:#131c2e; border:1px solid rgba(255,255,255,0.07); border-bottom-left-radius:4px; color:#cbd5e1; }
//         .ci-bubble.own { background:linear-gradient(135deg,#4338ca,#5b21b6); border-bottom-right-radius:4px; color:#ede9fe; box-shadow:0 2px 12px rgba(79,70,229,0.22); }
//         .ci-bubble.burned { background:rgba(10,14,24,0.5); border:1px dashed rgba(255,255,255,0.06); opacity:.45; }
//         .ci-btext { font-size:14px; line-height:1.55; }
//         .ci-bmeta { display:flex; align-items:center; gap:6px; margin-top:5px; flex-wrap:wrap; }
//         .ci-btime { font-size:10px; opacity:.4; font-family:'DM Mono',monospace; }
//         .ci-burnbtn { display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:5px; font-size:10px; font-family:'DM Mono',monospace; cursor:pointer; border:none; background:rgba(239,68,68,0.1); color:#f87171; transition:all .12s; }
//         .ci-burned-lbl { display:flex; align-items:center; gap:5px; font-size:11px; color:#1e3a5f; font-family:'DM Mono',monospace; font-style:italic; }
//         .ci-fcard { display:flex; align-items:center; gap:10px; padding:9px 11px; background:rgba(0,0,0,0.18); border-radius:12px; transition:background .12s; min-width:170px; border:none; color:inherit; text-align:left; width:100%; cursor:default; }
//         .ci-ficon { width:34px; height:34px; border-radius:8px; flex-shrink:0; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.08); }
//         .ci-fname { font-size:12px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:150px; }
//         .ci-ftype { font-size:9px; opacity:.45; font-family:'DM Mono',monospace; text-transform:uppercase; margin-top:1px; }
//         audio.ci-aud { width:100%; min-width:170px; max-width:240px; height:34px; border-radius:17px; filter:invert(1) hue-rotate(180deg) brightness(.85) saturate(1.4); outline:none; display:block; }
//         .ci-reveal-wrap { position:relative; cursor:pointer; border-radius:12px; overflow:hidden; }
//         .ci-reveal-mask { position:absolute; inset:0; z-index:2; background:rgba(6,10,18,0.82); backdrop-filter:blur(18px); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; border-radius:12px; }
//         .ci-reveal-txt { font-size:10px; color:#475569; font-family:'DM Mono',monospace; }
//         .ci-footer { flex-shrink: 0; background: rgba(6,10,18,0.98); border-top: 1px solid rgba(255,255,255,0.06); padding: 10px 12px; padding-bottom: max(10px, env(safe-area-inset-bottom, 10px)); }
//         .ci-input-row { display:flex; align-items:flex-end; gap:8px; }
//         .ci-input-wrap { flex:1; background:#0d1625; border:1px solid rgba(255,255,255,0.07); border-radius:16px; display:flex; align-items:flex-end; padding:4px 6px 4px 12px; min-height:46px; }
//         .ci-textarea { flex:1; background:transparent; border:none; outline:none; color:#e2e8f0; font-size:14px; line-height:1.5; resize:none; max-height:110px; padding:5px 0; align-self:center; caret-color:#818cf8; }
//         .ci-iact { width:34px; height:34px; flex-shrink:0; border-radius:9px; background:transparent; border:none; cursor:pointer; color:#253a55; display:flex; align-items:center; justify-content:center; }
//         .ci-iact.rec { color:#ef4444; background:rgba(239,68,68,0.1); animation:ciRecPulse 1s ease-in-out infinite; }
//         .ci-send { width:46px; height:46px; flex-shrink:0; border-radius:13px; background:linear-gradient(135deg,#4338ca,#5b21b6); border:none; cursor:pointer; color:#fff; display:flex; align-items:center; justify-content:center; box-shadow:0 3px 10px rgba(79,70,229,0.35); }
//         .ci-modal-bd { position:fixed; inset:0; z-index:500; background:rgba(3,6,12,0.96); backdrop-filter:blur(28px); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:16px; animation:ciFade .15s ease; }
//         .ci-preview-box { width:100%; max-width:min(90vw,600px); background:#0c1422; border:1px solid rgba(255,255,255,0.08); border-radius:18px; overflow:hidden; }
//         .ci-preview-body { padding:14px; max-height:55vh; overflow-y:auto; }
//         .ci-preview-foot { padding:0 14px 14px; display:flex; flex-direction:column; gap:8px; }
//         .ci-burn-big { display:flex; align-items:center; justify-content:center; gap:7px; padding:11px; border-radius:11px; cursor:pointer; background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.18); color:#f87171; font-size:11px; font-family:'DM Mono',monospace; transition:all .12s; }
//         .ci-confirm-bd { position:fixed; inset:0; z-index:700; background:rgba(3,6,12,0.92); backdrop-filter:blur(18px); display:flex; align-items:center; justify-content:center; padding:24px; }
//         .ci-confirm-card { background:#0c1422; border:1px solid rgba(239,68,68,0.18); border-radius:20px; padding:26px 22px; max-width:310px; width:100%; text-align:center; }
//         @keyframes ciWave { from{transform:scaleY(.35)} to{transform:scaleY(1)} }
//         @keyframes ciFade { from{opacity:0} to{opacity:1} }
//       `}</style>

//       <div className="ci-root">
//         <header className="ci-header">
//           <div className="ci-header-row">
//             <div className="ci-header-left">
//               <div className="ci-logo"><ShieldCheck size={17} color="#fff" strokeWidth={2} /></div>
//               <div className="ci-title-block">
//                 <div className="ci-title">UNDERWORLD</div>
//                 <div className="ci-subtitle">
//                   <span className={`ci-dot${peerJoined ? ' live' : ''}`} />
//                   {peerJoined ? 'Peer connected · E2E' : 'Awaiting peer…'}
//                 </div>
//               </div>
//             </div>
//             <div className="ci-header-right">
//               {user?.codename && <div className="ci-anon"><ShieldCheck size={10} />&nbsp;{user.codename}</div>}
//               <button className="ci-hbtn danger" onClick={() => setShowDestroy(true)} title="Destroy session">
//                 <Trash2 size={15} />
//               </button>
//             </div>
//           </div>
//         </header>

//         <main className="ci-messages">
//           {peerJoined && <div className="ci-peer-bar"><ShieldCheck size={12} /> Session secured · ephemeral messages</div>}
//           {allMessages.length === 0 && (
//             <div className="ci-empty">
//               <div className="ci-empty-ring"><ShieldCheck size={22} /></div>
//               <div className="ci-empty-txt">No messages yet</div>
//             </div>
//           )}
//           {allMessages.map((m, i) => {
//             if (m.type === 'system') return <div key={m.id} className="ci-system-msg">{m.content}</div>;
//             const isOwn = m.sender === user?.codename;
//             const isBurned = burnedIds.has(m.id);
//             const isRevealed = revealedIds.has(m.id);
//             const showHead = i === 0 || allMessages[i - 1]?.sender !== m.sender;
//             return (
//               <div key={m.id || i} className="ci-group">
//                 {showHead && <div className={`ci-name${isOwn ? ' own' : ''}`}>{m.sender}</div>}
//                 <div className={`ci-row${isOwn ? ' own' : ''}`}>
//                   <div className="ci-av-slot">{!isOwn && showHead && <Avatar codename={m.sender} size={32} />}</div>
//                   <div className={`ci-bubble ${isOwn ? 'own' : 'theirs'}${isBurned ? ' burned' : ''}`}>
//                     {isBurned ? (
//                       <div className="ci-burned-lbl"><Flame size={11} /> Destroyed</div>
//                     ) : m.type === 'file' ? (
//                       <FileBubble m={m} isOwn={isOwn} isRevealed={isRevealed} 
//                         onOpen={() => openPreview(m)} 
//                         onReveal={() => revealAndBurnLater(m.id)} 
//                         onBurn={() => burnMessage(m.id)} />
//                     ) : (
//                       <>
//                         <div className="ci-btext">{m.content}</div>
//                         <div className="ci-bmeta">
//                           <span className="ci-btime">{fmt(m.timestamp)}</span>
//                           <button className="ci-burnbtn" onClick={() => burnMessage(m.id)}><Flame size={9} /> burn</button>
//                         </div>
//                       </>
//                     )}
//                   </div>
//                   <div className="ci-av-slot" style={{ justifyContent: 'flex-end' }}>{isOwn && showHead && <Avatar codename={m.sender} size={32} isOwn />}</div>
//                 </div>
//               </div>
//             );
//           })}
//           <div ref={messagesEndRef} style={{ height: 1 }} />
//         </main>

//         <footer className="ci-footer">
//           <input type="file" ref={fileInputRef} hidden onChange={handleFile} />
//           <div className="ci-input-row">
//             <div className="ci-input-wrap">
//               <button className="ci-iact" type="button" onClick={() => fileInputRef.current?.click()} title="Attach"><Paperclip size={16} /></button>
//               <textarea ref={inputRef} className="ci-textarea" placeholder="Send a message…" value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={handleKeyDown} rows={1} />
//               <button className={`ci-iact${isRecording ? ' rec' : ''}`} type="button" onPointerDown={startRecording} onPointerUp={stopRecording} onPointerLeave={stopRecording} title="Hold to record">
//                 {isRecording ? <WaveformIcon /> : <Mic size={16} />}
//               </button>
//             </div>
//             <button className="ci-send" type="button" onClick={sendText} disabled={!inputText.trim()} title="Send"><Send size={17} /></button>
//           </div>
//         </footer>
//       </div>

//       {previewFile && (
//         <div className="ci-modal-bd" onClick={() => setPreviewFile(null)}>
//           <button className="ci-modal-close" onClick={() => setPreviewFile(null)}><X size={17} /></button>
//           <div className="ci-preview-box" onClick={e => e.stopPropagation()}>
//             <div className="ci-preview-body">
//               {previewFile.fileType?.includes('image') && <img src={previewFile.data} alt="preview" style={{ maxWidth: '100%', borderRadius: 9 }} onContextMenu={e => e.preventDefault()} />}
//               {previewFile.fileType === 'text/plain' && isSafeText(previewFile.data) && <pre style={{ color: '#64748b', fontSize: 11, whiteSpace: 'pre-wrap' }}>{atob(previewFile.data.split(',')[1])}</pre>}
//             </div>
//             <div className="ci-preview-foot">
//               <button className="ci-burn-big" onClick={() => burnMessage(previewFile.id)}><Flame size={12} /> Destroy permanently</button>
//             </div>
//           </div>
//         </div>
//       )}

//       {showDestroy && (
//         <div className="ci-confirm-bd" onClick={() => setShowDestroy(false)}>
//           <div className="ci-confirm-card" onClick={e => e.stopPropagation()}>
//             <div className="ci-confirm-ic"><AlertTriangle size={20} /></div>
//             <div className="ci-confirm-ttl">Destroy session?</div>
//             <div className="ci-confirm-body">All messages will be permanently deleted.</div>
//             <div className="ci-confirm-row">
//               <button className="ci-confirm-cancel" onClick={() => setShowDestroy(false)}>Cancel</button>
//               <button className="ci-confirm-ok" onClick={() => window.location.reload()}>Destroy</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }

// function FileBubble({ m, isOwn, isRevealed, onOpen, onReveal, onBurn }) {
//   // Voice Note Auto-Destruct Logic
//   const handleAudioEnd = () => {
//     setTimeout(() => {
//       onBurn(m.id);
//     }, 5000); // 5 Seconds countdown
//   };

//   if (m.fileType?.includes('audio')) return (
//     <div>
//       <audio className="ci-aud" src={m.data} controls playsInline onEnded={handleAudioEnd} controlsList="nodownload" onContextMenu={e => e.preventDefault()} />
//       <div style={{ marginTop: 6 }}><button className="ci-burnbtn" onClick={onBurn}><Flame size={9} /> burn</button></div>
//     </div>
//   );

//   return (
//     <div>
//       <div className="ci-fcard">
//         <div className="ci-ficon"><FileText size={15} color="#818cf8" /></div>
//         <div>
//           <div className="ci-fname">{m.fileName}</div>
//           <div className="ci-ftype">{m.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}</div>
//         </div>
//       </div>
//       <div style={{ marginTop: 6 }}><button className="ci-burnbtn" onClick={onBurn}><Flame size={9} /> burn</button></div>
//     </div>
//   );
// }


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
