"use client";

import { JitsiMeeting } from "@jitsi/react-sdk";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  BookOpen,
  Check,
  Circle,
  Columns2,
  Copy,
  Hand,
  Link2,
  PhoneCall,
  Presentation,
  Radio,
  Settings2,
  Square,
  Timer,
  UserPlus,
  Users,
  Video,
  Wand2,
  X,
} from "lucide-react";
import type { MathBoardDoc } from "./mathBoardEngine";
import LiveBroadcastBug from "./LiveBroadcastBug";
import MeetBottomBar, { type MeetSideDrawer } from "./MeetBottomBar";
import LiveClassroomTools, {
  type AttendanceRecord,
  type HostControlState,
  type LiveChatItem,
  type LivePollOption,
  type LivePollState,
  type TranscriptLine,
} from "./LiveClassroomTools";
import VideoEffectsDrawer from "./VideoEffectsDrawer";
import {
  DEFAULT_VIDEO_EFFECTS,
  isVideoEffectsActive,
  VideoEffectsProcessor,
  type VideoEffectsState,
} from "./videoEffectsEngine";

const MathBoard = dynamic(() => import("./MathBoard"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 min-h-[540px] rounded-2xl bg-slate-800/70 border border-slate-700 flex items-center justify-center text-xs text-slate-300">
      Đang khởi động Bảng giảng Toán 60FPS...
    </div>
  ),
});

interface RemotePeerStream {
  peerId: string;
  displayName: string;
  stream: MediaStream;
  isVideo: boolean;
}

declare global {
  interface Window {
    Peer?: any;
  }
}

const MAX_MESH_SLOTS = 6;

const PRESET_CLASSES = [
  {
    code: "TOAN12-THAY-HUY",
    title: "Lớp Toán 12 - Thầy Phúc Huy",
    jitsiRoom: "Diem10Plus_Toan12_ThayPhucHuy",
  },
  {
    code: "TOAN9-LUYEN-THI-10",
    title: "Lớp Toán 9 Ôn thi vào 10 - Thầy Phúc Huy",
    jitsiRoom: "Diem10Plus_Toan9_OnThiVao10",
  },
  {
    code: "KHTN-LY-HOA-SINH",
    title: "Lớp Lý - Hóa - KHTN Điểm 10⁺",
    jitsiRoom: "Diem10Plus_KHTN_LyHoaSinh",
  },
  {
    code: "TIN-HOC-PYTHON-SCRATCH",
    title: "Lớp Tin học & Lập trình (Scratch / Python)",
    jitsiRoom: "Diem10Plus_TinHoc_LapTrinh",
  },
  {
    code: "TU-VAN-1-1",
    title: "Phòng Tư vấn & Gia sư 1-1 Điểm 10⁺",
    jitsiRoom: "Diem10Plus_TuVan_GiaSu",
  },
];

