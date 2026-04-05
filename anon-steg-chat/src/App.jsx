import React, { useState, useEffect, useRef, useCallback } from 'react';
import CryptoJS from 'crypto-js';
import { supabase } from './lib/supabase';
import ChatInterface from './components/ChatInterface';
import { Terminal, Zap } from 'lucide-react';

// ─── ICE config — multiple STUN + TURN for mobile NAT traversal ───────────────
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  // Free public TURN — replace with your own for production
  { urls: 'turn:openrelay.metered.ca:80',      username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443',     username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
];

export default function App() {
  const [user,         setUser]         = useState(null);
  const [roomID,       setRoomID]       = useState(null);
  const [messages,     setMessages]     = useState([]);
  const [peerJoined,   setPeerJoined]   = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);

  const channelRef     = useRef(null);
  const pcRef          = useRef(null);
  const localStreamRef = useRef(null);
  const pendingIce     = useRef([]);
  const isOfferer      = useRef(false);
  const makingOffer    = useRef(false);   // guards against double-offer race
  const myCodename     = useRef('');      // stable ref — never goes stale in callbacks

  // ─── Auth ─────────────────────────────────────────────────────────────────────
  const handleAuth = () => {
    const name = document.getElementById('u').value.trim();
    const pass = document.getElementById('p').value.trim();
    if (name && pass) {
      myCodename.current = name;
      setUser({ codename: name, id: crypto.randomUUID() });
    }
  };

  // ─── Room join ────────────────────────────────────────────────────────────────
  const handleJoin = () => {
    const word = document.getElementById('r').value.trim();
    if (word) {
      setRoomID(CryptoJS.SHA256(word).toString().substring(0, 12));
    }
  };

  // ─── Low-level broadcast — NEVER adds to local messages ──────────────────────
  const broadcast = useCallback(async (payload) => {
    if (!channelRef.current) return;
    await channelRef.current.send({
      type: 'broadcast',
      event: 'shout',
      payload: {
        ...payload,
        sender:    myCodename.current,
        timestamp: new Date().toISOString(),
        id:        crypto.randomUUID(),
      },
    });
  }, []);

  // ─── Send a CHAT message — adds to own state immediately, then broadcasts ─────
  // FIX: own messages are added to local state here, NOT in the broadcast handler.
  // The handler filters out own messages to avoid duplicates.
  const sendMessage = useCallback(async (payload) => {
    const full = {
      ...payload,
      sender:    myCodename.current,
      timestamp: new Date().toISOString(),
      id:        payload.id ?? crypto.randomUUID(),
    };
    // Show in own UI immediately
    setMessages(prev => [...prev, full]);
    // Deliver to peer
    await broadcast(full);
  }, [broadcast]);

  // ─── Burn relay ───────────────────────────────────────────────────────────────
  const onBurnMessage = useCallback((id) => {
    broadcast({ type: 'burn', burnId: id });
  }, [broadcast]);

  // ─── ICE drain ───────────────────────────────────────────────────────────────
  const drainPendingIce = useCallback(async () => {
    if (!pcRef.current?.remoteDescription) return;
    while (pendingIce.current.length) {
      const c = pendingIce.current.shift();
      try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)); } catch {}
    }
  }, []);

  // ─── Cleanup ──────────────────────────────────────────────────────────────────
  const cleanupCall = useCallback(() => {
    makingOffer.current  = false;
    isOfferer.current    = false;
    pendingIce.current   = [];
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    setIsCallActive(false);
    setIncomingCall(null);
    setRemoteStream(null);
  }, []);

  // ─── Build RTCPeerConnection ──────────────────────────────────────────────────
  const buildPC = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.ontrack        = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      // DO NOT set onnegotiationneeded to null — it was never assigned yet
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingIce.current = [];

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    pc.onicecandidate = e => {
      if (e.candidate) broadcast({ type: 'ice-candidate', candidate: e.candidate.toJSON() });
    };

    pc.ontrack = e => {
      if (e.streams?.[0]) setRemoteStream(e.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        cleanupCall();
      }
    };

    // onnegotiationneeded is intentionally NOT set here.
    // We manage offer creation manually to avoid the race with addTrack.

    pcRef.current = pc;
    return pc;
  }, [broadcast, cleanupCall]);

  // ─── OFFERER: initiate a call ─────────────────────────────────────────────────
  // Strict order: getUserMedia → buildPC → addTrack → createOffer → setLocal → send
  // onnegotiationneeded is never set so addTrack cannot trigger a double-offer.
  const onStartCall = useCallback(async () => {
    try {
      makingOffer.current = true;
      isOfferer.current   = true;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = buildPC();
      stream.getTracks().forEach(t => pc.addTrack(t, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await broadcast({ type: 'call-offer', sdp: pc.localDescription.toJSON() });

      setIsCallActive(true);
    } catch (err) {
      console.error('onStartCall error:', err);
      cleanupCall();
      alert('Microphone access is required to make a call.');
    } finally {
      makingOffer.current = false;
    }
  }, [buildPC, broadcast, cleanupCall]);

  // ─── ANSWERER: accept an incoming call ────────────────────────────────────────
  const onAcceptCall = useCallback(async (offerPayload) => {
    try {
      isOfferer.current = false;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = buildPC();
      stream.getTracks().forEach(t => pc.addTrack(t, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(offerPayload.sdp));
      await drainPendingIce();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await broadcast({ type: 'call-answer', sdp: pc.localDescription.toJSON() });

      setIncomingCall(null);
      setIsCallActive(true);
    } catch (err) {
      console.error('onAcceptCall error:', err);
      cleanupCall();
      alert('Could not connect the call. Please try again.');
    }
  }, [buildPC, broadcast, drainPendingIce, cleanupCall]);

  // ─── End call ─────────────────────────────────────────────────────────────────
  const endCall = useCallback(() => {
    broadcast({ type: 'call-ended' });
    cleanupCall();
  }, [broadcast, cleanupCall]);

  // ─── handleStartCall — routes Accept vs Initiate from ChatInterface ───────────
  const incomingCallRef = useRef(null);
  incomingCallRef.current = incomingCall; // always current, no stale closure

  const handleStartCall = useCallback(async () => {
    const offer = incomingCallRef.current;
    if (offer) {
      await onAcceptCall(offer);
    } else {
      await onStartCall();
    }
  }, [onAcceptCall, onStartCall]);

  // ─── Supabase realtime ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!roomID || !user) return;

    const channel = supabase.channel(`room_${roomID}`, {
      config: {
        // self: false — we handle own messages locally in sendMessage above.
        // This prevents Supabase from echoing our own messages back.
        broadcast: { self: false },
        presence:  { key: user.codename },
      },
    });

    channel.on('broadcast', { event: 'shout' }, async ({ payload }) => {
      // Defensive: still ignore own sender in case Supabase echoes anyway
      if (payload.sender === myCodename.current) return;

      const { type } = payload;

      // ── WebRTC signaling ────────────────────────────────────────────────────
      if (type === 'call-offer') {
        setIncomingCall(payload);
        return;
      }

      if (type === 'call-answer') {
        if (!pcRef.current) return;
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await drainPendingIce();
        } catch (e) { console.error('setRemoteDesc (answer):', e); }
        return;
      }

      if (type === 'ice-candidate') {
        if (!payload.candidate) return;
        if (pcRef.current?.remoteDescription) {
          try { await pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
        } else {
          pendingIce.current.push(payload.candidate);
        }
        return;
      }

      if (type === 'call-ended') {
        cleanupCall();
        return;
      }

      // ── Burn signal ─────────────────────────────────────────────────────────
      if (type === 'burn') {
        // Mark the message burned in local state
        setMessages(prev =>
          prev.map(m => m.id === payload.burnId ? { ...m, burned: true } : m)
        );
        return;
      }

      // ── Regular chat message from peer ──────────────────────────────────────
      setMessages(prev => [...prev, payload]);
    });

    channel.on('presence', { event: 'sync' }, () => {
      setPeerJoined(Object.keys(channel.presenceState()).length > 1);
    });

    channel.subscribe(async status => {
      if (status === 'SUBSCRIBED') await channel.track({ user: user.codename });
    });

    channelRef.current = channel;

    return () => {
      cleanupCall();
      supabase.removeChannel(channel);
    };
  }, [roomID, user, drainPendingIce, cleanupCall]);

  // ─── Login screen ─────────────────────────────────────────────────────────────
  if (!user) return (
    <div style={screenWrap}>
      <div style={card}>
        <div style={iconRing}><Zap size={36} color="#dc2626"/></div>
        <h1 style={heading}>UNDERWORLD</h1>
        <p style={sub}>Access Your Private Chats</p>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <input id="u" placeholder="Agent Codename" style={inp}
            onKeyDown={e => e.key === 'Enter' && document.getElementById('p').focus()}/>
          <input id="p" type="password" placeholder="Passkey" style={inp}
            onKeyDown={e => e.key === 'Enter' && handleAuth()}/>
          <button onClick={handleAuth} style={btn}>Initialize Session</button>
        </div>
      </div>
    </div>
  );

  // ─── Room screen ──────────────────────────────────────────────────────────────
  if (!roomID) return (
    <div style={screenWrap}>
      <div style={card}>
        <div style={iconRing}><Terminal size={36} color="#dc2626"/></div>
        <h1 style={{ ...heading, fontSize:16, letterSpacing:'0.18em' }}>{user.codename}</h1>
        <p style={sub}>Verification Successful</p>
        <input id="r" placeholder="Vault Codeword" style={inp}
          onKeyDown={e => e.key === 'Enter' && handleJoin()}/>
        <button onClick={handleJoin} style={{ ...btn, marginTop:16 }}>Secure Vault</button>
      </div>
    </div>
  );

  // ─── Chat screen ──────────────────────────────────────────────────────────────
  return (
    <ChatInterface
      user={user}
      messages={messages}
      peerJoined={peerJoined}
      onSendMessage={sendMessage}
      onBurnMessage={onBurnMessage}
      onStartCall={handleStartCall}
      incomingCall={incomingCall}
      isCallActive={isCallActive}
      onEndCall={endCall}
      remoteStream={remoteStream}
    />
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const screenWrap = {
  minHeight:'100dvh', background:'#050505',
  display:'flex', alignItems:'center', justifyContent:'center',
  padding:24, fontFamily:'sans-serif',
};
const card = {
  width:'100%', maxWidth:360, padding:48,
  background:'#0f0f0f', border:'1px solid rgba(255,255,255,0.05)',
  borderRadius:40, textAlign:'center', color:'#e6edf3',
};
const iconRing = {
  width:72, height:72, borderRadius:'50%', margin:'0 auto 28px',
  background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.2)',
  display:'flex', alignItems:'center', justifyContent:'center',
};
const heading = {
  fontSize:22, fontWeight:900, letterSpacing:'-0.02em', marginBottom:6,
};
const sub = {
  fontSize:9, color:'#4b5563', letterSpacing:'0.18em',
  textTransform:'uppercase', marginBottom:36,
};
const inp = {
  width:'100%', background:'rgba(255,255,255,0.05)',
  border:'1px solid rgba(255,255,255,0.1)',
  padding:'18px 20px', borderRadius:16, outline:'none',
  color:'#fff', fontSize:14, fontFamily:'sans-serif',
  WebkitAppearance:'none',
};
const btn = {
  width:'100%', padding:'18px 0', background:'#dc2626', color:'#fff',
  fontWeight:900, borderRadius:16, border:'none', cursor:'pointer',
  fontSize:11, letterSpacing:'0.18em', textTransform:'uppercase',
};
