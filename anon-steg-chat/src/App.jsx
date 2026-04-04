import React, { useState, useEffect, useRef } from 'react';
import CryptoJS from 'crypto-js';
import { supabase } from './lib/supabase';
import ChatInterface from './components/ChatInterface';
import { Skull, Lock, Terminal, Zap } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(null);
  const [roomID, setRoomID] = useState(null);
  const [messages, setMessages] = useState([]);
  const [peerJoined, setPeerJoined] = useState(false);
  const channelRef = useRef(null);

  const [incomingCall, setIncomingCall] = useState(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const localStream = useRef(null);
  const peerConnection = useRef(null);

  const handleAuth = () => {
    const name = document.getElementById('u').value;
    const password = document.getElementById('p').value;
    if(name && password) {
      setUser({ codename: name, id: Math.random().toString(36).substr(2, 9) });
    }
  };

  const handleJoin = () => {
    const codeWord = document.getElementById('r').value;
    if(codeWord) {
      const hashedRoom = CryptoJS.SHA256(codeWord).toString().substring(0, 12);
      setRoomID(hashedRoom);
    }
  };

  const sendMessage = async (payload) => {
    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'shout',
        payload: { 
          ...payload, 
          sender: user.codename, 
          timestamp: new Date().toLocaleTimeString(),
          id: Math.random().toString(36).substr(2, 9) 
        }
      });
    }
  };

  const onStartCall = async () => {
    try {
      localStream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      peerConnection.current = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      
      peerConnection.current.onicecandidate = (e) => e.candidate && sendMessage({ type: 'ice-candidate', candidate: e.candidate });
      peerConnection.current.ontrack = (e) => {
        const audio = new Audio();
        audio.srcObject = e.streams[0];
        audio.play().catch(console.error);
      };

      localStream.current.getTracks().forEach(track => peerConnection.current.addTrack(track, localStream.current));

      if (incomingCall) {
        await peerConnection.current.setRemoteDescription(new RTCSessionDescription(incomingCall.sdp));
        const answer = await peerConnection.current.createAnswer();
        await peerConnection.current.setLocalDescription(answer);
        sendMessage({ type: 'call-answer', sdp: answer });
        setIncomingCall(null);
      } else {
        const offer = await peerConnection.current.createOffer();
        await peerConnection.current.setLocalDescription(offer);
        sendMessage({ type: 'call-offer', sdp: offer });
      }
      setIsCallActive(true);
    } catch (err) { alert("Mic Access Denied"); }
  };

  const endCall = () => {
    if (peerConnection.current) peerConnection.current.close();
    if (localStream.current) localStream.current.getTracks().forEach(t => t.stop());
    setIsCallActive(false);
    setIncomingCall(null);
    sendMessage({ type: 'call-ended' });
  };

  useEffect(() => {
    if (!roomID || !user) return;
    const channel = supabase.channel(`room_${roomID}`, {
      config: { broadcast: { self: true }, presence: { key: user.codename } },
    });

    channel.on('broadcast', { event: 'shout' }, async ({ payload }) => {
      if (payload.type === 'call-offer') setIncomingCall(payload);
      else if (payload.type === 'call-answer') peerConnection.current?.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      else if (payload.type === 'ice-candidate') peerConnection.current?.addIceCandidate(new RTCIceCandidate(payload.candidate));
      else if (payload.type === 'call-ended') { setIsCallActive(false); setIncomingCall(null); peerConnection.current?.close(); }
      else setMessages((prev) => [...prev, payload]);
    });

    channel.on('presence', { event: 'sync' }, () => setPeerJoined(Object.keys(channel.presenceState()).length > 1));
    channel.subscribe(async (s) => s === 'SUBSCRIBED' && await channel.track({ user: user.codename }));
    channelRef.current = channel;
    return () => supabase.removeChannel(channel);
  }, [roomID, user]);

  if (!user) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 text-[#e6edf3] font-sans">
      <div className="w-full max-w-sm p-12 bg-[#0f0f0f] border border-white/5 rounded-[40px] shadow-2xl text-center">
        <div className="w-20 h-20 bg-red-600/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-red-600/20">
          <Zap size={40} className="text-red-600" />
        </div>
        <h1 className="text-2xl font-black tracking-tighter text-white mb-2">UNDERWORLD</h1>
        <p className="text-[9px] text-gray-600 tracking-[0.2em] font-bold uppercase mb-10">Access Your Private Chats</p>
        <div className="space-y-4">
          <input id="u" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-red-600/30 text-white text-sm placeholder:text-gray-700" placeholder="Agent Codename" />
          <input id="p" type="password" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-red-600/30 text-white text-sm placeholder:text-gray-700" placeholder="Passkey" />
          <button onClick={handleAuth} className="w-full py-5 bg-red-600 text-white font-black rounded-2xl hover:bg-red-500 transition-all uppercase text-xs tracking-widest mt-4">Initialize Session</button>
        </div>
      </div>
    </div>
  );

  if (!roomID) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 text-[#e6edf3] font-sans">
      <div className="w-full max-w-sm p-12 bg-[#0f0f0f] border border-white/5 rounded-[40px] shadow-2xl text-center">
        <div className="w-20 h-20 bg-red-600/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-red-600/20">
          <Terminal size={40} className="text-red-600" />
        </div>
        <h1 className="text-xl font-bold tracking-tighter text-white mb-1 uppercase tracking-[0.2em]">{user.codename}</h1>
        <p className="text-[9px] text-gray-600 tracking-[0.2em] font-bold uppercase mb-10">Verification Successful</p>
        <input id="r" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-red-600/30 text-white text-sm placeholder:text-gray-700" placeholder="Establish Vault Link (CodeWord)" />
        <button onClick={handleJoin} className="w-full py-5 bg-red-600 text-white font-black rounded-2xl hover:bg-red-500 transition-all uppercase text-xs tracking-widest mt-6">Secure Vault</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-[#e6edf3]">
      <ChatInterface user={user} messages={messages} peerJoined={peerJoined} onSendMessage={sendMessage} onStartCall={onStartCall} incomingCall={incomingCall} isCallActive={isCallActive} onEndCall={endCall} />
    </div>
  );
}