export default function LiveClassPage() {
  // 2 chế độ:
  // - "jitsi": Phòng học lớn dùng @jitsi/react-sdk có sẵn của dự án (30 - 100 học sinh)
  // - "peerjs": Gọi trực tiếp Web-qua-Web 1-1 & Nhóm nhỏ (2 - 6 người) bằng PeerJS
  const [mode, setMode] = useState<"peerjs" | "jitsi">("peerjs");
  const [boardLayout, setBoardLayout] = useState<"split" | "board" | "video">(
    "video"
  );
  const [isBoardFullscreen, setIsBoardFullscreen] = useState(false);
  const [incomingBoardDoc, setIncomingBoardDoc] = useState<MathBoardDoc | null>(
    null
  );
  const latestBoardDocRef = useRef<MathBoardDoc | null>(null);
  const [isJoinedJitsi, setIsJoinedJitsi] = useState(false);

  const [roomCode, setRoomCode] = useState("TOAN12-THAY-HUY");
  const [userName, setUserName] = useState("Học sinh Điểm 10⁺");
  const [myPeerId, setMyPeerId] = useState("");
  const [directTargetId, setDirectTargetId] = useState("");
  const [statusText, setStatusText] = useState("Sẵn sàng kết nối");
  const [inCall, setInCall] = useState(false);
  const [isVideoCall, setIsVideoCall] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [remoteStreams, setRemoteStreams] = useState<RemotePeerStream[]>([]);
  const [chatMessages, setChatMessages] = useState<LiveChatItem[]>([
    {
      sender: "Hệ thống Điểm 10⁺",
      text: "Chào mừng bạn! Chọn lớp học và bấm Gọi thoại hoặc Gọi video để kết nối trực tiếp, hoặc chuyển sang chế độ Phòng Học Jitsi cho lớp đông người.",
      time: "Bây giờ",
    },
  ]);

  // ==================== BỘ 4 TÍNH NĂNG VÀNG (0Đ HẠ TẦNG) ====================
  // 1. Ghi hình bài giảng cục bộ 60fps (MediaRecorder + trộn Micro)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStreamsRef = useRef<MediaStream[]>([]);
  const recordingAudioCtxRef = useRef<AudioContext | null>(null);

  // 2. Poll câu hỏi nhanh 1 chạm + Điểm danh & Giơ tay + Điều khiển Google Meet
  const [activePoll, setActivePoll] = useState<LivePollState | null>(null);
  const [myHandRaised, setMyHandRaised] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<MeetSideDrawer>(null);
  const [showReadyCard, setShowReadyCard] = useState(true);
  const [showRoomConfig, setShowRoomConfig] = useState(false);
  // Bộ Nền & Hiệu ứng Camera 0đ hạ tầng (Nền ảo · Làm mờ · Bộ lọc · Làm mịn da · Trang điểm)
  const [videoEffects, setVideoEffects] = useState<VideoEffectsState>(
    DEFAULT_VIDEO_EFFECTS
  );
  const [effectsStatusNote, setEffectsStatusNote] = useState("");
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const rawCameraStreamRef = useRef<MediaStream | null>(null);
  const effectsProcessorRef = useRef<VideoEffectsProcessor | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<
    { id: string; emoji: string; sender: string; leftPct: number }[]
  >([]);
  // 3. Phụ đề trực tiếp tiếng Việt (SpeechRecognition vi-VN) + Biên bản lời giảng
  const [captionsOn, setCaptionsOn] = useState(false);
  const [liveCaptionText, setLiveCaptionText] = useState("");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);
  // 4. Hẹn giờ đếm ngược cho lớp + Bộ điều khiển người tổ chức (Host Controls)
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
  const [hostControls, setHostControls] = useState<HostControlState>({
    hostManagement: true,
    allowScreenShare: true,
    allowReactions: true,
    allowMic: true,
    allowChat: true,
  });
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => [
    {
      id: "self",
      name: "Học sinh Điểm 10⁺ (Bạn)",
      joinedAt: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      lastSeenAt: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      online: true,
      raisedHand: false,
      chatCount: 0,
      pollAnswered: 0,
    },
  ]);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<any>(null);
  const activeCallsRef = useRef<Map<string, any>>(new Map());
  const dataConnsRef = useRef<Map<string, any>>(new Map());

  // Đồng bộ tên bản thân vào dòng đầu danh sách điểm danh
  useEffect(() => {
    setAttendance((prev) =>
      prev.map((a) =>
        a.id === "self" ? { ...a, name: `${userName} (Bạn)` } : a
      )
    );
  }, [userName]);

  // Đếm thời gian đang ghi hình
  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecordingSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  // Đồng hồ hẹn giờ đếm ngược cho cả lớp (Google Meet Timer)
  useEffect(() => {
    if (timerSecondsLeft <= 0) return;
    const t = setInterval(
      () => setTimerSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1)),
      1000
    );
    return () => clearInterval(t);
  }, [timerSecondsLeft]);

  // Dọn dẹp nhận diện giọng nói & bộ xử lý hiệu ứng camera khi thoát trang
  useEffect(() => {
    return () => {
      speechRecRef.current?.stop();
      effectsProcessorRef.current?.destroy();
      effectsProcessorRef.current = null;
      if (rawCameraStreamRef.current) {
        rawCameraStreamRef.current.getTracks().forEach((t) => t.stop());
        rawCameraStreamRef.current = null;
      }
    };
  }, []);

  const replaceOutgoingVideoTrack = useCallback((nextTrack: MediaStreamTrack | null) => {
    if (!nextTrack) return;
    activeCallsRef.current.forEach((call) => {
      const sender = call.peerConnection
        ?.getSenders()
        ?.find((s: any) => s.track && s.track.kind === "video");
      if (sender) {
        void sender.replaceTrack(nextTrack).catch(() => {});
      }
    });
  }, []);

  // Đồng bộ bộ xử lý Nền & Hiệu ứng Camera (MMP 2.0 Lazy: tắt hiệu ứng -> 0% CPU)
  useEffect(() => {
    const raw = rawCameraStreamRef.current;
    if (!raw || raw.getVideoTracks().length === 0) return;

    const active = isVideoEffectsActive(videoEffects);
    if (active) {
      if (!effectsProcessorRef.current) {
        effectsProcessorRef.current = new VideoEffectsProcessor(
          raw,
          videoEffects,
          (msg) => setEffectsStatusNote(msg)
        );
      } else {
        effectsProcessorRef.current.updateState(videoEffects);
      }
      const processed = effectsProcessorRef.current.outputStream;
      localStreamRef.current = processed;
      setPreviewStream(processed);
      if (!screenSharing) {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = processed;
        }
        replaceOutgoingVideoTrack(processed.getVideoTracks()[0] ?? null);
      }
    } else {
      if (effectsProcessorRef.current) {
        effectsProcessorRef.current.destroy();
        effectsProcessorRef.current = null;
      }
      setEffectsStatusNote("");
      localStreamRef.current = raw;
      setPreviewStream(raw);
      if (!screenSharing) {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = raw;
        }
        replaceOutgoingVideoTrack(raw.getVideoTracks()[0] ?? null);
      }
    }
  }, [videoEffects, screenSharing, replaceOutgoingVideoTrack]);

  // Giữ khung video bản thân luôn hiển thị mượt khi chuyển đổi bố cục (1 người to <-> nhiều người nhỏ <-> Bảng)
  useEffect(() => {
    if (screenSharing) return;
    const videoEl = localVideoRef.current;
    if (!videoEl) return;
    if (previewStream && camEnabled) {
      if (videoEl.srcObject !== previewStream) {
        videoEl.srcObject = previewStream;
      }
      void videoEl.play().catch(() => {});
    }
  }, [previewStream, camEnabled, boardLayout, remoteStreams.length, screenSharing]);

  // Khi người dùng chọn một hiệu ứng trong lúc máy ảnh đang tắt -> tự bật camera xem trước ngay giống Google Meet
  const handleEnableCameraForEffect = useCallback(async () => {
    try {
      if (rawCameraStreamRef.current && rawCameraStreamRef.current.getVideoTracks().length > 0) {
        rawCameraStreamRef.current.getVideoTracks().forEach((t) => {
          t.enabled = true;
        });
        setCamEnabled(true);
        return;
      }
      const camOnly = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      rawCameraStreamRef.current = camOnly;
      setCamEnabled(true);
      setIsVideoCall(true);
      if (isVideoEffectsActive(videoEffects)) {
        effectsProcessorRef.current?.destroy();
        effectsProcessorRef.current = new VideoEffectsProcessor(
          camOnly,
          videoEffects,
          (msg) => setEffectsStatusNote(msg)
        );
        const processed = effectsProcessorRef.current.outputStream;
        localStreamRef.current = processed;
        setPreviewStream(processed);
      } else {
        localStreamRef.current = camOnly;
        setPreviewStream(camOnly);
      }
    } catch {
      setEffectsStatusNote("Chưa cấp quyền Camera để xem trước hiệu ứng.");
    }
  }, [videoEffects]);

  const spawnFloatingReaction = useCallback((emoji: string, sender: string) => {
    const id = `rx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const leftPct = 14 + Math.round(Math.random() * 72);
    setFloatingReactions((prev) => [
      ...prev.slice(-10),
      { id, emoji, sender, leftPct },
    ]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2800);
  }, []);

  // 1. Tự động đồng bộ Họ tên học sinh từ AuthModal (localStorage) và đọc mã phòng từ link ?room=...
  useEffect(() => {
    try {
      const saved = localStorage.getItem("d10_user_profile");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.fullName) {
          setUserName(
            parsed.fullName + (parsed.grade ? " - " + parsed.grade : "")
          );
        }
      }
    } catch {
      // Bỏ qua nếu chưa đăng nhập
    }

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get("room");
      const modeParam = params.get("mode");
      if (roomParam && roomParam.trim()) {
        setRoomCode(roomParam.trim().toUpperCase());
      }
      if (modeParam === "jitsi" || modeParam === "peerjs") {
        setMode(modeParam);
      }
    }
  }, []);

  // 2. Nạp thư viện PeerJS từ CDN cho chế độ Gọi Web-to-Web
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      !window.Peer &&
      !document.getElementById("peerjs-cdn")
    ) {
      const script = document.createElement("script");
      script.id = "peerjs-cdn";
      script.src = "https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js";
      script.async = true;
      document.head.appendChild(script);
    }
    return () => {
      hangUpAll();
    };
  }, []);

  // Giữ luồng camera cục bộ khi đổi bố cục (Bảng + Video <-> Chỉ Video)
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [boardLayout, inCall, mode]);

  const normalizeRoomKey = (raw: string) =>
    raw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "TOAN12-THAY-HUY";

  const activePreset = PRESET_CLASSES.find(
    (c) => c.code === normalizeRoomKey(roomCode)
  );
  const currentClassTitle =
    activePreset?.title || "Lớp học: " + normalizeRoomKey(roomCode);
  const currentJitsiRoomName =
    activePreset?.jitsiRoom ||
    "Diem10Plus_" + normalizeRoomKey(roomCode).replace(/-/g, "_");

  const addRemoteStream = (
    peerId: string,
    displayName: string,
    stream: MediaStream,
    isVideo: boolean
  ) => {
    setRemoteStreams((prev) => {
      const filtered = prev.filter((item) => item.peerId !== peerId);
      return [...filtered, { peerId, displayName, stream, isVideo }];
    });
    const now = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setAttendance((prev) => {
      const exists = prev.find((a) => a.id === peerId);
      if (exists) {
        return prev.map((a) =>
          a.id === peerId
            ? { ...a, name: displayName, online: true, lastSeenAt: now }
            : a
        );
      }
      return [
        ...prev,
        {
          id: peerId,
          name: displayName,
          joinedAt: now,
          lastSeenAt: now,
          online: true,
          raisedHand: false,
          chatCount: 0,
          pollAnswered: 0,
        },
      ];
    });
  };

  const removeRemoteStream = (peerId: string) => {
    setRemoteStreams((prev) => prev.filter((item) => item.peerId !== peerId));
    activeCallsRef.current.delete(peerId);
    dataConnsRef.current.delete(peerId);
    const now = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setAttendance((prev) =>
      prev.map((a) =>
        a.id === peerId ? { ...a, online: false, lastSeenAt: now } : a
      )
    );
  };

  const setupDataConnection = (conn: any) => {
    conn.on("open", () => {
      dataConnsRef.current.set(conn.peer, conn);
      if (latestBoardDocRef.current) {
        try {
          conn.send({ type: "board_sync", doc: latestBoardDocRef.current });
        } catch {
          // ignore
        }
      }
    });
    conn.on("data", (data: any) => {
      const now = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      if (data && data.type === "chat") {
        const senderName = String(data.sender || "Thành viên");
        setChatMessages((prev) => [
          ...prev,
          { sender: senderName, text: String(data.text || ""), time: now },
        ]);
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === conn.peer || a.name === senderName
              ? { ...a, chatCount: a.chatCount + 1, lastSeenAt: now }
              : a
          )
        );
      } else if (data && data.type === "board_sync" && data.doc) {
        latestBoardDocRef.current = data.doc as MathBoardDoc;
        setIncomingBoardDoc(data.doc as MathBoardDoc);
      } else if (data && data.type === "poll_start" && data.poll) {
        setActivePoll(data.poll as LivePollState);
      } else if (data && data.type === "poll_vote" && data.voter && data.optionKey) {
        const voter = String(data.voter);
        const optionKey = String(data.optionKey);
        setActivePoll((prev) =>
          prev
            ? { ...prev, votes: { ...prev.votes, [voter]: optionKey } }
            : prev
        );
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === conn.peer || a.name === voter
              ? { ...a, pollAnswered: a.pollAnswered + 1, lastSeenAt: now }
              : a
          )
        );
      } else if (data && data.type === "poll_close") {
        setActivePoll((prev) => (prev ? { ...prev, closed: true } : prev));
      } else if (data && data.type === "raise_hand") {
        const raised = Boolean(data.raised);
        const sender = String(data.sender || "Học sinh");
        setAttendance((prev) =>
          prev.map((a) =>
            a.id === conn.peer || a.name === sender
              ? { ...a, raisedHand: raised, lastSeenAt: now }
              : a
          )
        );
      } else if (data && data.type === "reaction" && data.emoji) {
        spawnFloatingReaction(
          String(data.emoji),
          String(data.sender || "Học sinh")
        );
      } else if (data && data.type === "timer_start" && typeof data.seconds === "number") {
        setTimerSecondsLeft(Math.max(0, Math.round(data.seconds)));
      } else if (data && data.type === "timer_stop") {
        setTimerSecondsLeft(0);
      } else if (data && data.type === "host_controls" && data.controls) {
        setHostControls((prev) => ({
          ...prev,
          ...(data.controls as Partial<HostControlState>),
        }));
      }
    });
    conn.on("close", () => {
      dataConnsRef.current.delete(conn.peer);
    });
  };

  const handleBroadcastBoardDoc = useCallback((nextDoc: MathBoardDoc) => {
    latestBoardDocRef.current = nextDoc;
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send({ type: "board_sync", doc: nextDoc });
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const bindMediaCall = (call: any, defaultName: string) => {
    activeCallsRef.current.set(call.peer, call);
    const callerName = call.metadata?.userName || defaultName || call.peer;
    const callIsVideo = call.metadata?.video !== false;

    call.on("stream", (remoteStream: MediaStream) => {
      addRemoteStream(call.peer, callerName, remoteStream, callIsVideo);
    });
    call.on("close", () => {
      removeRemoteStream(call.peer);
    });
    call.on("error", () => {
      removeRemoteStream(call.peer);
    });
  };

  // Bắt đầu Gọi Thoại hoặc Gọi Video (Tự động ghép phòng 1-1 & Nhóm nhỏ tới 6 người)
  const startCall = async (withVideo: boolean) => {
    if (!window.Peer) {
      alert("Đang khởi tạo kết nối PeerJS, vui lòng bấm lại sau 1 giây!");
      return;
    }

    hangUpAll();
    setIsVideoCall(withVideo);
    setCamEnabled(withVideo);
    setMicEnabled(true);
    setStatusText("Đang mở Micro / Camera...");

    try {
      const rawStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo,
      });
      rawCameraStreamRef.current = rawStream;

      let stream = rawStream;
      if (withVideo && isVideoEffectsActive(videoEffects)) {
        effectsProcessorRef.current?.destroy();
        effectsProcessorRef.current = new VideoEffectsProcessor(
          rawStream,
          videoEffects,
          (msg) => setEffectsStatusNote(msg)
        );
        stream = effectsProcessorRef.current.outputStream;
      }

      localStreamRef.current = stream;
      setPreviewStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setInCall(true);

      const cleanRoom = normalizeRoomKey(roomCode);
      const iceConfig = {
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun2.l.google.com:19302" },
        ],
      };

      const tryClaimSlot = (slotIndex: number) => {
        if (slotIndex > MAX_MESH_SLOTS) {
          setStatusText(
            "Phòng gọi nhanh đã đủ 6 người! Vui lòng chuyển sang nút Phòng Học Lớn (Jitsi)."
          );
          return;
        }

        const candidateId = "D10-" + cleanRoom + "-S" + String(slotIndex);
        setStatusText(
          "Đang kết nối phòng " + cleanRoom + " (Vị trí #" + slotIndex + ")..."
        );

        const peerInstance = new window.Peer(candidateId, {
          config: iceConfig,
        });

        peerInstance.on("open", (assignedId: string) => {
          peerRef.current = peerInstance;
          setMyPeerId(assignedId);
          setStatusText(
            "Đang trực tuyến tại " + cleanRoom + " (Vị trí #" + slotIndex + ")"
          );

          // Tự động kết nối đến tất cả thành viên khác đang có mặt trong cùng phòng
          for (let s = 1; s <= MAX_MESH_SLOTS; s++) {
            if (s === slotIndex) continue;
            const targetPeerId = "D10-" + cleanRoom + "-S" + String(s);

            const outCall = peerInstance.call(targetPeerId, stream, {
              metadata: { userName, video: withVideo },
            });
            if (outCall) {
              bindMediaCall(outCall, "Thành viên #" + s);
            }

            const outConn = peerInstance.connect(targetPeerId, {
              metadata: { userName },
            });
            if (outConn) {
              setupDataConnection(outConn);
            }
          }
        });

        // Tự động nhận cuộc gọi từ thành viên cùng phòng (hoặc hỏi xác nhận nếu gọi bằng ID ngoài)
        peerInstance.on("call", (incomingCall: any) => {
          incomingCall.answer(stream);
          bindMediaCall(
            incomingCall,
            incomingCall.metadata?.userName || "Thành viên"
          );
        });

        peerInstance.on("connection", (incomingConn: any) => {
          setupDataConnection(incomingConn);
        });

        peerInstance.on("error", (err: any) => {
          if (err && err.type === "unavailable-id") {
            peerInstance.destroy();
            tryClaimSlot(slotIndex + 1);
          } else {
            console.warn("PeerJS Notice:", err?.type || err);
          }
        });
      };

      tryClaimSlot(1);
    } catch (err: any) {
      setStatusText("Lỗi thiết bị: " + (err?.message || "Không mở được Mic/Cam"));
      alert(
        "Không lấy được microphone/camera: Vui lòng cấp quyền truy cập Micro & Camera trên trình duyệt!"
      );
    }
  };

  // Gọi trực tiếp bằng ID người nhận (như trong tài liệu hướng dẫn PeerJS)
  const callByDirectId = () => {
    const target = directTargetId.trim();
    if (!target) {
      alert("Vui lòng nhập ID người nhận!");
      return;
    }
    if (!peerRef.current || !localStreamRef.current) {
      alert("Hãy bấm Gọi thoại hoặc Gọi video để bật thiết bị trước khi gọi ID!");
      return;
    }
    const outCall = peerRef.current.call(target, localStreamRef.current, {
      metadata: { userName, video: isVideoCall },
    });
    if (outCall) {
      bindMediaCall(outCall, target);
    }
    const outConn = peerRef.current.connect(target, { metadata: { userName } });
    if (outConn) {
      setupDataConnection(outConn);
    }
    setDirectTargetId("");
  };

  const toggleMic = () => {
    const target = rawCameraStreamRef.current ?? localStreamRef.current;
    if (!target) return;
    target.getAudioTracks().forEach((t) => {
      t.enabled = !micEnabled;
    });
    setMicEnabled(!micEnabled);
  };

  const toggleCam = () => {
    const raw = rawCameraStreamRef.current;
    if (!raw && !localStreamRef.current) {
      if (!camEnabled) {
        void handleEnableCameraForEffect();
      }
      return;
    }
    const next = !camEnabled;
    raw?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  };

  const toggleScreenShare = async () => {
    if (!inCall || !localStreamRef.current) return;

    if (!screenSharing) {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = displayStream.getVideoTracks()[0];
        if (!screenTrack) return;

        activeCallsRef.current.forEach((call) => {
          const sender = call.peerConnection
            ?.getSenders()
            ?.find((s: any) => s.track && s.track.kind === "video");
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = displayStream;
        }
        setScreenSharing(true);
        screenTrack.onended = () => stopScreenShare();
      } catch {
        // Hủy chia sẻ màn hình
      }
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = () => {
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (camTrack) {
      activeCallsRef.current.forEach((call) => {
        const sender = call.peerConnection
          ?.getSenders()
          ?.find((s: any) => s.track && s.track.kind === "video");
        if (sender) {
          sender.replaceTrack(camTrack);
        }
      });
    }
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setScreenSharing(false);
  };

  const hangUpAll = () => {
    activeCallsRef.current.forEach((call) => {
      try {
        call.close();
      } catch {}
    });
    activeCallsRef.current.clear();

    dataConnsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {}
    });
    dataConnsRef.current.clear();

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {}
      peerRef.current = null;
    }

    if (effectsProcessorRef.current) {
      effectsProcessorRef.current.destroy();
      effectsProcessorRef.current = null;
    }

    if (rawCameraStreamRef.current) {
      rawCameraStreamRef.current.getTracks().forEach((track) => track.stop());
      rawCameraStreamRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    setPreviewStream(null);
    setEffectsStatusNote("");
    setRemoteStreams([]);
    setInCall(false);
    setScreenSharing(false);
    setMyPeerId("");
    setStatusText("Sẵn sàng kết nối");
  };

  const broadcastPeerPayload = (payload: Record<string, unknown>) => {
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // ignore
        }
      }
    });
  };

  const handleSendChatMessage = (text: string) => {
    const msg = text.trim();
    if (!msg) return;
    const timeNow = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setChatMessages((prev) => [
      ...prev,
      { sender: userName + " (Bạn)", text: msg, time: timeNow },
    ]);
    setAttendance((prev) =>
      prev.map((a) =>
        a.id === "self"
          ? { ...a, chatCount: a.chatCount + 1, lastSeenAt: timeNow }
          : a
      )
    );
    broadcastPeerPayload({ type: "chat", sender: userName, text: msg });
  };

  const handleStartPoll = (question: string, options: LivePollOption[]) => {
    const poll: LivePollState = {
      id: `poll_${Date.now().toString(36)}`,
      question,
      options,
      votes: {},
      closed: false,
      createdAt: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setActivePoll(poll);
    broadcastPeerPayload({ type: "poll_start", poll });
  };

  const handleVotePoll = (optionKey: string) => {
    setActivePoll((prev) =>
      prev && !prev.closed
        ? { ...prev, votes: { ...prev.votes, [userName]: optionKey } }
        : prev
    );
    setAttendance((prev) =>
      prev.map((a) =>
        a.id === "self" ? { ...a, pollAnswered: a.pollAnswered + 1 } : a
      )
    );
    broadcastPeerPayload({ type: "poll_vote", voter: userName, optionKey });
  };

  const handleClosePoll = () => {
    setActivePoll((prev) => (prev ? { ...prev, closed: true } : prev));
    broadcastPeerPayload({ type: "poll_close" });
  };

  const handleToggleRaiseHand = () => {
    const next = !myHandRaised;
    setMyHandRaised(next);
    setAttendance((prev) =>
      prev.map((a) => (a.id === "self" ? { ...a, raisedHand: next } : a))
    );
    broadcastPeerPayload({ type: "raise_hand", sender: userName, raised: next });
  };

  const handleAddManualAttendee = (name: string) => {
    const now = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setAttendance((prev) => [
      ...prev,
      {
        id: `manual_${Date.now().toString(36)}`,
        name,
        joinedAt: now,
        lastSeenAt: now,
        online: true,
        raisedHand: false,
        chatCount: 0,
        pollAnswered: 0,
      },
    ]);
  };

  // ==================== CÁC HÀNH ĐỘNG CHUẨN GOOGLE MEET ====================
  const handleSendReaction = (emoji: string) => {
    if (!hostControls.allowReactions) return;
    spawnFloatingReaction(emoji, userName);
    broadcastPeerPayload({ type: "reaction", emoji, sender: userName });
  };

  const handleToggleCaptions = () => {
    if (captionsOn) {
      speechRecRef.current?.stop();
      speechRecRef.current = null;
      setCaptionsOn(false);
      setLiveCaptionText("");
      return;
    }
    type SpeechRecCtor = new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: (ev: {
        resultIndex: number;
        results: ArrayLike<{
          isFinal: boolean;
          0: { transcript: string };
        }>;
      }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setLiveCaptionText(
        "Trình duyệt chưa hỗ trợ phụ đề tự động (khuyên dùng Chrome/Edge)."
      );
      setCaptionsOn(true);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = "vi-VN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let interim = "";
        const finals: TranscriptLine[] = [];
        const timeNow = new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        });
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (!r) continue;
          const text = r[0]?.transcript?.trim() ?? "";
          if (r.isFinal && text) {
            finals.push({ time: timeNow, text });
            setLiveCaptionText(text);
          } else if (text) {
            interim += `${text} `;
          }
        }
        if (interim.trim()) setLiveCaptionText(interim.trim());
        if (finals.length > 0) {
          setTranscript((prev) => [...prev, ...finals]);
        }
      };
      rec.onerror = () => setCaptionsOn(false);
      rec.onend = () => setCaptionsOn(false);
      rec.start();
      speechRecRef.current = rec;
      setCaptionsOn(true);
      setLiveCaptionText("Đang lắng nghe giọng nói (Tiếng Việt)...");
    } catch {
      setCaptionsOn(false);
    }
  };

  const handleAddManualTranscript = (text: string) => {
    const timeNow = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setTranscript((prev) => [...prev, { time: timeNow, text }]);
  };

  const handleStartTimer = (minutes: number) => {
    const secs = Math.max(1, minutes) * 60;
    setTimerSecondsLeft(secs);
    broadcastPeerPayload({ type: "timer_start", seconds: secs });
  };

  const handleStopTimer = () => {
    setTimerSecondsLeft(0);
    broadcastPeerPayload({ type: "timer_stop" });
  };

  const handleUpdateHostControls = (patch: Partial<HostControlState>) => {
    setHostControls((prev) => {
      const next = { ...prev, ...patch };
      broadcastPeerPayload({ type: "host_controls", controls: next });
      return next;
    });
  };

  const handleOpenPiP = async () => {
    try {
      const videoEl = localVideoRef.current;
      if (videoEl && document.pictureInPictureEnabled && videoEl.readyState >= 2) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await videoEl.requestPictureInPicture();
        }
      }
    } catch {
      // trình duyệt chặn hoặc chưa mở camera
    }
  };

  // ==================== GHI HÌNH CỤC BỘ 60FPS MIỄN PHÍ VỀ MÁY (0Đ SERVER) ====================
  const stopLocalRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    recordingStreamsRef.current.forEach((s) =>
      s.getTracks().forEach((t) => t.stop())
    );
    recordingStreamsRef.current = [];
    if (recordingAudioCtxRef.current) {
      void recordingAudioCtxRef.current.close();
      recordingAudioCtxRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleLocalRecording = async () => {
    if (isRecording) {
      stopLocalRecording();
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 60, max: 60 } },
        audio: true,
      });
      const streamsToStop: MediaStream[] = [displayStream];

      // Trộn âm thanh hệ thống + micro giảng bài bằng AudioContext
      const audioCtx = new AudioContext();
      recordingAudioCtxRef.current = audioCtx;
      const dest = audioCtx.createMediaStreamDestination();
      let hasAudio = false;

      if (displayStream.getAudioTracks().length > 0) {
        audioCtx.createMediaStreamSource(displayStream).connect(dest);
        hasAudio = true;
      }

      try {
        const micStream =
          localStreamRef.current &&
          localStreamRef.current.getAudioTracks().length > 0
            ? localStreamRef.current
            : await navigator.mediaDevices.getUserMedia({ audio: true });
        if (micStream !== localStreamRef.current) {
          streamsToStop.push(micStream);
        }
        audioCtx.createMediaStreamSource(micStream).connect(dest);
        hasAudio = true;
      } catch {
        // nếu không có micro vẫn ghi hình bình thường
      }

      const combinedTracks = [
        ...displayStream.getVideoTracks(),
        ...(hasAudio ? dest.stream.getAudioTracks() : []),
      ];
      const combinedStream = new MediaStream(combinedTracks);
      recordingStreamsRef.current = streamsToStop;

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : "video/webm";
      const recorder = new MediaRecorder(combinedStream, { mimeType });
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `bai-giang-${normalizeRoomKey(roomCode)}-${new Date().toISOString().slice(0, 10)}.webm`;
          a.click();
          URL.revokeObjectURL(url);
        }
        setIsRecording(false);
        setRecordingSec(0);
      };

      const vTrack = displayStream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.onended = () => stopLocalRecording();
      }

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setRecordingSec(0);
      setIsRecording(true);
    } catch {
      // người dùng hủy chọn màn hình ghi
    }
  };

  const formatRecTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  const copyInviteLink = () => {
    if (typeof window === "undefined") return;
    const cleanRoom = normalizeRoomKey(roomCode);
    const url =
      window.location.origin +
      "/live-class?room=" +
      encodeURIComponent(cleanRoom) +
      "&mode=" +
      mode;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const myInitial = userName.trim().charAt(0).toUpperCase() || "Đ";
  const hasLiveLocalVideo = camEnabled && Boolean(previewStream);

  const renderRightDrawer = () => {
    if (!activeDrawer) return null;
    if (activeDrawer === "effects") {
      return (
        <VideoEffectsDrawer
          effects={videoEffects}
          onChangeEffects={setVideoEffects}
          previewStream={previewStream}
          camEnabled={camEnabled}
          onEnableCameraForEffect={() => void handleEnableCameraForEffect()}
          statusNote={effectsStatusNote}
          onClose={() => setActiveDrawer(null)}
        />
      );
    }
    return (
      <LiveClassroomTools
        activeDrawer={activeDrawer}
        onClose={() => setActiveDrawer(null)}
        roomTitle={currentClassTitle}
        roomCode={normalizeRoomKey(roomCode)}
        userName={userName}
        participantCount={
          mode === "peerjs" ? remoteStreams.length + 1 : attendance.length
        }
        chatMessages={chatMessages}
        onSendChat={handleSendChatMessage}
        activePoll={activePoll}
        onStartPoll={handleStartPoll}
        onVotePoll={handleVotePoll}
        onClosePoll={handleClosePoll}
        attendance={attendance}
        myHandRaised={myHandRaised}
        onToggleRaiseHand={handleToggleRaiseHand}
        onAddManualAttendee={handleAddManualAttendee}
        isRecording={isRecording}
        recordingText={formatRecTimer(recordingSec)}
        onToggleRecording={() => void toggleLocalRecording()}
        captionsOn={captionsOn}
        onToggleCaptions={handleToggleCaptions}
        transcript={transcript}
        onAddManualTranscript={handleAddManualTranscript}
        timerSecondsLeft={timerSecondsLeft}
        onStartTimer={handleStartTimer}
        onStopTimer={handleStopTimer}
        hostControls={hostControls}
        onUpdateHostControls={handleUpdateHostControls}
      />
    );
  };

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-[#131314] flex flex-col font-sans text-white">
      {/* THANH TIÊU ĐỀ SIÊU GỌN TRÀN MÀN HÌNH CHUẨN GOOGLE MEET (ẨN HEADER & FOOTER WEB) */}
      <div className="relative bg-[#1a1c1f] border-b border-white/10 px-3 md:px-4 py-2 flex items-center justify-between gap-2 shrink-0 z-30">
        {/* Trái: Nút về trang chủ + Chọn lớp + Cài đặt phòng nhanh */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            onClick={() => hangUpAll()}
            className="w-8 h-8 rounded-full hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center transition shrink-0"
            title="Quay về trang chủ Điểm 10⁺"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </Link>

          <select
            value={roomCode}
            disabled={inCall}
            onChange={(e) => {
              setRoomCode(e.target.value);
              setIsJoinedJitsi(false);
            }}
            className="bg-[#242629] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white max-w-[180px] sm:max-w-[230px] truncate focus:outline-none cursor-pointer disabled:opacity-60"
            title={currentClassTitle}
          >
            {PRESET_CLASSES.map((c) => (
              <option key={c.code} value={c.code} className="bg-[#202124]">
                {c.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowRoomConfig((v) => !v)}
            className={
              "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold border transition cursor-pointer shrink-0 " +
              (showRoomConfig
                ? "bg-[#a8c7fa]/20 border-[#a8c7fa]/50 text-[#a8c7fa]"
                : "bg-[#242629] hover:bg-[#2f3237] border-white/10 text-gray-300")
            }
            title="Đổi mã phòng riêng, tên hiển thị hoặc gọi bằng ID"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Phòng &amp; Tên</span>
          </button>

          <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-emerald-400 truncate max-w-[220px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate">{statusText}</span>
          </span>
        </div>

        {/* Giữa: 3 chế độ bố cục (Video · Bảng + Video · Chỉ Bảng) + Đổi Web-to-Web / Jitsi */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#242629] p-0.5 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setBoardLayout("video")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (boardLayout === "video"
                  ? "bg-[#a8c7fa] text-[#062e6f]"
                  : "text-gray-300 hover:text-white")
              }
              title="Khung gọi Video tràn toàn màn hình chuẩn Google Meet"
            >
              <Video className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Video</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardLayout("split")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (boardLayout === "split"
                  ? "bg-amber-400 text-slate-950"
                  : "text-gray-300 hover:text-white")
              }
              title="Vừa giảng trên Bảng Toán D10π vừa gọi Video"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bảng + Video</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardLayout("board")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (boardLayout === "board"
                  ? "bg-amber-400 text-slate-950"
                  : "text-gray-300 hover:text-white")
              }
              title="Mở rộng Bảng giảng Toán D10π toàn màn hình"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chỉ Bảng</span>
            </button>
          </div>

          <div className="hidden lg:flex items-center bg-[#242629] p-0.5 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => {
                setIsJoinedJitsi(false);
                setMode("peerjs");
              }}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (mode === "peerjs"
                  ? "bg-white/15 text-white"
                  : "text-gray-400 hover:text-white")
              }
              title="Gọi trực tiếp 1-1 & Nhóm nhỏ (tối đa 6 người, có Nền & hiệu ứng)"
            >
              <Radio className="w-3 h-3" />
              <span>Nhóm 1–6</span>
            </button>
            <button
              type="button"
              onClick={() => {
                hangUpAll();
                setMode("jitsi");
              }}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (mode === "jitsi"
                  ? "bg-emerald-600/30 text-emerald-300"
                  : "text-gray-400 hover:text-white")
              }
              title="Phòng học Jitsi lớp đông 30–100 học sinh"
            >
              <Users className="w-3 h-3" />
              <span>Jitsi lớn</span>
            </button>
          </div>
        </div>

        {/* Phải: Ghi hình · Gọi nhanh · Link · Tài liệu · Huy hiệu người (Đ 1) · Nút Nền & hiệu ứng */}
        <div className="flex items-center gap-1.5 shrink-0">
          {mode === "peerjs" && !inCall && (
            <button
              type="button"
              onClick={() => void startCall(false)}
              className="hidden md:inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11px] transition cursor-pointer"
              title="Bắt đầu gọi thoại (chỉ Micro)"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Gọi thoại</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleLocalRecording()}
            className={
              "hidden sm:inline-flex items-center gap-1 font-bold px-2.5 py-1.5 rounded-lg text-[11px] transition cursor-pointer border " +
              (isRecording
                ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                : "bg-[#242629] hover:bg-[#2f3237] border-white/10 text-rose-300")
            }
            title="Ghi hình 60fps lưu trực tiếp về máy (0đ server)"
          >
            {isRecording ? (
              <>
                <Square className="w-3 h-3 fill-white" />
                <span>{formatRecTimer(recordingSec)}</span>
              </>
            ) : (
              <>
                <Circle className="w-3 h-3 fill-rose-500 text-rose-500" />
                <span className="hidden lg:inline">Ghi 60fps</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copyInviteLink}
            className="inline-flex items-center gap-1 bg-[#242629] hover:bg-[#2f3237] border border-white/10 text-gray-200 px-2.5 py-1.5 rounded-lg font-semibold text-[11px] transition cursor-pointer"
            title="Sao chép link mời học sinh vào lớp"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline">
              {copiedLink ? "Đã chép" : "Link lớp"}
            </span>
          </button>

          <Link
            href="/tri-thuc"
            className="hidden md:inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition"
            title="Mở kho học liệu SGK Kết Nối Tri Thức"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Tài liệu</span>
          </Link>

          {/* Huy hiệu thành viên (giống góc trên phải Google Meet: Đ 1) */}
          <button
            type="button"
            onClick={() =>
              setActiveDrawer(activeDrawer === "tools" ? null : "tools")
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#28292c] hover:bg-[#35373b] border border-white/10 pl-1 pr-2.5 py-0.5 text-xs font-bold text-white transition cursor-pointer"
            title="Xem danh sách thành viên & Điểm danh"
          >
            <span className="w-6 h-6 rounded-full bg-[#00897b] text-white text-[11px] font-black flex items-center justify-center">
              {myInitial}
            </span>
            <span>{remoteStreams.length + 1}</span>
          </button>

          {/* Nút mở nhanh Nền và hiệu ứng (góc trên phải giống Google Meet) */}
          <button
            type="button"
            onClick={() =>
              setActiveDrawer(activeDrawer === "effects" ? null : "effects")
            }
            className={
              "w-8 h-8 rounded-full flex items-center justify-center border transition cursor-pointer " +
              (activeDrawer === "effects" || isVideoEffectsActive(videoEffects)
                ? "bg-[#a8c7fa] border-[#a8c7fa] text-[#062e6f]"
                : "bg-[#28292c] hover:bg-[#35373b] border-white/10 text-gray-200")
            }
            title="Nền và hiệu ứng (Nền ảo · Làm mờ · Bộ lọc · Làm mịn da · Trang điểm)"
          >
            <Wand2 className="w-4 h-4" />
          </button>
        </div>

        {/* Popover cài đặt Mã phòng, Tên bạn & Gọi ID trực tiếp */}
        {showRoomConfig && (
          <div className="absolute top-12 left-3 z-50 w-80 rounded-2xl bg-[#202124] border border-[#3c4043] shadow-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Cài đặt phòng &amp; Kết nối</span>
              <button
                type="button"
                onClick={() => setShowRoomConfig(false)}
                className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-gray-400 font-semibold">
                Tên hiển thị của bạn
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full rounded-lg bg-[#17181a] border border-white/15 px-3 py-1.5 text-xs font-bold text-emerald-300 focus:outline-none focus:border-[#a8c7fa]"
                placeholder="Nhập họ tên..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-gray-400 font-semibold">
                Mã phòng riêng
              </label>
              <input
                type="text"
                value={roomCode}
                disabled={inCall}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full rounded-lg bg-[#17181a] border border-white/15 px-3 py-1.5 text-xs font-bold text-white uppercase focus:outline-none focus:border-[#a8c7fa] disabled:opacity-60"
                placeholder="VD: TOAN12-A1"
              />
            </div>

            {myPeerId && (
              <div className="rounded-lg bg-sky-950/50 border border-sky-500/30 px-2.5 py-1.5 text-[11px] text-sky-200">
                ID kết nối của bạn: <strong className="text-yellow-300">{myPeerId}</strong>
              </div>
            )}

            {mode === "peerjs" && (
              <div className="space-y-1 pt-1 border-t border-white/10">
                <label className="text-[11px] text-gray-400 font-semibold">
                  Gọi trực tiếp bằng ID
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={directTargetId}
                    onChange={(e) => setDirectTargetId(e.target.value)}
                    placeholder="Nhập ID người nhận..."
                    className="flex-1 rounded-lg bg-[#17181a] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#a8c7fa]"
                  />
                  <button
                    type="button"
                    onClick={callByDirectId}
                    className="rounded-lg bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Gọi ID
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* KHU VỰC SÂN KHẤU CHÍNH TRÀN TOÀN MÀN HÌNH (100dvh - Header - BottomBar) */}
      <div className="flex-1 min-h-0 flex flex-col relative bg-[#131314] overflow-hidden">
        {/* Thanh nổi: Đồng hồ Hẹn giờ + Người đang giơ tay (tự tránh thanh công cụ D10π khi đang mở bảng) */}
        {(timerSecondsLeft > 0 || attendance.some((a) => a.raisedHand)) && (
          <div
            className={
              "pointer-events-none absolute z-30 flex flex-wrap items-center gap-2 " +
              (boardLayout === "video"
                ? "top-3 left-4"
                : "bottom-3 left-20")
            }
          >
            {timerSecondsLeft > 0 && (
              <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-slate-900/90 border border-violet-400/60 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xl">
                <Timer className="w-4 h-4 text-violet-400 animate-pulse" />
                <span className="font-mono text-sm">
                  {formatRecTimer(timerSecondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={handleStopTimer}
                  className="text-gray-400 hover:text-rose-400 cursor-pointer"
                  title="Tắt hẹn giờ"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {attendance
              .filter((a) => a.raisedHand)
              .map((a) => (
                <div
                  key={`hand-${a.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 border border-emerald-300/60 px-3 py-1.5 text-xs font-bold text-white shadow-lg"
                >
                  <Hand className="w-3.5 h-3.5 text-amber-200" />
                  <span>{a.name}</span>
                </div>
              ))}
          </div>
        )}

        {/* Emoji cảm xúc bay lên màn hình (giống Google Meet ảnh 3) */}
        {floatingReactions.length > 0 && (
          <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 h-56 overflow-hidden">
            {floatingReactions.map((rx) => (
              <div
                key={rx.id}
                style={{ left: `${rx.leftPct}%` }}
                className="absolute bottom-2 flex flex-col items-center animate-bounce"
              >
                <span className="text-3xl drop-shadow-lg">{rx.emoji}</span>
                <span className="rounded-full bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 mt-0.5">
                  {rx.sender}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Dòng Phụ đề trực tiếp tiếng Việt (giống Google Meet ảnh 4) */}
        {captionsOn && liveCaptionText && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-2xl px-4">
            <div className="rounded-xl bg-black/80 backdrop-blur-md border border-white/15 px-4 py-2 text-xs sm:text-sm text-white text-center shadow-2xl">
              <span className="text-sky-300 font-bold mr-2">{userName}:</span>
              <span>{liveCaptionText}</span>
            </div>
          </div>
        )}

        {/* Thẻ nổi "Cuộc họp đã sẵn sàng" góc dưới trái (giống Google Meet — đóng gọn bằng nút X) */}
        {showReadyCard && !inCall && !isJoinedJitsi && boardLayout === "video" && (
          <div className="absolute bottom-16 left-6 z-30 w-72 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                Lớp học đã sẵn sàng
              </h3>
              <button
                type="button"
                onClick={() => setShowReadyCard(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={copyInviteLink}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs py-2.5 px-4 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{copiedLink ? "Đã sao chép link mời!" : "Thêm học sinh khác"}</span>
            </button>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Hoặc chia sẻ đường liên kết lớp học này cho học sinh muốn tham gia:
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-2 text-[11px] font-mono text-slate-800">
              <span className="truncate">
                lms.d10hub.io.vn/live-class?room={normalizeRoomKey(roomCode)}
              </span>
              <button
                type="button"
                onClick={copyInviteLink}
                className="text-slate-600 hover:text-[#1a73e8] shrink-0 cursor-pointer"
                title="Sao chép liên kết"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      {boardLayout === "board" ? (
        <div className="flex-1 min-h-0 p-2.5 md:p-3 bg-[#131314] flex gap-3 overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <MathBoard
              roomTitle={currentClassTitle}
              isFullscreen={isBoardFullscreen}
              isRecording={isRecording}
              onToggleFullscreen={() => setIsBoardFullscreen((v) => !v)}
              onDocChange={handleBroadcastBoardDoc}
              externalDoc={incomingBoardDoc}
            />
          </div>
          {activeDrawer && (
            <div className="w-[340px] shrink-0 h-full overflow-hidden">
              {renderRightDrawer()}
            </div>
          )}
        </div>
      ) : boardLayout === "split" ? (
        <div className="flex-1 min-h-0 p-2.5 md:p-3 flex flex-col xl:flex-row gap-3 bg-[#131314] overflow-hidden">
          {/* BẢNG GIẢNG TOÁN TƯƠNG TÁC CHUẨN Qπote */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            <MathBoard
              roomTitle={currentClassTitle}
              isFullscreen={isBoardFullscreen}
              isRecording={isRecording}
              onToggleFullscreen={() => setIsBoardFullscreen((v) => !v)}
              onDocChange={handleBroadcastBoardDoc}
              externalDoc={incomingBoardDoc}
            />
          </div>

          {/* CỘT PHẢI: VIDEO NHỎ + NGĂN CÔNG CỤ / NỀN & HIỆU ỨNG CHUẨN GOOGLE MEET */}
          <div className="w-full xl:w-[340px] shrink-0 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            {mode === "peerjs" ? (
              <>
                <div className="space-y-2 shrink-0">
                  <div className="relative bg-[#0f4c43] border border-white/15 rounded-xl overflow-hidden aspect-video flex items-center justify-center shadow-lg">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className={
                        "w-full h-full object-cover " +
                        (hasLiveLocalVideo ? "opacity-100" : "opacity-0")
                      }
                    />
                    <div className="absolute top-2 right-2 z-30">
                      <LiveBroadcastBug
                        isLive={inCall}
                        isRecording={isRecording}
                        compact
                      />
                    </div>
                    {!hasLiveLocalVideo && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#0f5146] to-[#082f2a] p-3 text-center">
                        <div className="w-12 h-12 rounded-full bg-[#00897b] text-white font-black text-xl flex items-center justify-center shadow mb-1.5">
                          {myInitial}
                        </div>
                        <p className="text-[11px] text-teal-100/85">
                          Bấm <strong>Vào gọi</strong> ở thanh dưới để bật Camera
                        </p>
                      </div>
                    )}
                    <div className="absolute bottom-1.5 left-1.5 bg-black/65 px-2 py-0.5 rounded text-[10px] font-bold text-white">
                      {userName} {!micEnabled ? "🔇" : ""}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveDrawer(
                          activeDrawer === "effects" ? null : "effects"
                        )
                      }
                      className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 hover:bg-[#1a73e8] text-white flex items-center justify-center transition cursor-pointer"
                      title="Nền và hiệu ứng"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {remoteStreams.map((remote) => (
                    <RemoteVideoTile
                      key={remote.peerId}
                      item={remote}
                      isRecording={isRecording}
                    />
                  ))}
                </div>

                {activeDrawer && (
                  <div className="flex-1 min-h-0 overflow-hidden">
                    {renderRightDrawer()}
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-2.5 flex-1 min-h-0 overflow-hidden">
                <div className="relative bg-gray-900 border border-white/10 rounded-xl overflow-hidden flex flex-col min-h-[240px] shrink-0">
                  <div className="absolute top-2 right-2 z-30">
                    <LiveBroadcastBug
                      isLive={isJoinedJitsi}
                      isRecording={isRecording}
                      compact
                    />
                  </div>
                  {!isJoinedJitsi ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-5 text-center space-y-3">
                      <div className="w-12 h-12 bg-emerald-900/40 text-emerald-400 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-sm text-white">
                        Phòng Jitsi lớp đông
                      </h3>
                      <p className="text-xs text-gray-400">
                        Vừa nói chuyện Jitsi ở đây vừa viết Vở số Toán–Lý–Hóa bên trái.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsJoinedJitsi(true)}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                      >
                        Tham gia Jitsi ngay
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 w-full h-full min-h-[240px]">
                      <JitsiMeeting
                        domain="meet.jit.si"
                        roomName={currentJitsiRoomName}
                        configOverwrite={{
                          startWithAudioMuted: false,
                          disableModeratorIndicator: true,
                          startScreenSharing: false,
                          enableEmailInStats: false,
                          prejoinPageEnabled: false,
                        }}
                        userInfo={{
                          displayName: userName,
                          email: "hocsinh@diem10.edu.vn",
                        }}
                        getIFrameRef={(iframeRef) => {
                          iframeRef.style.height = "100%";
                          iframeRef.style.width = "100%";
                        }}
                      />
                    </div>
                  )}
                </div>

                {activeDrawer && (
                  <div className="flex-1 min-h-0 overflow-hidden">
                    {renderRightDrawer()}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : mode === "peerjs" ? (
        /* SÂN KHẤU VIDEO TRÀN TOÀN MÀN HÌNH THÍCH ỨNG CHUẨN GOOGLE MEET:
           - 1 mình bạn: Khung của bạn chiếm trọn diện tích trung tâm (hệt ảnh 1 Google Meet)
           - Có 1 người vào: Người kia phóng lớn chiếm sân khấu, khung của bạn tự thu nhỏ thành PiP góc dưới phải
           - Có 2+ người vào: Lưới tự chia đều cân đối cho tất cả thành viên */
        <div className="flex-1 min-h-0 p-3 md:p-4 flex gap-3 bg-[#131314] overflow-hidden">
          <div className="flex-1 min-w-0 h-full relative flex items-center justify-center overflow-hidden">
            {remoteStreams.length === 0 ? (
              /* TRẠNG THÁI 1 NGƯỜI: KHUNG CỦA BẠN CHIẾM PHẦN LỚN DIỆN TÍCH MÀN HÌNH */
              <div className="relative w-full h-full max-w-[1160px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0f5146] via-[#0c423a] to-[#082c27] border border-white/10 shadow-2xl flex items-center justify-center">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className={
                    "w-full h-full object-cover " +
                    (hasLiveLocalVideo ? "opacity-100" : "opacity-0")
                  }
                />

                {/* Logo truyền hình ĐIỂM 10⁺ / ONLINE góc trên phải */}
                <div className="absolute top-3.5 right-3.5 z-30">
                  <LiveBroadcastBug isLive={inCall} isRecording={isRecording} />
                </div>

                {/* Giao diện chờ / tắt cam giống ảnh 1 Google Meet (Vòng tròn chữ cái chính giữa) */}
                {!hasLiveLocalVideo && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                    <div className="w-24 h-24 md:w-28 md:h-28 rounded-full bg-[#00897b] text-white font-bold text-4xl md:text-5xl flex items-center justify-center shadow-2xl ring-4 ring-white/10">
                      {myInitial}
                    </div>
                    {!inCall && (
                      <p className="mt-5 text-xs sm:text-sm text-teal-100/75 max-w-md">
                        Bấm nút <strong className="text-white">Vào gọi</strong> ở thanh dưới hoặc mở{" "}
                        <strong className="text-[#a8c7fa]">Nền và hiệu ứng</strong> góc phải để bật camera
                      </p>
                    )}
                  </div>
                )}

                {/* Tên người gọi góc dưới trái giống hệt Google Meet */}
                <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 rounded-lg bg-black/45 backdrop-blur-xs px-3 py-1.5 text-sm font-semibold text-white">
                  <span>{userName}</span>
                  {!micEnabled && <span title="Micro đang tắt">🔇</span>}
                </div>

                {/* Nút nổi mở nhanh Nền và hiệu ứng góc dưới phải */}
                <button
                  type="button"
                  onClick={() =>
                    setActiveDrawer(
                      activeDrawer === "effects" ? null : "effects"
                    )
                  }
                  className={
                    "absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold backdrop-blur-md border transition cursor-pointer shadow-lg " +
                    (activeDrawer === "effects" ||
                    isVideoEffectsActive(videoEffects)
                      ? "bg-[#a8c7fa] text-[#062e6f] border-[#a8c7fa]"
                      : "bg-black/55 hover:bg-black/75 text-white border-white/15")
                  }
                  title="Chọn nền ảo, làm mờ, bộ lọc, làm mịn da & trang điểm"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Nền và hiệu ứng</span>
                </button>
              </div>
            ) : remoteStreams.length === 1 ? (
              /* TRẠNG THÁI 2 NGƯỜI (1-1): NGƯỜI KIA PHÓNG LỚN TRÀN SÂN KHẤU, KHUNG CỦA BẠN TỰ THU NHỎ GÓC DƯỚI PHẢI */
              <div className="relative w-full h-full max-w-[1220px] rounded-2xl overflow-hidden shadow-2xl">
                {remoteStreams[0] && (
                  <RemoteVideoTile
                    item={remoteStreams[0]}
                    isRecording={isRecording}
                    className="w-full h-full"
                  />
                )}

                {/* Ô camera của bạn tự thu nhỏ gọn gàng khi có người vào phòng */}
                <div className="absolute bottom-4 right-4 z-30 w-44 sm:w-60 aspect-video rounded-xl overflow-hidden bg-[#0f4c43] border-2 border-white/25 shadow-2xl">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={
                      "w-full h-full object-cover " +
                      (hasLiveLocalVideo ? "opacity-100" : "opacity-0")
                    }
                  />
                  {!hasLiveLocalVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0f4c43]">
                      <div className="w-12 h-12 rounded-full bg-[#00897b] text-white font-bold text-xl flex items-center justify-center">
                        {myInitial}
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-1.5 left-2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                    {userName} (Bạn) {!micEnabled ? "🔇" : ""}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveDrawer(
                        activeDrawer === "effects" ? null : "effects"
                      )
                    }
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-[#1a73e8] text-white flex items-center justify-center transition cursor-pointer"
                    title="Nền và hiệu ứng"
                  >
                    <Wand2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              /* TRẠNG THÁI NHÓM 3–6 NGƯỜI: LƯỚI TỰ CHIA ĐỀU CÂN ĐỐI */
              <div
                className={
                  "w-full h-full grid gap-3 auto-rows-fr " +
                  (remoteStreams.length <= 3
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-2 lg:grid-cols-3")
                }
              >
                {remoteStreams.map((remote) => (
                  <RemoteVideoTile
                    key={remote.peerId}
                    item={remote}
                    isRecording={isRecording}
                    className="w-full h-full"
                  />
                ))}

                {/* Ô của bạn tự thu nhỏ thành 1 ô cân đối trong lưới */}
                <div className="relative bg-[#0f4c43] border border-white/15 rounded-2xl overflow-hidden flex items-center justify-center shadow-lg">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={
                      "w-full h-full object-cover " +
                      (hasLiveLocalVideo ? "opacity-100" : "opacity-0")
                    }
                  />
                  <div className="absolute top-2.5 right-2.5 z-30">
                    <LiveBroadcastBug
                      isLive={inCall}
                      isRecording={isRecording}
                      compact
                    />
                  </div>
                  {!hasLiveLocalVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0f4c43]">
                      <div className="w-16 h-16 rounded-full bg-[#00897b] text-white font-bold text-2xl flex items-center justify-center shadow">
                        {myInitial}
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-2.5 left-2.5 bg-black/60 px-2.5 py-1 rounded-lg text-xs font-bold text-white">
                    {userName} (Bạn) {!micEnabled ? "🔇" : ""}
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeDrawer && (
            <div className="w-[340px] shrink-0 h-full overflow-hidden">
              {renderRightDrawer()}
            </div>
          )}
        </div>
      ) : (
        /* CHẾ ĐỘ 2: PHÒNG HỌC LỚN JITSI + LOGO TRUYỀN HÌNH ĐIỂM 10⁺ / ONLINE */
        <div className="flex-1 min-h-0 w-full flex gap-3 p-3 bg-[#131314] overflow-hidden">
          <div className="flex-1 min-w-0 h-full rounded-2xl overflow-hidden flex items-center justify-center bg-black relative border border-white/10">
            <div className="absolute top-3 right-3 z-30">
              <LiveBroadcastBug
                isLive={isJoinedJitsi}
                isRecording={isRecording}
              />
            </div>
            {!isJoinedJitsi ? (
              <div className="text-center p-8 bg-[#202124] rounded-2xl border border-[#3c4043] shadow-2xl max-w-md w-full m-4">
                <div className="w-20 h-20 bg-blue-900/50 text-blue-400 rounded-full flex items-center justify-center mx-auto mb-5">
                  <svg
                    className="w-10 h-10"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Chuẩn bị vào lớp đông Jitsi
                </h2>
                <p className="text-yellow-300 font-semibold text-sm mb-2">
                  {currentClassTitle}
                </p>
                <p className="text-gray-400 text-sm mb-6">
                  Bạn sẽ tham gia với tên:{" "}
                  <strong className="text-white">{userName}</strong>. Vui lòng
                  kiểm tra camera và micro trước khi vào lớp.
                </p>
                <button
                  type="button"
                  onClick={() => setIsJoinedJitsi(true)}
                  className="w-full bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold py-3 rounded-xl transition text-base shadow-lg cursor-pointer"
                >
                  Tham gia ngay
                </button>
              </div>
            ) : (
              <div className="absolute inset-0 w-full h-full">
                <JitsiMeeting
                  domain="meet.jit.si"
                  roomName={currentJitsiRoomName}
                  configOverwrite={{
                    startWithAudioMuted: false,
                    disableModeratorIndicator: true,
                    startScreenSharing: false,
                    enableEmailInStats: false,
                    prejoinPageEnabled: false,
                  }}
                  interfaceConfigOverwrite={{
                    DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
                    SHOW_CHROME_EXTENSION_BANNER: false,
                    TOOLBAR_BUTTONS: [
                      "microphone",
                      "camera",
                      "closedcaptions",
                      "desktop",
                      "fullscreen",
                      "fodeviceselection",
                      "hangup",
                      "profile",
                      "chat",
                      "recording",
                      "livestreaming",
                      "etherpad",
                      "sharedvideo",
                      "settings",
                      "raisehand",
                      "videoquality",
                      "filmstrip",
                      "invite",
                      "feedback",
                      "stats",
                      "shortcuts",
                      "tileview",
                      "videobackgroundblur",
                      "download",
                      "help",
                      "mute-everyone",
                    ],
                  }}
                  userInfo={{
                    displayName: userName,
                    email: "hocsinh@diem10.edu.vn",
                  }}
                  getIFrameRef={(iframeRef) => {
                    iframeRef.style.height = "100%";
                    iframeRef.style.width = "100%";
                  }}
                />
              </div>
            )}
          </div>
          {activeDrawer && (
            <div className="w-[340px] shrink-0 h-full overflow-hidden">
              {renderRightDrawer()}
            </div>
          )}
        </div>
      )}
      </div>

      {/* THANH ĐIỀU KHIỂN ĐÁY CHUẨN GOOGLE MEET */}
      <MeetBottomBar
        roomCode={normalizeRoomKey(roomCode)}
        mode={mode}
        inCall={inCall}
        micEnabled={micEnabled}
        camEnabled={camEnabled}
        screenSharing={screenSharing}
        captionsOn={captionsOn}
        handRaised={myHandRaised}
        isRecording={isRecording}
        recordingText={formatRecTimer(recordingSec)}
        boardLayout={boardLayout}
        activeDrawer={activeDrawer}
        allowReactions={hostControls.allowReactions}
        allowScreenShare={hostControls.allowScreenShare}
        allowMic={hostControls.allowMic}
        onStartCall={() => void startCall(true)}
        onHangUp={hangUpAll}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleScreenShare={() => void toggleScreenShare()}
        onSendReaction={handleSendReaction}
        onToggleCaptions={handleToggleCaptions}
        onToggleHand={handleToggleRaiseHand}
        onToggleRecording={() => void toggleLocalRecording()}
        onChangeLayout={setBoardLayout}
        onToggleFullscreen={() => setIsBoardFullscreen((v) => !v)}
        onOpenPiP={() => void handleOpenPiP()}
        onStartQuickTimer={handleStartTimer}
        onSelectDrawer={setActiveDrawer}
      />
    </div>
  );
}

function RemoteVideoTile({
  item,
  isRecording,
  className = "aspect-video",
}: {
  item: RemotePeerStream;
  isRecording: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && item.stream) {
      videoRef.current.srcObject = item.stream;
    }
  }, [item.stream]);

  return (
    <div
      className={
        "relative bg-[#17181a] border border-emerald-500/40 rounded-2xl overflow-hidden flex items-center justify-center shadow-xl " +
        className
      }
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute top-3 right-3 z-30">
        <LiveBroadcastBug isLive isRecording={isRecording} compact />
      </div>
      <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-xs px-3 py-1 rounded-lg text-xs font-bold text-emerald-300">
        🟢 {item.displayName}
      </div>
    </div>
  );
}
