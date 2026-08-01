"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";

// ─── Remote video tile ────────────────────────────────────────────────────────
const RemoteVideo = ({
  stream,
  name,
  isVideoOff,
}: {
  stream: MediaStream;
  name: string;
  isVideoOff: boolean;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Assign srcObject every render — covers cases where the DOM element
  // is replaced by React or the stream object identity changes
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
    el.play().catch(() => {}); // autoplay policy guard
  });   // ← no deps array: runs after every render intentionally

  return (
    <div className="w-full h-full relative bg-zinc-800 flex items-center justify-center rounded overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className={`w-full h-full object-cover ${isVideoOff ? "hidden" : "block"}`}
      />
      {isVideoOff && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400">
          <div className="w-20 h-20 bg-zinc-700 rounded-full flex items-center justify-center text-2xl font-bold mb-2">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm">Camera off</span>
        </div>
      )}
      <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-md text-white text-xs font-medium">
        {name}
      </div>
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────
export default function RoomPage() {
  const { id: roomId } = useParams<{ id: string }>();
  const router = useRouter();

  const [socket, setSocket]               = useState<Socket | null>(null);
  const [isConnected, setIsConnected]     = useState(false);
  const [participants, setParticipants]   = useState<{ id: string; name: string; isHost: boolean }[]>([]);
  const [remoteStreams, setRemoteStreams]  = useState<{ id: string; stream: MediaStream }[]>([]);
  const [remoteVideoOff, setRemoteVideoOff] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted]             = useState(false);
  const [isVideoOff, setIsVideoOff]       = useState(false);
  const [mediaError, setMediaError]       = useState(false);
  const [toast, setToast]                 = useState<string | null>(null);

  const localVideoRef   = useRef<HTMLVideoElement>(null);
  const streamRef       = useRef<MediaStream | null>(null);
  const peersRef        = useRef<Record<string, RTCPeerConnection>>({});
  const iceBufferRef    = useRef<Record<string, RTCIceCandidateInit[]>>({});
  const mySocketIdRef   = useRef<string>("");
  const socketRef       = useRef<Socket | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    const sock = io("http://localhost:3001", { transports: ["websocket"] });
    socketRef.current = sock;
    setSocket(sock);

    const myName =
      (typeof window !== "undefined" && localStorage.getItem("user_name")) ||
      `Guest-${Math.floor(Math.random() * 9000) + 1000}`;

    let socketReady = false;
    let mediaReady  = false;

    const tryJoin = () => {
      if (socketReady && mediaReady) {
        sock.emit("joinRoom", { roomId, name: myName });
      }
    };

    sock.on("connect", () => {
      setIsConnected(true);
      mySocketIdRef.current = sock.id ?? "";
      socketReady = true;
      tryJoin();
    });

    // ── Media ──────────────────────────────────────────────────────────────
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      } catch {
        setIsVideoOff(true);
        setIsMuted(true);
        setMediaError(true);
      } finally {
        mediaReady = true;
        tryJoin();
      }
    })();

    // ── Room stats ─────────────────────────────────────────────────────────
    sock.on("roomStats", (data: { users: { id: string; name: string; isHost: boolean }[] }) => {
      setParticipants(data.users);
    });

    // ── Peer factory ───────────────────────────────────────────────────────
    const createPeer = (userId: string): RTCPeerConnection => {
      if (peersRef.current[userId]) peersRef.current[userId].close();
      iceBufferRef.current[userId] = [];

      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
        ],
      });
      peersRef.current[userId] = pc;

      // Add local tracks
      streamRef.current?.getTracks().forEach(t => pc.addTrack(t, streamRef.current!));

      // Receive remote stream
      pc.ontrack = ({ streams }) => {
        const s = streams[0];
        if (!s) return;
        setRemoteStreams(prev => {
          // Force React to re-render the video element by creating a new entry
          const without = prev.filter(x => x.id !== userId);
          return [...without, { id: userId, stream: s }];
        });
      };

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
          sock.emit("webrtc-signal", { target: userId, signal: candidate, roomId });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log(`[RTC] ${userId.slice(0, 6)} → ${pc.connectionState}`);
        if (pc.connectionState === "failed") {
          pc.restartIce();
        }
      };

      return pc;
    };

    const flushIce = async (userId: string) => {
      const pc  = peersRef.current[userId];
      const buf = iceBufferRef.current[userId] ?? [];
      for (const c of buf) {
        try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
      }
      iceBufferRef.current[userId] = [];
    };

    const sendOffer = async (userId: string) => {
      const pc    = createPeer(userId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sock.emit("webrtc-signal", { target: userId, signal: pc.localDescription, roomId });
    };

    // Existing user → newcomer joined
    sock.on("user-joined", (userId: string) => sendOffer(userId));

    // We just joined → connect to everyone already here
    sock.on("existing-users", (userIds: string[]) => {
      userIds.forEach(uid => sendOffer(uid));
    });

    // ── Signal handler ─────────────────────────────────────────────────────
    sock.on("webrtc-signal", async ({ caller, signal }: { caller: string; signal: any }) => {
      // Custom toggle message
      if (signal.type === "media-toggle") {
        setRemoteVideoOff(prev => ({ ...prev, [caller]: signal.isVideoOff }));
        return;
      }

      let pc = peersRef.current[caller];
      if (!pc) pc = createPeer(caller);

      try {
        if (signal.type === "offer") {
          const collision = pc.signalingState !== "stable";
          const impolite  = mySocketIdRef.current > caller; // deterministic tie-break

          if (collision && impolite) {
            // We win — ignore their offer, they'll handle our answer
            return;
          }
          if (collision) {
            // We yield — rollback and accept theirs
            await pc.setLocalDescription({ type: "rollback" });
          }

          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          await flushIce(caller);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sock.emit("webrtc-signal", { target: caller, signal: pc.localDescription, roomId });

        } else if (signal.type === "answer") {
          if (pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(signal));
            await flushIce(caller);
          }

        } else if (signal.candidate !== undefined) {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(signal));
          } else {
            iceBufferRef.current[caller] = [...(iceBufferRef.current[caller] ?? []), signal];
          }
        }
      } catch (err) {
        console.warn("[RTC signal]", err);
      }
    });

    // ── User left ──────────────────────────────────────────────────────────
    sock.on("user-left", (userId: string) => {
      peersRef.current[userId]?.close();
      delete peersRef.current[userId];
      delete iceBufferRef.current[userId];
      setRemoteStreams(prev => prev.filter(s => s.id !== userId));
      setRemoteVideoOff(prev => { const n = { ...prev }; delete n[userId]; return n; });
    });

    // ── Cleanup — do NOT stop camera tracks here so the camera isn't killed
    //    on React StrictMode double-invoke or hot reload
    return () => {
      sock.disconnect();
      Object.values(peersRef.current).forEach(pc => pc.close());
      peersRef.current = {};
    };
  }, [roomId]);

  // ── Toggle audio — use enabled flag, not stop() ────────────────────────────
  const toggleAudio = () => {
    const stream = streamRef.current;
    if (!stream) return;
    const muting = !isMuted;
    stream.getAudioTracks().forEach(t => { t.enabled = !muting; });
    setIsMuted(muting);
  };

  // ── Toggle video — disable track locally, send null to peers ─────────────
  const toggleVideo = () => {
    const stream = streamRef.current;
    if (!stream) { showToast("Camera not available."); return; }

    const turningOff = !isVideoOff;
    const videoTracks = stream.getVideoTracks();

    videoTracks.forEach(t => { t.enabled = !turningOff; });
    setIsVideoOff(turningOff);

    // Replace track in all peer senders so remote sees black/live correctly
    Object.values(peersRef.current).forEach(pc => {
      const sender = pc.getSenders().find(s => s.track?.kind === "video");
      if (sender) {
        if (turningOff) {
          sender.replaceTrack(null);
        } else {
          const liveTrack = stream.getVideoTracks()[0];
          if (liveTrack) sender.replaceTrack(liveTrack);
        }
      }
    });

    // Notify peers of visual state
    const sock = socketRef.current;
    if (!sock) return;
    Object.keys(peersRef.current).forEach(peerId => {
      sock.emit("webrtc-signal", {
        target: peerId,
        signal: { type: "media-toggle", isVideoOff: turningOff },
        roomId,
      });
    });
  };

  const handleLeave = () => {
    // Stop tracks only when user explicitly leaves
    streamRef.current?.getTracks().forEach(t => t.stop());
    router.push("/dashboard");
  };

  const remoteName = (id: string) =>
    participants.find(p => p.id === id)?.name ?? "Participant";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-full flex flex-col bg-zinc-950 text-white font-sans overflow-hidden">

      {/* Top bar */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center px-6 py-4 pointer-events-none">
        <div className="flex items-center gap-3 bg-zinc-900/70 backdrop-blur-md px-4 py-2 rounded-xl border border-zinc-800 pointer-events-auto">
          <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-red-500"}`} />
          <span className="font-bold text-sm">Live Session</span>
          <span className="w-px h-4 bg-zinc-700" />
          <span className="font-mono text-xs text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded">{roomId}</span>
        </div>
      </header>

      {/* Main area */}
      <main className="flex-1 flex w-full h-full pt-20 pb-24 px-4 gap-4 min-h-0">

        {/* Video grid */}
        <div className="flex-1 relative rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 min-h-0">
          {remoteStreams.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500">
              <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <span className="text-base font-medium">Waiting for others to join…</span>
            </div>
          ) : (
            <div className={`absolute inset-0 grid gap-1 p-1 ${
              remoteStreams.length === 1 ? "grid-cols-1" :
              remoteStreams.length <= 4 ? "grid-cols-2" : "grid-cols-3"
            }`}>
              {remoteStreams.map(({ id, stream }) => (
                <RemoteVideo
                  key={id}
                  stream={stream}
                  name={remoteName(id)}
                  isVideoOff={remoteVideoOff[id] ?? false}
                />
              ))}
            </div>
          )}

          {/* Local pip */}
          <div className="absolute bottom-4 right-4 w-48 aspect-video bg-zinc-800 rounded-lg overflow-hidden border-2 border-zinc-600 shadow-2xl z-10">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${isVideoOff ? "hidden" : "block"}`}
            />
            {isVideoOff && (
              <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-500 text-xs font-medium">
                {mediaError ? "Camera blocked" : "Camera off"}
              </div>
            )}
            <div className="absolute bottom-1.5 left-2 flex items-center gap-1 px-1.5 py-0.5 bg-black/60 rounded text-[10px] font-medium text-white">
              You
              {isMuted && (
                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
                  <line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/>
                </svg>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-72 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <span className="text-sm font-semibold">People</span>
            <span className="bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded text-xs font-bold">{participants.length}</span>
          </div>
          <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-1.5">
            {participants.map(p => {
              const isMe = p.id === socket?.id;
              return (
                <div key={p.id} className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-zinc-800 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-zinc-700 text-zinc-200 flex items-center justify-center text-xs font-bold border border-zinc-600">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-zinc-200 truncate max-w-[120px]">
                      {p.name}{isMe ? " (You)" : ""}
                    </span>
                  </div>
                  {p.isHost && (
                    <span className="text-[9px] font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 px-1.5 py-0.5 rounded">
                      HOST
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Collab editor link */}
          <div className="p-3 border-t border-zinc-800">
            <a
              href={`/collab/${roomId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-xs font-semibold text-zinc-200 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
              Open Collab Editor
            </a>
          </div>
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-red-500/90 text-white px-4 py-2.5 rounded-lg shadow-2xl text-sm font-medium z-50 border border-red-400 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {toast}
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-zinc-900 border border-zinc-800 px-5 py-3 rounded-2xl shadow-2xl z-30">
        <button
          onClick={toggleAudio}
          title={isMuted ? "Unmute" : "Mute"}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${isMuted ? "bg-red-500 text-white" : "bg-zinc-700 text-zinc-200 hover:bg-zinc-600"}`}
        >
          {isMuted
            ? <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
            : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          }
        </button>

        <button
          onClick={toggleVideo}
          title={isVideoOff ? "Turn on camera" : "Turn off camera"}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${isVideoOff ? "bg-red-500 text-white" : "bg-zinc-700 text-zinc-200 hover:bg-zinc-600"}`}
        >
          {isVideoOff
            ? <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2 2 20 20"/><path d="m14 14 3 3v-3"/><path d="m7 7-4 4v5a2 2 0 0 0 2 2h7"/><path d="M22 8v8a2 2 0 0 1-2 2h-2"/></svg>
            : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>
          }
        </button>

        <div className="w-px h-8 bg-zinc-700 mx-1" />

        <button
          onClick={handleLeave}
          className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 rounded-full text-sm font-bold transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Leave
        </button>
      </div>
    </div>
  );
}
