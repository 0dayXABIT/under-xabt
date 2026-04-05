import React, { useState, useEffect, useRef, useCallback } from 'react';
import CryptoJS from 'crypto-js';
import { supabase } from './lib/supabase';
import ChatInterface from './components/ChatInterface';
import { Lock, Terminal, Zap } from 'lucide-react';

// ─── ICE servers ───────────────────────────────────────────────────────────────
// Using multiple public STUN servers + a free TURN fallback via metered.ca
// Replace the TURN credentials with your own for production.
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  // Free TURN — swap for your own in production
  {
    urls: 'turn:a.relay.metered.ca:80',
    username: 'open',
    credential: 'open',
  },
  {
    urls: 'turn:a.relay.metered.ca:443',
    username: 'open',
    credential: 'open',
  },
  {
    urls: 'turn:a.relay.metered.ca:443?transport=tcp',
    username: 'open',
    credential: 'open',
  },
];

export default function App() {
  const [user,        setUser]        = useState(null);
  const [roomID,      setRoomID]      = useState(null);
  const [messages,    setMessages]    = useState([]);
  const [peerJoined,  setPeerJoined]  = useState(false);
  const [incomingCall,setIncomingCall]= useState(null);   // holds the raw offer payload
  const [isCallActive,setIsCallActive]= useState(false);
  const [remoteStream,setRemoteStream]= useState(null);

  const channelRef      = useRef(null);
  const pcRef           = useRef(null);    // RTCPeerConnection
  const localStreamRef  = useRef(null);    // local mic stream
  const pendingIce      = useRef([]);      // ICE candidates that arrived before remoteDesc
  const isOfferer       = useRef(false);   // true = we sent the offer
  const myCodename      = useRef('');      // set once on auth, stable ref for callbacks

  // ─── Auth ────────────────────────────────────────────────────────────────────
  const handleAuth = () => {
    const name = document.getElementById('u').value.trim();
    const pass = document.getElementById('p').value.trim();
    if (name && pass) {
      myCodename.current = name;
      setUser({ codename: name, id: crypto.randomUUID() });
    }
  };

  // ─── Room join ───────────────────────────────────────────────────────────────
  const handleJoin = () => {
    const codeWord = document.getElementById('r').value.trim();
    if (codeWord) {
      const hashedRoom = CryptoJS.SHA256(codeWord).toString().substring(0, 12);
      setRoomID(hashedRoom);
    }
  };

  // ─── Signaling send helper ───────────────────────────────────────────────────
  // FIX: tags every message with `from` so we can ignore our own broadcasts.
  // Supabase broadcast with self:true echoes back to sender — we MUST filter.
  const signal = useCallback(async (payload) => {
    if (!channelRef.current) return;
    await channelRef.current.send({
      type: 'broadcast',
      event: 'shout',
      payload: {
        ...payload,
        sender: myCodename.current,
        timestamp: new Date().toISOString(),
        id: crypto.randomUUID(),
      },
    });
  }, []);

  // ─── Drain queued ICE candidates ─────────────────────────────────────────────
  const drainPendingIce = useCallback(async () => {
    if (!pcRef.current || !pcRef.current.remoteDescription) return;
    while (pendingIce.current.length) {
      const c = pendingIce.current.shift();
      try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)); } catch {}
    }
  }, []);

  // ─── Build a fresh RTCPeerConnection ─────────────────────────────────────────
  const buildPC = useCallback(() => {
    // Tear down any old connection first
    if (pcRef.current) {
      pcRef.current.ontrack       = null;
      pcRef.current.onicecandidate= null;
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingIce.current = [];

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Send ICE candidates as they are gathered
    pc.onicecandidate = e => {
      if (e.candidate) signal({ type: 'ice-candidate', candidate: e.candidate.toJSON() });
    };

    // Remote track arrives → expose via state so ChatInterface can play it
    pc.ontrack = e => {
      if (e.streams && e.streams[0]) {
        setRemoteStream(e.streams[0]);
      }
    };

    // Re-negotiate if needed (e.g. tracks added late)
    pc.onnegotiationneeded = async () => {
      // Only the offerer re-negotiates
      if (!isOfferer.current) return;
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        signal({ type: 'call-offer', sdp: pc.localDescription });
      } catch {}
    };

    pc.onconnectionstatechange = () => {
      if (['disconnected','failed','closed'].includes(pc.connectionState)) {
        cleanupCall();
      }
    };

    pcRef.current = pc;
    return pc;
  }, [signal]);

  // ─── Cleanup call state ───────────────────────────────────────────────────────
  const cleanupCall = useCallback(() => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    pendingIce.current = [];
    isOfferer.current  = false;
    setIsCallActive(false);
    setIncomingCall(null);
    setRemoteStream(null);
  }, []);

  // ─── START CALL (offerer path) ────────────────────────────────────────────────
  // FIX: getUserMedia → addTrack → createOffer — in that strict order.
  // The old code called createOffer before getUserMedia resolved on mobile,
  // producing an offer with no audio m-line.
  const onStartCall = useCallback(async () => {
    try {
      // 1. Get mic first — must complete before we touch the PC
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = buildPC();
      isOfferer.current = true;

      // 2. Add tracks — this causes onnegotiationneeded to fire,
      //    but we guard it with isOfferer so it won't loop
      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      // 3. Create offer now that tracks exist
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      signal({ type: 'call-offer', sdp: pc.localDescription });

      setIsCallActive(true);
    } catch (err) {
      console.error('Call start failed:', err);
      cleanupCall();
      alert('Microphone access is required to make a call.');
    }
  }, [buildPC, signal, cleanupCall]);

  // ─── ACCEPT CALL (answerer path) ──────────────────────────────────────────────
  // Called when user taps Accept in ChatInterface.
  // FIX: incomingCall is read from a ref passed in, not a stale closure.
  const onAcceptCall = useCallback(async (offerPayload) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const pc = buildPC();
      isOfferer.current = false;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(offerPayload.sdp));
      await drainPendingIce();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      signal({ type: 'call-answer', sdp: pc.localDescription });

      setIncomingCall(null);
      setIsCallActive(true);
    } catch (err) {
      console.error('Accept call failed:', err);
      cleanupCall();
      alert('Could not connect the call. Please try again.');
    }
  }, [buildPC, signal, drainPendingIce, cleanupCall]);

  // ─── END CALL ─────────────────────────────────────────────────────────────────
  const endCall = useCallback(() => {
    signal({ type: 'call-ended' });
    cleanupCall();
  }, [signal, cleanupCall]);

  // ─── Chat message send ────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (payload) => {
    await signal({ ...payload });
  }, [signal]);

  // ─── Supabase realtime channel ────────────────────────────────────────────────
  useEffect(() => {
    if (!roomID || !user) return;

    const channel = supabase.channel(`room_${roomID}`, {
      config: {
        broadcast: { self: true },   // we still need self:true for presence
        presence: { key: user.codename },
      },
    });

    channel.on('broadcast', { event: 'shout' }, async ({ payload }) => {

      // FIX: ignore our own broadcasts — Supabase echoes them back with self:true
      if (payload.sender === myCodename.current) return;

      const { type } = payload;

      // ── Signaling messages ──────────────────────────────────────────────────
      if (type === 'call-offer') {
        // Store the whole payload so onAcceptCall can use it
        setIncomingCall(payload);
        return;
      }

      if (type === 'call-answer') {
        if (!pcRef.current) return;
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await drainPendingIce();
        } catch (err) { console.error('setRemoteDescription answer failed:', err); }
        return;
      }

      if (type === 'ice-candidate') {
        const candidate = payload.candidate;
        if (!candidate) return;
        if (pcRef.current?.remoteDescription) {
          try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
        } else {
          // Queue until remote description is set
          pendingIce.current.push(candidate);
        }
        return;
      }

      if (type === 'call-ended') {
        cleanupCall();
        return;
      }

      // ── Chat messages ───────────────────────────────────────────────────────
      setMessages(prev => [...prev, payload]);
    });

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      setPeerJoined(Object.keys(state).length > 1);
    });

    channel.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ user: user.codename });
      }
    });

    channelRef.current = channel;

    return () => {
      cleanupCall();
      supabase.removeChannel(channel);
    };
  }, [roomID, user, drainPendingIce, cleanupCall]);

  // ─── Wrap onStartCall so ChatInterface can call it both as initiator
  //     and as the "accept" action — we distinguish via incomingCall state.
  //     ChatInterface calls onStartCall() for both paths; we route internally.
  const handleStartCall = useCallback(async () => {
    if (incomingCall) {
      await onAcceptCall(incomingCall);
    } else {
      await onStartCall();
    }
  }, [incomingCall, onAcceptCall, onStartCall]);

  // ─── Login screen ─────────────────────────────────────────────────────────────
  if (!user) return (
    <div style={{
      minHeight:'100dvh', background:'#050505',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:24, fontFamily:'sans-serif',
    }}>
      <div style={{
        width:'100%', maxWidth:360, padding:48,
        background:'#0f0f0f', border:'1px solid rgba(255,255,255,0.05)',
        borderRadius:40, textAlign:'center', color:'#e6edf3',
      }}>
        <div style={{
          width:72, height:72, borderRadius:'50%', margin:'0 auto 28px',
          background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.2)',
          display:'flex', alignItems:'center', justifyContent:'center',
        }}>
          <Zap size={36} color="#dc2626"/>
        </div>
        <h1 style={{ fontSize:22, fontWeight:900, letterSpacing:'-0.02em', marginBottom:6 }}>UNDERWORLD</h1>
        <p style={{ fontSize:9, color:'#4b5563', letterSpacing:'0.18em', textTransform:'uppercase', marginBottom:36 }}>
          Access Your Private Chats
        </p>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <input id="u" placeholder="Agent Codename" style={inputStyle}/>
          <input id="p" type="password" placeholder="Passkey" style={inputStyle}/>
          <button onClick={handleAuth} style={btnStyle} onKeyDown={e=>e.key==='Enter'&&handleAuth()}>
            Initialize Session
          </button>
        </div>
      </div>
    </div>
  );

  // ─── Room screen ──────────────────────────────────────────────────────────────
  if (!roomID) return (
    <div style={{
      minHeight:'100dvh', background:'#050505',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:24, fontFamily:'sans-serif',
    }}>
      <div style={{
        width:'100%', maxWidth:360, padding:48,
        background:'#0f0f0f', border:'1px solid rgba(255,255,255,0.05)',
        borderRadius:40, textAlign:'center', color:'#e6edf3',
      }}>
        <div style={{
          width:72, height:72, borderRadius:'50%', margin:'0 auto 28px',
          background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.2)',
          display:'flex', alignItems:'center', justifyContent:'center',
        }}>
          <Terminal size={36} color="#dc2626"/>
        </div>
        <h1 style={{ fontSize:16, fontWeight:700, letterSpacing:'0.18em', textTransform:'uppercase', marginBottom:4 }}>
          {user.codename}
        </h1>
        <p style={{ fontSize:9, color:'#4b5563', letterSpacing:'0.18em', textTransform:'uppercase', marginBottom:36 }}>
          Verification Successful
        </p>
        <input id="r" placeholder="Establish Vault Link (CodeWord)" style={inputStyle}/>
        <button onClick={handleJoin} style={{...btnStyle, marginTop:16}}
          onKeyDown={e=>e.key==='Enter'&&handleJoin()}>
          Secure Vault
        </button>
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
      onBurnMessage={(id) => signal({ type: 'burn', burnId: id })}
      onStartCall={handleStartCall}
      incomingCall={incomingCall}
      isCallActive={isCallActive}
      onEndCall={endCall}
      remoteStream={remoteStream}
    />
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const inputStyle = {
  width:'100%', background:'rgba(255,255,255,0.05)',
  border:'1px solid rgba(255,255,255,0.1)',
  padding:'18px 20px', borderRadius:16, outline:'none',
  color:'#fff', fontSize:14,
  fontFamily:'sans-serif',
};

const btnStyle = {
  width:'100%', padding:'18px 0',
  background:'#dc2626', color:'#fff',
  fontWeight:900, borderRadius:16, border:'none',
  cursor:'pointer', fontSize:11,
  letterSpacing:'0.18em', textTransform:'uppercase',
};
