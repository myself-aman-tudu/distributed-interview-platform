"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";

// 1. Updated RemoteVideo to handle dynamic toggling
const RemoteVideo = ({ stream, name, isVideoOff }: { stream: MediaStream, name: string, isVideoOff: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="w-full h-full relative bg-zinc-800 flex items-center justify-center">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className={`w-full h-full object-contain ${isVideoOff ? 'hidden' : 'block'}`} 
      />
      
      {/* Show Placeholder when Remote user turns off camera */}
      {isVideoOff && (
        <div className="flex flex-col items-center text-zinc-500">
          <div className="w-24 h-24 bg-zinc-900 rounded-full flex items-center justify-center mb-4 text-2xl font-bold border border-zinc-700">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-medium">Camera Off</span>
        </div>
      )}

      <div className="absolute bottom-6 left-6 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-lg text-white text-sm font-medium">
        {name}
      </div>
    </div>
  );
};

export default function RoomPage() {
  const params = useParams();
  const roomId = params.id as string;
  const router = useRouter(); 

  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  
  const [participants, setParticipants] = useState<{ id: string, name: string, isHost: boolean }[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<{ id: string, stream: MediaStream }[]>([]);
  
  // 2. State to track if remote users turned off their cameras
  const [remoteMediaStates, setRemoteMediaStates] = useState<{ [id: string]: { isVideoOff: boolean } }>({});
  
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<{ [socketId: string]: RTCPeerConnection }>({});

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5000);
  };

  useEffect(() => {
    const socketInstance = io("http://localhost:3000", { transports: ["websocket"] });
    setSocket(socketInstance);

    // 3. Generate a distinct Guest name for testing
    const savedName = typeof window !== "undefined" ? localStorage.getItem("user_name") : null;
    const myName = savedName || `Guest-${Math.floor(Math.random() * 1000)}`;

    // 4. FIXING THE RACE CONDITION
    // We only join the room when BOTH the socket is connected AND the media has finished trying to load
    let socketReady = false;
    let mediaReady = false;

    const tryJoinRoom = () => {
      if (socketReady && mediaReady) {
        socketInstance.emit("joinRoom", { roomId, name: myName });
      }
    };

    socketInstance.on("connect", () => {
      setIsConnected(true);
      socketReady = true;
      tryJoinRoom();
    });

    const startMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        setMediaError(false);
      } catch (err) {
        console.warn("Camera/Mic access denied.");
        setIsVideoOff(true);
        setIsMuted(true);
        setMediaError(true);
      } finally {
        // Media is done (whether success or fail), now it is safe to join
        mediaReady = true;
        tryJoinRoom();
      }
    };
    startMedia();

    socketInstance.on("roomStats", (data: { users: {id: string, name: string, isHost: boolean}[] }) => {
      setParticipants(data.users);
    });

    const createPeer = (userId: string) => {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      peersRef.current[userId] = pc;
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => pc.addTrack(track, streamRef.current!));
      }
      
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStreams(prev => {
            if (prev.find(s => s.id === userId)) return prev;
            return [...prev, { id: userId, stream: event.streams[0] }];
          });
        }
      };
      
      pc.onicecandidate = (event) => {
        if (event.candidate) socketInstance.emit("webrtc-signal", { target: userId, signal: event.candidate, roomId });
      };
      return pc;
    };

    socketInstance.on("user-joined", async (userId: string) => {
      const pc = createPeer(userId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketInstance.emit("webrtc-signal", { target: userId, signal: pc.localDescription, roomId });
    });

    socketInstance.on("webrtc-signal", async ({ caller, signal }) => {
      // 5. Intercept custom media toggle signals
      if (signal.type === "media-toggle") {
        setRemoteMediaStates(prev => ({ ...prev, [caller]: { isVideoOff: signal.isVideoOff } }));
        return;
      }

      let pc = peersRef.current[caller];
      if (!pc) pc = createPeer(caller);
      
      if (signal.type === "offer") {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socketInstance.emit("webrtc-signal", { target: caller, signal: pc.localDescription, roomId });
      } else if (signal.type === "answer") {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal));
      }
    });

    socketInstance.on("user-left", (userId: string) => {
      if (peersRef.current[userId]) {
        peersRef.current[userId].close();
        delete peersRef.current[userId];
      }
      setRemoteStreams(prev => prev.filter(s => s.id !== userId));
      setRemoteMediaStates(prev => {
        const newState = { ...prev };
        delete newState[userId];
        return newState;
      });
    });

    return () => {
      socketInstance.disconnect();
      Object.values(peersRef.current).forEach(pc => pc.close());
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, [roomId]);

  // 6. Broadcast local video toggles to all remote peers
  const broadcastMediaState = (videoOffState: boolean) => {
    if (!socket) return;
    Object.keys(peersRef.current).forEach(peerId => {
      socket.emit("webrtc-signal", { 
        target: peerId, 
        signal: { type: "media-toggle", isVideoOff: videoOffState }, 
        roomId 
      });
    });
  };

  const toggleVideo = async () => {
    if (isVideoOff) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const newTrack = stream.getVideoTracks()[0];
        if (streamRef.current) streamRef.current.addTrack(newTrack);
        else streamRef.current = stream;
        
        if (localVideoRef.current) localVideoRef.current.srcObject = streamRef.current;
        Object.values(peersRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) sender.replaceTrack(newTrack);
        });
        setIsVideoOff(false);
        setMediaError(false);
        broadcastMediaState(false); // Tell others I am back!
      } catch (err: any) { 
        console.warn("Could not restart camera", err); 
        showToast("Camera is blocked. Click the lock icon in your URL bar to allow access.");
        setMediaError(true);
      }
    } else {
      if (streamRef.current) {
        streamRef.current.getVideoTracks().forEach(track => {
          track.stop(); 
          streamRef.current?.removeTrack(track);
        });
      }
      setIsVideoOff(true);
      broadcastMediaState(true); // Tell others I turned off my camera!
    }
  };

  const toggleAudio = async () => {
    if (isMuted) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const newTrack = stream.getAudioTracks()[0];
        if (streamRef.current) streamRef.current.addTrack(newTrack);
        Object.values(peersRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
          if (sender) sender.replaceTrack(newTrack);
        });
        setIsMuted(false);
      } catch (err: any) { 
        console.warn("Could not restart microphone", err);
        showToast("Microphone is blocked. Click the lock icon in your URL bar to allow access.");
      }
    } else {
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach(track => {
          track.stop();
          streamRef.current?.removeTrack(track);
        });
      }
      setIsMuted(true);
    }
  };

  const handleEndMeeting = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    router.push('/dashboard');
  };

  const activeRemoteStream = remoteStreams.length > 0 ? remoteStreams[0] : null;
  const activeRemoteName = activeRemoteStream ? participants.find(p => p.id === activeRemoteStream.id)?.name || "Candidate" : null;
  const isActiveRemoteVideoOff = activeRemoteStream ? remoteMediaStates[activeRemoteStream.id]?.isVideoOff : false;

  return (
    <div className="h-screen w-full flex flex-col bg-zinc-950 text-white font-sans overflow-hidden">
      
      <header className="flex items-center justify-between px-6 py-4 z-10 absolute top-0 left-0 right-0 pointer-events-none">
        <div className="flex items-center gap-4 bg-zinc-900/50 backdrop-blur-md px-4 py-2 rounded-xl border border-zinc-800 pointer-events-auto">
          <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500'}`}></div>
          <h1 className="text-lg font-bold tracking-tight">Live Session</h1>
          <div className="w-px h-5 bg-zinc-700"></div>
          <p className="text-sm font-mono text-zinc-300 bg-zinc-800 px-2 py-1 rounded">{roomId}</p>
        </div>
      </header>

      <main className="flex-1 flex w-full h-full pt-20 pb-24 px-6 gap-6">
        
        <div className="flex-1 relative rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-2xl flex items-center justify-center">
          
          {activeRemoteStream ? (
             <RemoteVideo 
                stream={activeRemoteStream.stream} 
                name={activeRemoteName!} 
                isVideoOff={isActiveRemoteVideoOff} 
              />
          ) : (
            <div className="flex flex-col items-center text-zinc-500">
              <div className="w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <span className="text-lg font-medium">Waiting for others to join...</span>
            </div>
          )}

          <div className="absolute bottom-6 right-6 w-64 aspect-video bg-zinc-800 rounded-xl overflow-hidden border-2 border-zinc-700 shadow-2xl z-20">
            <video ref={localVideoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${isVideoOff ? 'hidden' : 'block'}`} />
            {isVideoOff && (
              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 text-sm font-medium bg-zinc-900">
                {mediaError ? "Camera Blocked" : "Camera Off"}
              </div>
            )}
            <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-xs font-medium text-white flex items-center gap-1.5">
              You
              {isMuted && <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>}
            </div>
          </div>

        </div>

        <div className="w-80 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-xl">
          <div className="flex border-b border-zinc-800 p-1 bg-zinc-900/50">
            <button className="flex-1 py-2 text-sm font-semibold rounded-md bg-zinc-800 text-white shadow-sm border border-zinc-700">
              People <span className="bg-zinc-700 text-zinc-300 px-1.5 py-0.5 rounded text-[10px] ml-1">{participants.length}</span>
            </button>
          </div>
          <div className="flex-1 p-4 overflow-y-auto bg-zinc-900">
            <div className="flex flex-col gap-2">
              {participants.map((person) => {
                const isMe = person.id === socket?.id;
                return (
                  <div key={person.id} className="flex items-center justify-between p-2.5 hover:bg-zinc-800 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center text-xs font-bold border border-zinc-700">
                        {person.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-zinc-200">
                        {person.name} {isMe && "(You)"}
                      </span>
                    </div>
                    {person.isHost && <span className="text-[10px] font-bold text-zinc-400 bg-zinc-800 px-2 py-1 rounded border border-zinc-700">HOST</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {toastMessage && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-red-500/90 backdrop-blur-sm text-white px-4 py-2.5 rounded-lg shadow-2xl text-sm font-medium flex items-center gap-2 z-50 animate-pulse border border-red-400">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {toastMessage}
        </div>
      )}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-zinc-900 border border-zinc-800 px-6 py-3 rounded-2xl shadow-2xl z-30">
        <button onClick={toggleAudio} className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-200'}`}>
           {isMuted ? <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg> : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>}
        </button>
        <button onClick={toggleVideo} className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isVideoOff ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-200'}`}>
          {isVideoOff ? <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 2 20 20"/><path d="m14 14 3 3v-3"/><path d="m7 7-4 4v5a2 2 0 0 0 2 2h7"/><path d="M22 8v8a2 2 0 0 1-2 2h-2"/><path d="M16 2.5 22 7"/><path d="M2 14.5 8 19"/><path d="M2 9.5 8 5"/><path d="M16 21.5 22 17"/><path d="M9 5h8a2 2 0 0 1 2 2v2l-3-3"/></svg> : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>}
        </button>
        <button onClick={handleEndMeeting} className="ml-4 flex items-center gap-2 px-6 py-3 bg-red-600 text-white hover:bg-red-700 rounded-full text-sm font-bold shadow-lg transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" y1="2" x2="2" y2="22"/></svg>
          Leave
        </button>
      </div>

    </div>
  );
}