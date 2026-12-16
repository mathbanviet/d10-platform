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
  Square,
  Timer,
  UserPlus,
  Users,
  Video,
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
    "split"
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
  const [activeDrawer, setActiveDrawer] = useState<MeetSideDrawer>("chat");
  const [showReadyCard, setShowReadyCard] = useState(true);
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

  // Dọn dẹp nhận diện giọng nói khi thoát trang
  useEffect(() => {
    return () => {
      speechRecRef.current?.stop();
    };
  }, []);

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
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo,
      });
      localStreamRef.current = stream;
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
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !micEnabled;
    });
    setMicEnabled(!micEnabled);
  };

  const toggleCam = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = !camEnabled;
    });
    setCamEnabled(!camEnabled);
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

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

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

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col font-sans text-white">
      {/* THANH HEADER ĐỒNG BỘ THƯƠNG HIỆU ĐIỂM 10+ */}
      <div className="bg-gradient-to-r from-[#004f85] via-[#0072bc] to-[#0284c7] text-white px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm z-10 border-b border-sky-700/50">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            onClick={() => hangUpAll()}
            className="text-gray-400 hover:text-white transition"
            title="Về trang chủ"
          >
            <svg
              className="w-6 h-6"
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
          <div>
            <h1 className="font-bold text-base md:text-lg leading-tight">
              {currentClassTitle}
            </h1>
            <p className="text-xs text-green-400 flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span>{statusText}</span>
              {myPeerId && (
                <span className="text-yellow-300 font-semibold">
                  • ID của bạn: {myPeerId}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Cụm chuyển đổi giữa Gọi Nhanh PeerJS và Phòng Học Jitsi + Nút Tài liệu */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-900/40 p-1 rounded-lg border border-white/20">
            <button
              type="button"
              onClick={() => {
                setIsJoinedJitsi(false);
                setMode("peerjs");
              }}
              className={
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                (mode === "peerjs"
                  ? "bg-white text-[#005896] shadow-2xs"
                  : "text-sky-100 hover:text-white")
              }
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Gọi Web-to-Web (1–1 / Nhóm)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                hangUpAll();
                setMode("jitsi");
              }}
              className={
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                (mode === "jitsi"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-sky-100 hover:text-white")
              }
            >
              <Users className="w-3.5 h-3.5" />
              <span>Phòng Học Jitsi (Lớp Lớn)</span>
            </button>
          </div>

          <div className="flex items-center bg-slate-900/40 p-1 rounded-lg border border-white/20">
            <button
              type="button"
              onClick={() => setBoardLayout("split")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                (boardLayout === "split"
                  ? "bg-amber-400 text-slate-950 shadow-2xs"
                  : "text-sky-100 hover:text-white")
              }
              title="Vừa giảng trên Bảng Toán vừa hiện Video/Chat"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Bảng + Video</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardLayout("board")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                (boardLayout === "board"
                  ? "bg-amber-400 text-slate-950 shadow-2xs"
                  : "text-sky-100 hover:text-white")
              }
              title="Mở rộng Bảng giảng Toán toàn màn hình (dạy chiếu F5)"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Chỉ Bảng</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardLayout("video")}
              className={
                "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                (boardLayout === "video"
                  ? "bg-amber-400 text-slate-950 shadow-2xs"
                  : "text-sky-100 hover:text-white")
              }
              title="Chỉ hiện màn hình Video / Jitsi"
            >
              <Video className="w-3.5 h-3.5" />
              <span>Chỉ Video</span>
            </button>
          </div>

          <button
            type="button"
            onClick={copyInviteLink}
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white px-3.5 py-2 rounded-lg font-semibold text-xs transition cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? "Đã chép Link" : "Copy Link Lớp"}</span>
          </button>

          <Link
            href="/tri-thuc"
            className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 rounded-lg font-bold text-xs transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Tài liệu buổi học</span>
          </Link>
        </div>
      </div>

      {/* THANH CÔNG CỤ CHỌN LỚP & NÚT GỌI THOẠI / GỌI VIDEO / CÚP MÁY */}
      <div className="bg-gray-800/70 border-b border-gray-700 px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-300 font-semibold">Chọn lớp:</span>
          <select
            value={roomCode}
            disabled={inCall}
            onChange={(e) => {
              setRoomCode(e.target.value);
              setIsJoinedJitsi(false);
            }}
            className="bg-gray-900 border border-gray-600 rounded-lg px-3 py-1.5 text-xs font-bold text-yellow-300 focus:outline-none cursor-pointer disabled:opacity-60"
          >
            {PRESET_CLASSES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="flex items-center bg-gray-900 border border-gray-600 rounded-lg px-2.5 py-1">
            <span className="text-[11px] text-gray-400 mr-1.5">Mã riêng:</span>
            <input
              type="text"
              value={roomCode}
              disabled={inCall}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="bg-transparent text-xs font-bold text-white w-28 focus:outline-none uppercase disabled:opacity-60"
              placeholder="Nhập mã..."
            />
          </div>

          <div className="flex items-center bg-gray-900 border border-gray-600 rounded-lg px-2.5 py-1">
            <span className="text-[11px] text-gray-400 mr-1.5">Tên bạn:</span>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="bg-transparent text-xs font-bold text-emerald-300 w-36 focus:outline-none"
              placeholder="Nhập họ tên..."
            />
          </div>
        </div>

        {/* CỤM NÚT GHI HÌNH 60FPS + GỌI THOẠI / GỌI VIDEO / CÚP MÁY */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleLocalRecording()}
            className={
              "inline-flex items-center gap-1.5 font-bold px-3.5 py-2 rounded-lg text-xs shadow transition cursor-pointer " +
              (isRecording
                ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse"
                : "bg-gray-900 hover:bg-gray-700 border border-rose-500/50 text-rose-300")
            }
            title="Ghi hình bài giảng + giọng nói 60fps miễn phí lưu trực tiếp về máy (0đ server)"
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Dừng ghi ({formatRecTimer(recordingSec)})</span>
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                <span>Ghi hình 60fps</span>
              </>
            )}
          </button>

          {mode === "peerjs" && (
            <>
              {!inCall ? (
                <>
                  <button
                    type="button"
                    onClick={() => startCall(false)}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-lg text-xs md:text-sm shadow transition cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>Gọi thoại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startCall(true)}
                    className="inline-flex items-center gap-1.5 bg-[#0072bc] hover:bg-[#0284c7] text-white font-bold px-4 py-2 rounded-lg text-xs md:text-sm shadow transition cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    <span>Gọi video</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={
                      "px-3 py-1.5 rounded-lg text-xs font-bold transition " +
                      (micEnabled
                        ? "bg-gray-700 hover:bg-gray-600 text-white"
                        : "bg-amber-600 text-white")
                    }
                  >
                    {micEnabled ? "🎙️ Tắt Mic" : "🔇 Bật Mic"}
                  </button>
                  <button
                    type="button"
                    onClick={toggleCam}
                    className={
                      "px-3 py-1.5 rounded-lg text-xs font-bold transition " +
                      (camEnabled
                        ? "bg-gray-700 hover:bg-gray-600 text-white"
                        : "bg-amber-600 text-white")
                    }
                  >
                    {camEnabled ? "📷 Tắt Cam" : "🚫 Bật Cam"}
                  </button>
                  <button
                    type="button"
                    onClick={toggleScreenShare}
                    className={
                      "px-3 py-1.5 rounded-lg text-xs font-bold transition " +
                      (screenSharing
                        ? "bg-purple-600 text-white"
                        : "bg-gray-700 hover:bg-gray-600 text-cyan-300")
                    }
                  >
                    {screenSharing ? "🖥️ Dừng chia sẻ" : "🖥️ Chia sẻ màn hình"}
                  </button>
                  <button
                    type="button"
                    onClick={hangUpAll}
                    className="bg-red-500 hover:bg-red-600 text-white font-bold px-4 py-1.5 rounded-lg text-xs md:text-sm shadow transition cursor-pointer"
                  >
                    ☎️ Cúp máy
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* KHU VỰC HIỂN THỊ CHÍNH (CÓ OVERLAY EMOJI BAY · PHỤ ĐỀ · HẸN GIỜ · GIƠ TAY · THẺ MỜI HỌP) */}
      <div className="flex-1 flex flex-col relative bg-gray-950">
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

        {/* Thẻ nổi "Cuộc họp đã sẵn sàng" góc dưới trái (giống Google Meet ảnh 1 — đóng gọn bằng nút X) */}
        {showReadyCard && !inCall && !isJoinedJitsi && boardLayout === "video" && (
          <div className="absolute bottom-4 left-4 z-30 w-72 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-4 space-y-3">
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
        <div className="flex-1 p-3 md:p-4 bg-gray-950 flex flex-col">
          <MathBoard
            roomTitle={currentClassTitle}
            isFullscreen={isBoardFullscreen}
            isRecording={isRecording}
            onToggleFullscreen={() => setIsBoardFullscreen((v) => !v)}
            onDocChange={handleBroadcastBoardDoc}
            externalDoc={incomingBoardDoc}
          />
        </div>
      ) : boardLayout === "split" ? (
        <div className="flex-1 p-3 md:p-4 grid grid-cols-1 xl:grid-cols-12 gap-4 bg-gray-950">
          {/* BẢNG GIẢNG TOÁN TƯƠNG TÁC CHUẨN Qπote (9/12 CỘT) */}
          <div className="xl:col-span-9 flex flex-col min-h-[580px]">
            <MathBoard
              roomTitle={currentClassTitle}
              isFullscreen={isBoardFullscreen}
              isRecording={isRecording}
              onToggleFullscreen={() => setIsBoardFullscreen((v) => !v)}
              onDocChange={handleBroadcastBoardDoc}
              externalDoc={incomingBoardDoc}
            />
          </div>

          {/* CỘT PHẢI (3/12 CỘT): VIDEO + NGĂN CÔNG CỤ CHUẨN GOOGLE MEET */}
          <div className="xl:col-span-3 flex flex-col gap-3 min-h-[540px]">
            {mode === "peerjs" ? (
              <>
                <div className="space-y-2.5">
                  <div className="relative bg-black border border-blue-500/60 rounded-xl overflow-hidden aspect-video flex items-center justify-center shadow">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 z-30">
                      <LiveBroadcastBug
                        isLive={inCall}
                        isRecording={isRecording}
                        compact
                      />
                    </div>
                    {!inCall && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 p-3 text-center">
                        <p className="text-xs font-bold text-white">
                          Camera của bạn ({userName})
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Bấm <strong>Vào gọi</strong> ở thanh dưới để kết nối &amp; đồng bộ bảng
                        </p>
                      </div>
                    )}
                    <div className="absolute bottom-1.5 left-1.5 bg-black/70 px-2 py-0.5 rounded text-[10px] font-bold text-yellow-300">
                      🟢 {userName} {!micEnabled ? "🔇" : ""}
                    </div>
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
                  <LiveClassroomTools
                    activeDrawer={activeDrawer}
                    onClose={() => setActiveDrawer(null)}
                    roomTitle={currentClassTitle}
                    roomCode={normalizeRoomKey(roomCode)}
                    userName={userName}
                    participantCount={remoteStreams.length + 1}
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
                )}
              </>
            ) : (
              <div className="flex flex-col gap-3 flex-1">
                <div className="relative bg-gray-900 border border-gray-700 rounded-xl overflow-hidden flex flex-col min-h-[290px]">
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
                    <div className="flex-1 w-full h-full min-h-[290px]">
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
                  <LiveClassroomTools
                    activeDrawer={activeDrawer}
                    onClose={() => setActiveDrawer(null)}
                    roomTitle={currentClassTitle}
                    roomCode={normalizeRoomKey(roomCode)}
                    userName={userName}
                    participantCount={attendance.length}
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
                )}
              </div>
            )}
          </div>
        </div>
      ) : mode === "peerjs" ? (
        <div className="flex-1 p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-5 bg-gray-950">
          {/* LƯỚI VIDEO P2P */}
          <div className={activeDrawer ? "lg:col-span-3 space-y-4" : "lg:col-span-4 space-y-4"}>
            <div
              className={
                "grid gap-4 " +
                (remoteStreams.length <= 1
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3")
              }
            >
              {/* Camera của bạn */}
              <div className="relative bg-black border-2 border-blue-500/60 rounded-2xl overflow-hidden aspect-video flex items-center justify-center shadow-lg">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 z-30">
                  <LiveBroadcastBug isLive={inCall} isRecording={isRecording} />
                </div>
                {!inCall && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0f4c43] p-4 text-center">
                    <div className="w-20 h-20 rounded-full bg-teal-600 text-white font-black text-3xl flex items-center justify-center shadow-lg mb-3">
                      {userName.trim().charAt(0).toUpperCase() || "Đ"}
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      {userName}
                    </h4>
                    <p className="text-xs text-teal-100/80 mt-1">
                      Bấm nút xanh <strong>Vào gọi</strong> ở thanh đáy màn hình để bật Mic &amp; Camera
                    </p>
                  </div>
                )}
                <div className="absolute bottom-2.5 left-2.5 bg-black/65 px-3 py-1 rounded-lg text-xs font-bold text-white">
                  {userName} (Bạn) {!micEnabled ? "🔇" : ""}
                </div>
              </div>

              {remoteStreams.map((remote) => (
                <RemoteVideoTile
                  key={remote.peerId}
                  item={remote}
                  isRecording={isRecording}
                />
              ))}

              {remoteStreams.length === 0 && (
                <div className="bg-gray-900/70 border-2 border-dashed border-gray-700 rounded-2xl aspect-video flex flex-col items-center justify-center p-6 text-center">
                  <div className="text-3xl mb-2">📡</div>
                  <h4 className="font-bold text-sm text-gray-200">
                    Người bên kia / Học sinh trong phòng
                  </h4>
                  <p className="text-xs text-gray-400 mt-1.5 max-w-sm leading-relaxed">
                    Chỉ cần mở trang này trên máy thứ 2, chọn cùng lớp{" "}
                    <strong className="text-yellow-300">{roomCode}</strong> rồi bấm{" "}
                    <strong>Vào gọi</strong> là 2 bên tự động kết nối!
                  </p>

                  <div className="mt-4 flex items-center gap-2 w-full max-w-xs">
                    <input
                      type="text"
                      value={directTargetId}
                      onChange={(e) => setDirectTargetId(e.target.value)}
                      placeholder="Hoặc nhập ID người nhận..."
                      className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={callByDirectId}
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Gọi ID
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {activeDrawer && (
            <div className="flex flex-col h-[500px] lg:h-auto">
              <LiveClassroomTools
                activeDrawer={activeDrawer}
                onClose={() => setActiveDrawer(null)}
                roomTitle={currentClassTitle}
                roomCode={normalizeRoomKey(roomCode)}
                userName={userName}
                participantCount={remoteStreams.length + 1}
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
            </div>
          )}
        </div>
      ) : (
        /* CHẾ ĐỘ 2: PHÒNG HỌC LỚN JITSI + LOGO TRUYỀN HÌNH ĐIỂM 10⁺ / ONLINE */
        <div className="flex-1 w-full flex items-center justify-center bg-black relative min-h-[72vh]">
          <div className="absolute top-3 right-3 z-30">
            <LiveBroadcastBug
              isLive={isJoinedJitsi}
              isRecording={isRecording}
            />
          </div>
          {!isJoinedJitsi ? (
            <div className="text-center p-8 bg-gray-800 rounded-2xl border border-gray-700 shadow-2xl max-w-md w-full m-4">
              <div className="w-20 h-20 bg-blue-900/50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-10 h-10"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Chuẩn bị vào lớp
              </h2>
              <p className="text-yellow-300 font-semibold text-sm mb-2">
                {currentClassTitle}
              </p>
              <p className="text-gray-400 text-sm mb-6">
                Bạn sẽ tham gia với tên: <strong className="text-white">{userName}</strong>. Vui lòng kiểm tra camera và micro trước khi vào lớp.
              </p>
              <button
                type="button"
                onClick={() => setIsJoinedJitsi(true)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition text-lg shadow-lg shadow-blue-900/20 cursor-pointer"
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
}: {
  item: RemotePeerStream;
  isRecording: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && item.stream) {
      videoRef.current.srcObject = item.stream;
    }
  }, [item.stream]);

  return (
    <div className="relative bg-black border-2 border-green-500/60 rounded-2xl overflow-hidden aspect-video flex items-center justify-center shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute top-2.5 right-2.5 z-30">
        <LiveBroadcastBug isLive isRecording={isRecording} compact />
      </div>
      <div className="absolute bottom-2.5 left-2.5 bg-black/70 px-3 py-1 rounded-lg text-xs font-bold text-green-300">
        🟢 {item.displayName}
      </div>
    </div>
  );
}
