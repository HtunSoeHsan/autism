"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { 
  Smile, Mic, Send, Volume2, Sparkles, X, Play, Maximize2, Minimize2, 
  User, Check, Eye, Expand, Shrink, Brain, ShieldCheck, CheckCircle, MessageSquare, Heart,
  PanelLeft, Plus, History, Settings, LogOut, Bot, ChevronRight, MicOff, Radio, PhoneOff, Music
} from "lucide-react";

// Dynamically load 3D Avatar Canvas & Therapeutic Game Suite (No SSR) with ChunkLoadError Retry Guard
const AvatarCanvas = dynamic(
  () =>
    import("../../components/AvatarCanvas").catch((err) => {
      console.warn("AvatarCanvas dynamic chunk load warning, retrying...", err);
      return import("../../components/AvatarCanvas");
    }),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-purple-300 p-6">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-2" />
        <span className="text-xs font-bold">3D Avatar ဖွင့်နေပါသည်...</span>
      </div>
    ),
  }
);

const TherapeuticGameSuite = dynamic(
  () =>
    import("../../components/TherapeuticGameSuite").catch((err) => {
      console.warn("TherapeuticGameSuite dynamic chunk load warning, retrying...", err);
      return import("../../components/TherapeuticGameSuite");
    }),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-cyan-300 p-6">
        <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-2" />
        <span className="text-xs font-bold">ဂိမ်း ဖွင့်နေပါသည်...</span>
      </div>
    ),
  }
);

interface ChatMessage {
  id: string;
  sender: "companion" | "child";
  text: string;
  timestamp: string;
  suggestionCard?: {
    id: string;
    title: string;
    description: string;
    icon: string;
    type: "air_drumming" | "air_drawing" | "music_tiles" | "memory_match" | "breathing";
  };
}

interface AdminAvatar {
  id: string;
  name: string;
  modelUrl: string;
  thumbnailUrl?: string | null;
  rigType?: string;
  isActive?: boolean;
}

interface AdminAnimation {
  id: string;
  name: string;
  emotion: string;
  glbUrl: string;
  rigType?: string;
}

const AudioWaveVisualizer = ({ isListening }: { isListening: boolean }) => {
  if (!isListening) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 h-8 px-3 py-1 bg-purple-950/80 rounded-full border border-purple-500/50 animate-pulse">
      <span className="text-[11px] font-extrabold text-purple-300 mr-1">Listening</span>
      {[1, 2, 3, 4, 5, 6].map((bar) => (
        <div
          key={bar}
          className="w-1 bg-gradient-to-t from-purple-500 to-pink-400 rounded-full animate-bounce"
          style={{
            height: `${((bar * 5) % 16) + 10}px`,
            animationDelay: `${bar * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
};

function TikTokReelCard({
  item,
  isActive,
  onPrev,
  onNext,
  onToggleLike,
  isLiked,
}: {
  item: any;
  isActive: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleLike: (id: string) => void;
  isLiked: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isActive) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch((err) => console.log("Autoplay error:", err));
      }
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((err) => console.log("Audio autoplay error:", err));
      }
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, [isActive]);

  const isVideo = item.modality === "video" || item.mediaUrl?.endsWith(".mp4") || item.mediaUrl?.endsWith(".webm");
  const isImage = item.modality === "image" || item.mediaUrl?.match(/\.(png|jpg|jpeg|gif|webp)$/i);

  return (
    <div className="group w-full h-full max-w-[440px] snap-start snap-always shrink-0 relative flex items-center justify-center overflow-hidden bg-black shadow-2xl my-auto border-x border-white/5">
      {isVideo ? (
        <video
          ref={videoRef}
          controls
          loop
          playsInline
          src={item.mediaUrl}
          className="w-full h-full object-cover shadow-2xl"
        />
      ) : isImage ? (
        <img src={item.mediaUrl} alt={item.title} className="w-full h-full object-cover shadow-2xl" />
      ) : (
        /* TikTok Audio Spinning Disc Visualizer */
        <div className="w-full h-full bg-gradient-to-b from-[#111326] via-[#090b16] to-[#12142d] flex flex-col items-center justify-center space-y-6 relative">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-44 h-44 rounded-full border border-pink-500/40 animate-ping" />
            <span className="absolute w-36 h-36 rounded-full border border-cyan-400/40 animate-pulse" />
            <div className="w-28 h-28 rounded-full bg-[#161828] border-4 border-slate-700 shadow-2xl flex items-center justify-center animate-spin [animation-duration:8s] relative">
              <div className="w-10 h-10 rounded-full bg-pink-600 border-2 border-white/80 flex items-center justify-center text-xs font-black text-white">
                🎵
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 h-10">
            <span className="w-1.5 h-8 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.4s]" />
            <span className="w-1.5 h-12 bg-pink-500 rounded-full animate-bounce [animation-delay:-0.2s]" />
            <span className="w-1.5 h-6 bg-indigo-400 rounded-full animate-bounce" />
            <span className="w-1.5 h-10 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-7 bg-amber-400 rounded-full animate-bounce [animation-delay:-0.1s]" />
          </div>
          <audio ref={audioRef} controls loop src={item.mediaUrl} className="w-full max-w-xs z-10 opacity-90" />
        </div>
      )}

      {/* OVERLAY: RIGHT SIDE ACTION BUTTONS STACK */}
      <div className="absolute right-3 bottom-14 z-20 flex flex-col items-center gap-4 transition-opacity duration-300">
        <button
          onClick={onPrev}
          className="p-3 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 transition cursor-pointer active:scale-90 shadow-xl"
          title="အရှေ့ ဗီဒီယို (Previous)"
        >
          <ChevronRight className="w-5 h-5 -rotate-90" />
        </button>

        <button
          onClick={() => onToggleLike(item.id)}
          className={`p-3 rounded-full backdrop-blur-md border transition cursor-pointer active:scale-90 shadow-xl flex flex-col items-center ${
            isLiked
              ? "bg-pink-600/90 text-white border-pink-400 shadow-pink-500/40"
              : "bg-black/60 text-slate-200 border-white/20 hover:text-pink-400"
          }`}
          title="ကြိုက်တယ် (Like)"
        >
          <Heart className={`w-5 h-5 ${isLiked ? "fill-white" : ""}`} />
          <span className="text-[9px] font-black mt-0.5">{isLiked ? "1" : "0"}</span>
        </button>

        <button
          onClick={onNext}
          className="p-3 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 transition cursor-pointer active:scale-90 shadow-xl animate-bounce"
          title="နောက် ဗီဒီယို (Next)"
        >
          <ChevronRight className="w-5 h-5 rotate-90 text-cyan-300" />
        </button>

        <div className="w-10 h-10 rounded-full bg-black/80 border-2 border-pink-500/80 shadow-lg flex items-center justify-center animate-spin [animation-duration:5s] mt-1">
          <span className="text-xs">🎵</span>
        </div>
      </div>

      {/* OVERLAY 3: BOTTOM LEFT TITLE & SENSORY TAG (HOVER REVEAL) */}
      <div className="absolute bottom-14 left-3 right-16 z-20 p-2.5 rounded-2xl bg-gradient-to-t from-black/95 via-black/75 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-cyan-300 font-bold bg-cyan-950/90 px-2.5 py-0.5 rounded-full border border-cyan-500/50 shadow shrink-0">
            {item.sensoryTags?.[0] || "Sensory"}
          </span>
          <h3 className="text-sm font-black text-white truncate drop-shadow-md">
            {item.title}
          </h3>
        </div>
      </div>
    </div>
  );
}

export default function ChildDashboardPage() {
  const router = useRouter();
  const [inputText, setInputText] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // ChatGPT Continuous Live Voice Mode State
  const [isLiveVoiceActive, setIsLiveVoiceActive] = useState(false);
  const [isLiveVoiceCompact, setIsLiveVoiceCompact] = useState(false);
  const [liveVoiceStatus, setLiveVoiceStatus] = useState<"listening" | "thinking" | "speaking" | "idle">("idle");
  const [liveVoiceTranscript, setLiveVoiceTranscript] = useState("");
  const isLiveVoiceActiveRef = useRef(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Auth Guard Check: Redirect to /child-login if not logged in
  useEffect(() => {
    const childId = localStorage.getItem("active_child_id");
    if (!childId) {
      router.push("/child-login");
    }
  }, [router]);

  // Child Logout Handler
  const handleChildLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("active_child_token");
      localStorage.removeItem("active_child_id");
      localStorage.removeItem("active_child_name");
      localStorage.removeItem("active_child_profile");
      localStorage.removeItem("active_child_prefs");
      router.push("/child-login");
    }
  };

  // Full Screen Mode Toggle Handler
  const toggleFullScreen = () => {
    if (typeof document !== "undefined") {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch((err) => {
          console.warn("Fullscreen request error:", err);
        });
        setIsFullscreen(true);
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
        setIsFullscreen(false);
      }
    }
  };

  // Chat Conversation History State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m-1",
      sender: "companion",
      text: "မင်္ဂလာပါကွာ! ငါက မင်းရဲ့ Harmony AI ကစားဖော် လမ်းပြပါ။ ဒီနေ့ ဘာတွေ ခံစားရလဲ? ၃D Avatar ကို လှုပ်ရှားခိုင်းမလား သို့မဟုတ် တီးဝိုင်းဗုံတီး ကစားမလား?",
      timestamp: "09:00 AM",
      suggestionCard: {
        id: "game_air_drumming",
        title: "🥁 Air Drumming Stage",
        description: "လေထဲတွင် လက်နှစ်ဖက်ဖြင့် ၆ မျိုးစုံ တီဝိုင်းဗုံတီးပါ",
        icon: "🥁",
        type: "air_drumming"
      }
    }
  ]);

  // Claude-Style Side Panel States
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);
  const [sidePanelMode, setSidePanelMode] = useState<"avatar" | "game" | "media">("avatar");
  const [sidePanelState, setSidePanelState] = useState<"split" | "maximized">("split");
  const [activeGameId, setActiveGameId] = useState<string | null>("game_air_drumming");
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);

  // Child Media Gallery States (Caregiver Assigned Media & TikTok Shorts Feed)
  const [isChildMediaGalleryOpen, setIsChildMediaGalleryOpen] = useState(false);
  const [childMediaList, setChildMediaList] = useState<any[]>([]);
  const [selectedChildMediaItem, setSelectedChildMediaItem] = useState<any | null>(null);
  const [mediaLikedState, setMediaLikedState] = useState<{ [id: string]: boolean }>({});

  const handleNextTikTokMedia = () => {
    if (childMediaList.length === 0) return;
    const currentIndex = childMediaList.findIndex(m => m.id === selectedChildMediaItem?.id);
    const nextIndex = (currentIndex + 1) % childMediaList.length;
    setSelectedChildMediaItem(childMediaList[nextIndex]);
  };

  const handlePrevTikTokMedia = () => {
    if (childMediaList.length === 0) return;
    const currentIndex = childMediaList.findIndex(m => m.id === selectedChildMediaItem?.id);
    const prevIndex = (currentIndex - 1 + childMediaList.length) % childMediaList.length;
    setSelectedChildMediaItem(childMediaList[prevIndex]);
  };

  const toggleLikeMedia = (id: string) => {
    setMediaLikedState(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSnapScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const scrollTop = container.scrollTop;
    const height = container.clientHeight;
    if (height > 0 && childMediaList.length > 0) {
      const index = Math.round(scrollTop / height);
      if (index >= 0 && index < childMediaList.length) {
        if (selectedChildMediaItem?.id !== childMediaList[index].id) {
          setSelectedChildMediaItem(childMediaList[index]);
        }
      }
    }
  };

  const openChildMediaGallery = () => {
    const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") : null;
    setSidePanelMode("media");
    setIsSidePanelOpen(true);
    setSidePanelState("split");
    if (activeChildId) {
      fetch(`http://localhost:4001/api/child/${activeChildId}/media`)
        .then(res => res.json())
        .then(data => {
          if (data.success && Array.isArray(data.media)) {
            setChildMediaList(data.media);
            if (data.media.length > 0 && !selectedChildMediaItem) {
              setSelectedChildMediaItem(data.media[0]);
            }
          }
        })
        .catch(() => {});
    }
  };

  // REAL BACKEND ADMIN UPLOADED AVATARS & ANIMATIONS STATES
  const [adminAvatars, setAdminAvatars] = useState<AdminAvatar[]>([]);
  const [adminAnimations, setAdminAnimations] = useState<AdminAnimation[]>([]);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string>("/models/avatar.glb");
  const [selectedAvatarName, setSelectedAvatarName] = useState<string>("၃D Avatar");
  const [activeAnimation, setActiveAnimation] = useState<string | null>("idle");

  // Voice Recognition states
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("ပြောရန် မိုက်ခရိုဖုန်းကို နှိပ်ပါ");
  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Caregiver Controls & Bedtime Lock State
  const [childControls, setChildControls] = useState<{
    allowedGames?: string[];
    dailyTimeLimit?: number | null;
    bedtimeLock?: boolean;
    autismLevel?: number | null;
    communicationLevel?: string | null;
    triggers?: string[];
    calmingStrategies?: string[];
  } | null>(null);

  // Child Profile Modal State
  const [showChildProfileModal, setShowChildProfileModal] = useState(false);
  const [isProfileConfirmed, setIsProfileConfirmed] = useState(true);
  const [childProfileData, setChildProfileData] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const rawProf = localStorage.getItem("active_child_profile");
      if (rawProf) {
        try {
          setChildProfileData(JSON.parse(rawProf));
        } catch (e) {}
      }
    }
  }, []);

  useEffect(() => {
    const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") : null;
    if (!activeChildId) return;

    const fetchControls = () => {
      fetch(`http://localhost:4001/api/child/controls/${activeChildId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.controls) {
            setChildControls(data.controls);
          }
        })
        .catch(() => {});
    };

    fetchControls();
    const interval = setInterval(fetchControls, 2000);
    return () => clearInterval(interval);
  }, []);

  // Load Saved Chat History from Backend PostgreSQL Database
  useEffect(() => {
    const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") : null;
    if (!activeChildId) return;

    fetch(`http://localhost:4001/api/children/${activeChildId}/chat-history`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.messages) && data.messages.length > 0) {
          const loadedMsgs: ChatMessage[] = data.messages.map((m: any) => ({
            id: m.id,
            sender: m.sender === "companion" ? "companion" : "child",
            text: m.text,
            timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }));
          setMessages(loadedMsgs);
        }
      })
      .catch((err) => console.warn("Failed to load chat history:", err));
  }, []);

  // Persist Chat Message Helper
  const persistMessageToBackend = async (
    sender: "companion" | "child",
    text: string,
    extra?: { isDangerous?: boolean; aiResponse?: string; alertType?: string }
  ) => {
    const activeChildId = typeof window !== "undefined" ? (localStorage.getItem("active_child_id") || "sample-child-id-123") : "sample-child-id-123";
    if (!activeChildId || !text || !text.trim()) return;
    try {
      await fetch(`http://localhost:4001/api/children/${activeChildId}/chat-history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender,
          text,
          isDangerous: extra?.isDangerous || false,
          aiResponse: extra?.aiResponse,
          alertType: extra?.alertType
        })
      });
    } catch (e) {
      console.warn("Failed to persist chat message:", e);
    }
  };

  // Auto scroll to bottom of chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // FETCH REAL BACKEND UPLOADED AVATARS & ANIMATIONS FROM ADMIN API
  useEffect(() => {
    const fetchAdminAvatarsAndAnimations = async () => {
      try {
        // 1. Fetch Real Admin Uploaded Avatars
        const avRes = await fetch("http://localhost:4001/api/admin/avatars");
        if (avRes.ok) {
          const data = await avRes.json();
          if (Array.isArray(data) && data.length > 0) {
            const formattedAvatars = data.map((item: any) => {
              const fullModelUrl = item.modelUrl.startsWith("/assets/")
                ? `http://localhost:4001${item.modelUrl}`
                : item.modelUrl;
              const fullThumbUrl = item.thumbnailUrl && item.thumbnailUrl.startsWith("/assets/")
                ? `http://localhost:4001${item.thumbnailUrl}`
                : item.thumbnailUrl;
              return {
                id: item.id,
                name: item.name,
                modelUrl: fullModelUrl,
                thumbnailUrl: fullThumbUrl,
                rigType: item.rigType,
                isActive: item.isActive
              };
            });
            setAdminAvatars(formattedAvatars);
            if (formattedAvatars[0]) {
              setSelectedAvatarUrl(formattedAvatars[0].modelUrl);
              setSelectedAvatarName(formattedAvatars[0].name);
            }
          }
        }

        // 2. Fetch Real Admin Uploaded Animations
        const animRes = await fetch("http://localhost:4001/api/admin/animations");
        if (animRes.ok) {
          const animData = await animRes.json();
          if (Array.isArray(animData) && animData.length > 0) {
            const formattedAnims = animData.map((anim: any) => ({
              id: anim.id,
              name: anim.name,
              emotion: anim.emotion,
              glbUrl: anim.glbUrl.startsWith("/assets/")
                ? `http://localhost:4001${anim.glbUrl}`
                : anim.glbUrl,
              rigType: anim.rigType
            }));
            setAdminAnimations(formattedAnims);
          }
        }
      } catch (err) {
        console.warn("Error fetching admin avatars/animations from backend:", err);
      }
    };

    fetchAdminAvatarsAndAnimations();
  }, []);

  // Natural Human Spoken Myanmar Neural Voice Helper (Microsoft Edge TTS via Backend)
  const speakResponse = async (text: string, onEnded?: () => void) => {
    if (!text || !text.trim()) {
      if (onEnded) onEnded();
      return;
    }

    // 1. Try playing high-quality natural Edge Neural Voice from backend API
    try {
      const res = await fetch("http://localhost:4001/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.audio_response) {
          if (currentAudioRef.current) {
            currentAudioRef.current.pause();
          }
          const snd = new Audio(data.audio_response);
          currentAudioRef.current = snd;
          snd.onended = () => {
            if (onEnded) onEnded();
          };
          snd.onerror = () => {
            if (onEnded) onEnded();
          };
          await snd.play();
          return;
        }
      }
    } catch (e) {
      console.warn("Backend TTS fetch error, falling back to Web Speech:", e);
    }

    // 2. Fallback to Web Speech API if backend TTS is unavailable
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "my-MM";
      utterance.rate = 0.9;
      utterance.onend = () => {
        if (onEnded) onEnded();
      };
      utterance.onerror = () => {
        if (onEnded) onEnded();
      };
      window.speechSynthesis.speak(utterance);
    } else {
      if (onEnded) onEnded();
    }
  };

  // Switch Avatar Model & Save to Backend Database
  const handleSelectAvatar = async (avatar: AdminAvatar) => {
    setSelectedAvatarUrl(avatar.modelUrl);
    setSelectedAvatarName(avatar.name);
    setActiveAnimation("idle");
    setSidePanelMode("avatar");
    setIsSidePanelOpen(true);
    setShowAvatarPickerModal(false);

    try {
      await fetch("http://localhost:4001/api/children/sample-child-id-123/avatar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId: avatar.id })
      });
    } catch (e) {
      // Ignore network errors gracefully
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const replyText = `၃D Avatar ကို "${avatar.name}" သို့ ပြောင်းလဲလိုက်ပါပြီ! ✨`;
    const replyMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: "companion",
      text: replyText,
      timestamp: timeStr,
    };
    setMessages((prev) => [...prev, replyMsg]);
    speakResponse(replyText);
  };

  // Process user input (Speech or Typed text) and detect intent
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "child",
      text,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    persistMessageToBackend("child", text);

    const lower = text.toLowerCase();

    // INTENT DETECTOR: Avatar Selection Query
    if (lower.includes("avatar") || lower.includes("ရုပ်ပုံ") || lower.includes("မော်ဒယ်")) {
      setShowAvatarPickerModal(true);
      setSidePanelMode("avatar");
      setIsSidePanelOpen(true);

      const replyText = "3D Avatar ရုပ်ပုံ ရွေးချယ်စရာလေးတွေ ဖွင့်ပေးထားပါတယ်! ကြိုက်တာလေး ရွေးကြည့်နော် 🎭✨";
      const replyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "companion",
        text: replyText,
        timestamp: timeStr,
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakResponse(replyText);
      return;
    }

    // INTENT DETECTOR: 3D Animation Commands (Dancing / Action)
    if (
      lower.includes("ကပြ") ||
      lower.includes("ကပါ") ||
      lower.includes("ကပြပါ") ||
      lower.includes("ကပါလား") ||
      lower.includes("ကပြပါလား") ||
      lower.includes("dance") ||
      lower.includes("လှုပ်ရှား")
    ) {
      // Find dance animation dynamically from adminAnimations or fallback to sillydancing
      const danceAnim = adminAnimations.find(
        (a) =>
          a.name.toLowerCase().includes("dance") ||
          a.emotion?.toLowerCase() === "dance" ||
          a.emotion?.toLowerCase() === "happy" ||
          a.glbUrl.toLowerCase().includes("dance")
      );
      const animToPlay = danceAnim ? danceAnim.glbUrl : (adminAnimations.length > 0 ? adminAnimations[0].glbUrl : "sillydancing");

      setActiveAnimation(animToPlay);
      setSidePanelMode("avatar");
      setIsSidePanelOpen(true);
      setShowAvatarPickerModal(false);

      const replyText = "ကပြမယ်နော် သူငယ်ချင်း! 3D Avatar ကပြနေတာလေး ကြည့်လိုက်ပါနော် 💃✨";
      const replyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "companion",
        text: replyText,
        timestamp: timeStr,
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakResponse(replyText);
      return;
    }

    if (lower.includes("အလေးပြု") || lower.includes("salute")) {
      setActiveAnimation("salute");
      setSidePanelMode("avatar");
      setIsSidePanelOpen(true);
      setShowAvatarPickerModal(false);

      const replyText = "အလေးပြုလိုက်တယ်နော် သူငယ်ချင်း! 🫡✨";
      const replyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "companion",
        text: replyText,
        timestamp: timeStr,
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakResponse(replyText);
      return;
    }

    if (lower.includes("ဗုံ") || lower.includes("drum")) {
      openGameInSidePanel("game_air_drumming");
      const replyText = "Air Drumming Stage လေး ဖွင့်ပေးထားတယ်နော်! စတင် တီးခတ်ကြည့်ပါ 🥁";
      const replyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "companion",
        text: replyText,
        timestamp: timeStr,
        suggestionCard: {
          id: "game_air_drumming",
          title: "🥁 Air Drumming Stage",
          description: "လေထဲတွင် လက်နှစ်ဖက်ဖြင့် ၆ မျိုးစုံ တီဝိုင်းဗုံတီးပါ",
          icon: "🥁",
          type: "air_drumming"
        }
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakResponse(replyText);
      return;
    }

    if (lower.includes("ပုံဆွဲ") || lower.includes("draw")) {
      openGameInSidePanel("game_air_drawing");
      const replyText = "Air Drawing Pad လေး ဖွင့်ပေးထားတယ်နော်! လေထဲမှာ လက်ညှိုးလေးနဲ့ ပုံဆွဲကြည့်လိုက် 🎨";
      const replyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "companion",
        text: replyText,
        timestamp: timeStr,
        suggestionCard: {
          id: "game_air_drawing",
          title: "🎨 Air Drawing Pad",
          description: "100% Offline လေထဲတွင် လက်ညှိုးဖြင့် စာလုံး/ပုံဆွဲပါ",
          icon: "🎨",
          type: "air_drawing"
        }
      };
      setMessages((prev) => [...prev, replyMsg]);
      speakResponse(replyText);
      return;
    }

    // INTENT DETECTOR: Calming Media & Nature Music Request (သီချင်း၊ သဘာဝ၊ မိုး၊ အသံ၊ ဗီဒီယို၊ နားထောင်၊ ကြည့်)
    if (
      lower.includes("သီချင်း") ||
      lower.includes("တေးဂီတ") ||
      lower.includes("သဘာဝ") ||
      lower.includes("မိုးသံ") ||
      lower.includes("သဘာဝသံ") ||
      lower.includes("ဗီဒီယို") ||
      lower.includes("အသံ") ||
      lower.includes("နားထောင်") ||
      lower.includes("ကြည့်ချင်") ||
      lower.includes("music") ||
      lower.includes("song") ||
      lower.includes("video") ||
      lower.includes("rain") ||
      lower.includes("nature")
    ) {
      const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") : null;
      let matchedMediaItem: any = null;

      if (activeChildId) {
        try {
          const mediaRes = await fetch(`http://localhost:4001/api/child/${activeChildId}/media`);
          if (mediaRes.ok) {
            const data = await mediaRes.json();
            if (data.success && Array.isArray(data.media) && data.media.length > 0) {
              setChildMediaList(data.media);

              // Try matching specific keyword in title or sensoryTags
              if (lower.includes("မိုး") || lower.includes("rain")) {
                matchedMediaItem = data.media.find((m: any) =>
                  m.title.toLowerCase().includes("မိုး") ||
                  m.title.toLowerCase().includes("rain") ||
                  (Array.isArray(m.sensoryTags) && m.sensoryTags.some((t: string) => t.toLowerCase().includes("မိုး")))
                );
              } else if (lower.includes("ဗီဒီယို") || lower.includes("video")) {
                matchedMediaItem = data.media.find((m: any) => m.modality === "video");
              } else if (lower.includes("သဘာဝ") || lower.includes("nature")) {
                matchedMediaItem = data.media.find((m: any) =>
                  m.title.toLowerCase().includes("သဘာဝ") ||
                  (Array.isArray(m.sensoryTags) && m.sensoryTags.some((t: string) => t.toLowerCase().includes("သဘာဝ")))
                );
              }

              // Fallback to first available media item if no specific match
              if (!matchedMediaItem) {
                matchedMediaItem = data.media[0];
              }
            }
          }
        } catch (e) {
          console.warn("Failed to fetch media for AI chatbot intent:", e);
        }
      }

      if (matchedMediaItem) {
        setSidePanelMode("media");
        setIsSidePanelOpen(true);
        setSidePanelState("split");
        setSelectedChildMediaItem(matchedMediaItem);

        const replyText = `ဟုတ်ပြီ သူငယ်ချင်း... မိဘ ပြင်ဆင်ထားတဲ့ "${matchedMediaItem.title}" သဘာဝတေးဂီတလေး ဖွင့်ပြပေးမယ်နော်။ နားထောင်ရင်း စိတ်အေးချမ်းစွာ အနားယူပါ ✨🎵`;
        const replyMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: "companion",
          text: replyText,
          timestamp: timeStr,
        };
        setMessages((prev) => [...prev, replyMsg]);
        speakResponse(replyText);
        persistMessageToBackend("companion", replyText);
        return;
      } else {
        openChildMediaGallery();
        const replyText = "မိဘမှ သီးသန့် ရွေးချယ်ပေးထားသော စိတ်ငြိမ် တေးဂီတနှင့် ဗီဒီယိုများ စာမျက်နှာကို ဖွင့်ပေးထားပါတယ်နော် ✨🎵";
        const replyMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: "companion",
          text: replyText,
          timestamp: timeStr,
        };
        setMessages((prev) => [...prev, replyMsg]);
        speakResponse(replyText);
        persistMessageToBackend("companion", replyText);
        return;
      }
    }

    // Call Backend AI Intent API for Conversational Myanmar AI Response
    setIsAiThinking(true);
    try {
      const activeChildId = typeof window !== "undefined" ? (localStorage.getItem("active_child_id") || "sample-child-id-123") : "sample-child-id-123";
      const res = await fetch("http://localhost:4001/api/classify-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, child_id: activeChildId })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.ai_response) {
          const replyText = data.ai_response;
          
          // Automatically trigger interactive game or 3D avatar side panel if requested
          if (data.auto_trigger_game) {
            openGameInSidePanel(data.auto_trigger_game);
          } else if (data.auto_trigger_avatar) {
            openAvatarInSidePanel(data.auto_trigger_avatar);
          } else if (data.recommended_animation && data.recommended_animation !== "talking") {
            setActiveAnimation(data.recommended_animation);
          }

          const replyMsg: ChatMessage = {
            id: `ai-${Date.now()}`,
            sender: "companion",
            text: replyText,
            timestamp: timeStr,
          };
          setMessages((prev) => [...prev, replyMsg]);

          if (data.is_dangerous) {
            persistMessageToBackend("child", text, {
              isDangerous: true,
              aiResponse: replyText,
              alertType: data.alert_type || "DANGEROUS_CONTENT"
            });
          }
          persistMessageToBackend("companion", replyText);

          // Play high quality Edge TTS audio if available, else Web Speech fallback
          if (data.audio_response) {
            try {
              const snd = new Audio(data.audio_response);
              snd.play().catch(() => speakResponse(replyText));
            } catch (e) {
              speakResponse(replyText);
            }
          } else {
            speakResponse(replyText);
          }
          setIsAiThinking(false);
          return;
        }
      }
    } catch (err) {
      console.warn("AI Intent API call error:", err);
    } finally {
      setIsAiThinking(false);
    }
  };

  // Voice Recognition setup
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = true;
        rec.lang = "my-MM";

        rec.onstart = () => {
          setIsListening(true);
          setVoiceStatus("အသံနားထောင်နေသည်... စကားပြောပါ");
        };

        rec.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((res: any) => res[0].transcript)
            .join("");
          setInputText(transcript);
        };

        rec.onend = () => {
          setIsListening(false);
          setVoiceStatus("ပြောရန် မိုက်ခရိုဖုန်းကို နှိပ်ပါ");
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  const toggleVoiceListen = async () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
    } else {
      if (recognitionRef.current) {
        try { recognitionRef.current.start(); } catch (e) {}
      }
    }
  };

  // =========================================================================
  // CHATGPT CONTINUOUS LIVE VOICE ENGINE (HANDS-FREE VAD & AUTO RE-LISTEN LOOP)
  // =========================================================================
  const startContinuousVoiceListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "my-MM";

    rec.onstart = () => {
      setIsListening(true);
      setLiveVoiceStatus("listening");
      setVoiceStatus("အသံ နားထောင်နေသည်... စကားပြောပါ");
    };

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((res: any) => res[0].transcript)
        .join("");
      
      setInputText(transcript);
      setLiveVoiceTranscript(transcript);

      // Reset VAD silence timer on each speech result
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

      if (transcript.trim().length > 0) {
        silenceTimerRef.current = setTimeout(() => {
          // Auto-send query after 1.4 seconds of silence!
          if (isLiveVoiceActiveRef.current) {
            try { rec.stop(); } catch (e) {}
            handleAutoSendLiveVoice(transcript);
          }
        }, 1400);
      }
    };

    rec.onerror = (e: any) => {
      console.warn("Speech recognition error:", e);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    try { rec.start(); } catch (e) {}
  };

  // Auto Processing & Auto Re-enable Mic Loop for ChatGPT Live Voice Mode
  const handleAutoSendLiveVoice = async (textToSend: string) => {
    if (!textToSend || !textToSend.trim()) return;

    setLiveVoiceStatus("thinking");
    setLiveVoiceTranscript("");
    setInputText("");

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: `c-${Date.now()}`,
      sender: "child",
      text: textToSend,
      timestamp: timeStr,
    };
    setMessages((prev) => [...prev, userMsg]);
    persistMessageToBackend("child", textToSend);

    let replyText = "သူငယ်ချင်းပြောတာ တို့ ကြားတယ်နော်! အတူတူ ဆော့ကစားကြရအောင် ✨";

    try {
      const res = await fetch("http://localhost:4001/api/classify-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSend })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.ai_response) {
          replyText = data.ai_response;
          if (data.auto_trigger_game) {
            openGameInSidePanel(data.auto_trigger_game);
          } else if (data.auto_trigger_avatar) {
            openAvatarInSidePanel(data.auto_trigger_avatar);
          } else if (data.recommended_animation && data.recommended_animation !== "talking") {
            setActiveAnimation(data.recommended_animation);
          }
        }
      }
    } catch (err) {
      console.warn("AI Live Voice Intent API error:", err);
    }

    const replyMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: "companion",
      text: replyText,
      timestamp: timeStr,
    };
    setMessages((prev) => [...prev, replyMsg]);
    persistMessageToBackend("companion", replyText);

    // Play TTS and once TTS completes, automatically re-enable listening if Live Voice is active!
    setLiveVoiceStatus("speaking");
    speakResponse(replyText, () => {
      if (isLiveVoiceActiveRef.current) {
        setLiveVoiceStatus("listening");
        startContinuousVoiceListening();
      } else {
        setLiveVoiceStatus("idle");
      }
    });
  };

  // Toggle Continuous ChatGPT Live Voice Mode
  const toggleLiveVoiceMode = () => {
    if (isLiveVoiceActive) {
      setIsLiveVoiceActive(false);
      isLiveVoiceActiveRef.current = false;
      setLiveVoiceStatus("idle");
      setLiveVoiceTranscript("");
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
      }
    } else {
      setIsLiveVoiceActive(true);
      isLiveVoiceActiveRef.current = true;
      if (isSidePanelOpen) {
        setIsLiveVoiceCompact(true);
      }
      startContinuousVoiceListening();
    }
  };

  // Open Game / Tool in Side Panel
  const openGameInSidePanel = (gameId: string) => {
    setActiveGameId(gameId);
    setSidePanelMode("game");
    setIsSidePanelOpen(true);
    setShowAvatarPickerModal(false);
    setIsLiveVoiceCompact(true); // Automatically switch Live Voice to Floating Widget Mode so action canvas is visible!
  };

  // Open 3D Avatar & Dance in Side Panel
  const openAvatarInSidePanel = (animTarget?: string) => {
    const target = animTarget || (adminAnimations.length > 0 ? adminAnimations[0].glbUrl : "sillydancing");
    setActiveAnimation(target);
    setSidePanelMode("avatar");
    setIsSidePanelOpen(true);
    setShowAvatarPickerModal(false);
    setIsLiveVoiceCompact(true); // Automatically switch Live Voice to Floating Widget Mode so 3D Avatar action is visible!
  };

  // Bedtime / Rest Time Lock Screen Overlay
  if (childControls?.bedtimeLock) {
    return (
      <div className="min-h-screen w-screen bg-[#0d0f17] text-slate-100 flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-indigo-950/80 border-2 border-indigo-500/40 flex items-center justify-center text-4xl shadow-2xl animate-pulse">
          🌙
        </div>
        <div className="space-y-2 max-w-md">
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-indigo-200">
            အနားယူချိန် ရောက်ပါပြီ 🌙
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Caregiver (မိဘ/အုပ်ထိန်းသူ) မှ အနားယူချိန် သတ်မှတ်ထားပါသည်။ သမီးလေး/သားလေး စိတ်အေးချမ်းစွာ အနားယူပါတော့နော်။
          </p>
        </div>
        <div className="p-4 bg-indigo-900/30 border border-indigo-500/30 rounded-2xl text-xs text-indigo-300 font-semibold">
          ✨ "ကောင်းမွန်သော ညချမ်း ဖြစ်ပါစေ။ မနက်ဖြန်မှ ပြန်လည် ဆော့ကစားကြမယ်နော်!"
        </div>
      </div>
    );
  }

  // Autism Profile Overview Confirmation Screen (Before Entering Companion Portal)
  if (!isProfileConfirmed) {
    const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") : null;
    
    // If no active child profile is selected, redirect directly to /child-login
    if (!activeChildId) {
      if (typeof window !== "undefined") {
        router.push("/child-login");
      }
      return null;
    }

    const childName = childProfileData?.name || (typeof window !== "undefined" ? localStorage.getItem("active_child_name") : "") || "သူငယ်ချင်းလေး";
    const autismLvl = childProfileData?.autismLevel || childControls?.autismLevel || 1;
    const commLvl = childProfileData?.communicationLevel || childControls?.communicationLevel || "phrase";
    const triggers = childProfileData?.triggers || childControls?.triggers || [];
    const calming = childProfileData?.calmingStrategies || childControls?.calmingStrategies || [];

    return (
      <div className="min-h-screen w-screen bg-gradient-to-br from-[#0c0f1d] via-[#15192e] to-[#0c0f1d] text-slate-100 flex flex-col items-center justify-center p-6 font-sans select-none relative overflow-y-auto">
        
        {/* Soothing Top Badge */}
        <div className="mb-4 flex items-center gap-2 px-4 py-2 bg-purple-950/80 border border-purple-500/40 rounded-full text-purple-300 text-xs font-bold shadow-xl animate-pulse">
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>Child Profile & Care Plan Confirmation ✨</span>
        </div>

        <div className="w-full max-w-xl bg-[#181a2e]/90 backdrop-blur-2xl border border-indigo-500/30 rounded-3xl p-8 shadow-2xl space-y-6 animate-fade-in">
          
          {/* Header Banner */}
          <div className="text-center space-y-2 border-b border-indigo-900/60 pb-5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-3xl shadow-xl mx-auto border border-blue-400/40">
              🐻
            </div>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-indigo-200 to-pink-200">
              မင်္ဂလာပါ {childName}! ✨
            </h1>
            <p className="text-xs text-slate-300">
              Caregiver မှ သတ်မှတ်ပေးထားသော ကလေး Profile အချက်အလက်များနှင့် Autism Level Focus ကို စိစစ်စစ်ဆေးပါသည်
            </p>
          </div>

          {/* Autism Level Focus Highlights */}
          <div className="space-y-4">
            
            {/* Autism Level Card */}
            <div className="p-4 bg-indigo-950/60 border border-indigo-500/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-indigo-300 uppercase tracking-wider flex items-center gap-2">
                  <Brain className="h-4 w-4 text-purple-400" /> Autism Spectrum Level Focus
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-black border ${
                  autismLvl === 1 ? "bg-blue-950 border-blue-500 text-blue-300" :
                  autismLvl === 2 ? "bg-amber-950 border-amber-500 text-amber-300" :
                  "bg-rose-950 border-rose-500 text-rose-300"
                }`}>
                  Level {autismLvl}
                </span>
              </div>
              <p className="text-xs text-slate-200 font-medium">
                {autismLvl === 1 && "Level 1 — Support လိုအပ်မှု အနည်းငယ် (Asperger's နှင့် ဆင်တူ) • သီးသန့် အနားယူချိန် ပေးရန်"}
                {autismLvl === 2 && "Level 2 — Support လိုအပ်မှု သိသာထင်ရှား • စိတ်ဖိစီးမှု နှင့် Routine ပြောင်းလဲမှုကို သတိထားရန်"}
                {autismLvl === 3 && "Level 3 — Support လိုအပ်မှု အလွန်များ • Deep pressure & Visual communication အသုံးပြုရန်"}
              </p>
            </div>

            {/* Communication Style */}
            <div className="p-4 bg-[#141727] border border-slate-800 rounded-2xl flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-400" /> ဆက်သွယ်ရေး အဆင့် (Communication Style)
              </span>
              <span className="text-xs font-bold text-slate-200 capitalize bg-emerald-950/80 border border-emerald-800 text-emerald-300 px-3 py-1 rounded-xl">
                {commLvl === "nonverbal" ? "Non-verbal (စကားမပြောနိုင်)" :
                 commLvl === "single_word" ? "Single Word (တစ်လုံးချင်း)" :
                 commLvl === "phrase" ? "Phrase (စကားစုများ)" : "Sentence (ဝါကျပြည့်)"}
              </span>
            </div>

            {/* Triggers & Calming Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-red-950/40 border border-red-900/50 rounded-2xl space-y-1.5">
                <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                  🔴 Triggers (ရှောင်ရှားရမည်)
                </span>
                <div className="flex flex-wrap gap-1">
                  {triggers.length > 0 ? (
                    triggers.map((t: string, i: number) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 bg-red-950/80 border border-red-800 text-rose-200 rounded-md">
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-500">မသတ်မှတ်ရသေးပါ</span>
                  )}
                </div>
              </div>

              <div className="p-3.5 bg-emerald-950/40 border border-emerald-900/50 rounded-2xl space-y-1.5">
                <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                  🟢 Calming Supports (ကူညီမည်)
                </span>
                <div className="flex flex-wrap gap-1">
                  {calming.length > 0 ? (
                    calming.map((c: string, i: number) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 bg-emerald-950/80 border border-emerald-800 text-emerald-200 rounded-md">
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-500">မသတ်မှတ်ရသေးပါ</span>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Confirm Button */}
          <div className="pt-2">
            <button
              onClick={() => setIsProfileConfirmed(true)}
              className="w-full py-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black text-sm rounded-2xl shadow-xl border border-purple-400/40 transition transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle className="h-5 w-5" />
              <span>အတည်ပြုပါသည် — Companion Portal သို့ ဝင်မည် ✨</span>
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#171717] text-slate-100 overflow-hidden font-sans select-none relative">
      {isSidebarOpen && (
        <aside className="w-64 h-full bg-[#171717] border-r border-white/10 flex flex-col justify-between p-3 z-30 transition-all duration-300 flex-shrink-0">
          <div className="space-y-4">
            {/* Top Sidebar Controls & New Chat */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-2 hover:bg-white/10 rounded-xl text-slate-300 transition"
                title="Sidebar ပိတ်မည်"
              >
                <PanelLeft className="w-5 h-5" />
              </button>

              <button
                onClick={() => {
                  setMessages([
                    {
                      id: `m-${Date.now()}`,
                      sender: "companion",
                      text: "မင်္ဂလာပါကွာ! ငါက မင်းရဲ့ Harmony AI ကစားဖော် လမ်းပြပါ။ ဒီနေ့ ဘာတွေ ခံစားရလဲ? ၃D Avatar ကို လှုပ်ရှားခိုင်းမလား သို့မဟုတ် တီးဝိုင်းဗုံတီး ကစားမလား?",
                      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    }
                  ]);
                }}
                className="p-2 hover:bg-white/10 rounded-xl text-slate-300 transition flex items-center gap-1.5"
                title="စကားဝိုင်းအသစ် စတင်မည်"
              >
                <Plus className="w-5 h-5 text-purple-400" />
              </button>
            </div>

            {/* New Chat Button */}
            <button
              onClick={() => {
                setMessages([
                  {
                    id: `m-${Date.now()}`,
                    sender: "companion",
                    text: "မင်္ဂလာပါကွာ! ငါက မင်းရဲ့ Harmony AI ကစားဖော် လမ်းပြပါ။ ဒီနေ့ ဘာတွေ ခံစားရလဲ?",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  }
                ]);
              }}
              className="w-full py-2.5 px-3 bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 rounded-2xl flex items-center justify-start gap-2.5 text-xs font-bold text-slate-200 transition"
            >
              <Plus className="w-4 h-4 text-purple-400" />
              <span>စကားဝိုင်းအသစ် (New Chat)</span>
            </button>

            {/* Chat History List Header */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
                စကားပြောဆိုမှု မှတ်တမ်းများ
              </span>
              <div className="mt-2 space-y-1 overflow-y-auto max-h-96 pr-1">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/10 text-white font-medium text-xs border border-white/10 cursor-pointer">
                  <MessageSquare className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                  <span className="truncate">ယနေ့ စကားပြောဆိုမှု</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Bottom Profile Section */}
          <div className="pt-3 border-t border-white/10 space-y-2">
            <div 
              onClick={() => setShowChildProfileModal(true)}
              className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-white/10 transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-sm">
                🐻
              </div>
              <div className="flex-1 overflow-hidden">
                <h4 className="text-xs font-bold text-white truncate">
                  {childProfileData?.name || (typeof window !== "undefined" ? localStorage.getItem("active_child_name") : "") || "သူငယ်ချင်းလေး"}
                </h4>
                <p className="text-[10px] text-slate-400 truncate">Autism Care Profile</p>
              </div>
            </div>

            <button
              onClick={handleChildLogout}
              className="w-full p-2.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 rounded-2xl text-rose-300 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-rose-400" />
              <span>အကောင့်မှ ထွက်မည် (Logout)</span>
            </button>
          </div>
        </aside>
      )}

      {/* =========================================================================
         MAIN CHAT CONTAINER (CHATGPT CENTERED CHAT FEED & HEADER)
         ========================================================================= */}
      <div className="flex-1 flex flex-col h-full bg-[#212121] relative z-10">
        {/* CHATGPT TOP NAVBAR */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#171717] w-full">
          <div className="flex items-center gap-3">
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 hover:bg-white/10 rounded-xl text-slate-300 transition cursor-pointer"
                title="Sidebar ဖွင့်မည်"
              >
                <PanelLeft className="w-5 h-5" />
              </button>
            )}
            
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-xs text-white font-black shadow-md">
                ✦
              </div>
              <h1 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>Harmony AI Companion</span>
              </h1>
            </div>
          </div>

          {/* Quick Action Pill Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <button
              onClick={() => toggleLiveVoiceMode()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-black border border-cyan-400/50 shadow-lg transition active:scale-95 cursor-pointer animate-pulse"
              title="Live Voice Chat Mode"
            >
              <Radio className="w-3.5 h-3.5 text-cyan-200" />
              <span>🎙️ Live Voice</span>
            </button>

            <button
              onClick={() => setShowChildProfileModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-purple-400" />
              <span>Profile</span>
            </button>

            <button
              onClick={() => openChildMediaGallery()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-950/80 hover:bg-blue-900/80 text-blue-300 text-xs font-bold border border-blue-500/40 transition cursor-pointer"
              title="မိဘ ရွေးချယ်ပေးထားသော စိတ်ငြိမ် တေးဂီတများ"
            >
              <Music className="w-3.5 h-3.5 text-blue-400" />
              <span>🎵 Media</span>
            </button>

            <button
              onClick={() => openAvatarInSidePanel()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-purple-950/80 hover:bg-purple-900/80 text-purple-300 text-xs font-bold border border-purple-500/40 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              <span>3D Avatar</span>
            </button>

            {(!childControls?.allowedGames || childControls.allowedGames.includes("air_drumming")) && (
              <button
                onClick={() => openGameInSidePanel("game_air_drumming")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
              >
                <span>🥁 Drums</span>
              </button>
            )}

            {(!childControls?.allowedGames || childControls.allowedGames.includes("air_drawing")) && (
              <button
                onClick={() => openGameInSidePanel("game_air_drawing")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
              >
                <span>🎨 Drawing</span>
              </button>
            )}

            {(!childControls?.allowedGames || childControls.allowedGames.includes("music_tiles")) && (
              <button
                onClick={() => openGameInSidePanel("game_music_tiles")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
              >
                <span>🎵 Music Tiles</span>
              </button>
            )}

            {(!childControls?.allowedGames || childControls.allowedGames.includes("memory_match")) && (
              <button
                onClick={() => openGameInSidePanel("game_memory_match")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
              >
                <span>🧩 Memory</span>
              </button>
            )}

            {(!childControls?.allowedGames || childControls.allowedGames.includes("breathing")) && (
              <button
                onClick={() => openGameInSidePanel("game_breathing")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-white/10 transition cursor-pointer"
              >
                <span>🫁 Breathing</span>
              </button>
            )}

            <button
              onClick={toggleFullScreen}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10 transition cursor-pointer"
              title="Full Screen Mode"
            >
              {isFullscreen ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleChildLogout}
              className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-950/80 hover:bg-rose-900 text-rose-300 text-xs font-bold border border-rose-500/40 transition cursor-pointer shadow-md"
              title="အကောင့်မှ ထွက်မည် (Logout)"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span>ထွက်မည်</span>
            </button>
          </div>
        </header>

        {/* CHATGPT CENTERED CHAT STREAM */}
        <div className="flex-1 overflow-y-auto px-4 py-6 no-scrollbar w-full">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-4 ${
                  msg.sender === "child" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.sender === "companion" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white text-xs font-black shadow-md flex-shrink-0 mt-1">
                    AI
                  </div>
                )}

                <div className={`flex flex-col ${msg.sender === "child" ? "items-end" : "items-start"} max-w-[80%]`}>
                  <div
                    className={`rounded-2xl px-5 py-4 text-sm md:text-base leading-relaxed shadow-md ${
                      msg.sender === "child"
                        ? "bg-purple-600 text-white rounded-tr-none"
                        : "bg-[#2f2f2f] text-slate-100 border border-white/10 rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1">{msg.timestamp}</span>

                  {/* Suggestion Card inside AI reply */}
                  {msg.suggestionCard && (
                    <div 
                      onClick={() => openGameInSidePanel(msg.suggestionCard!.id)}
                      className="mt-3 max-w-sm w-full bg-[#2f2f2f] border border-purple-500/40 hover:border-pink-400 rounded-2xl p-3.5 shadow-lg flex items-center justify-between gap-3 cursor-pointer transition transform hover:-translate-y-0.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-1.5 bg-purple-950/60 rounded-xl">{msg.suggestionCard.icon}</span>
                        <div>
                          <h4 className="text-xs font-black text-purple-300">{msg.suggestionCard.title}</h4>
                          <p className="text-[11px] text-slate-400">{msg.suggestionCard.description}</p>
                        </div>
                      </div>
                      <Play className="w-4 h-4 text-purple-400 flex-shrink-0" />
                    </div>
                  )}
                </div>
              </div>
            ))}
            {/* AI THINKING INDICATOR BUBBLE */}
            {isAiThinking && (
              <div className="flex gap-4 justify-start animate-fade-in">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white text-xs font-black shadow-md flex-shrink-0 mt-1 animate-pulse">
                  AI
                </div>
                <div className="flex items-center gap-2.5 bg-[#2f2f2f] text-slate-200 border border-purple-500/40 rounded-2xl rounded-tl-none px-5 py-3 shadow-lg">
                  <Sparkles className="w-4 h-4 text-pink-400 animate-spin" />
                  <span className="text-xs font-extrabold text-purple-300 tracking-wide">
                    Harmony AI စဉ်းစားနေသည်...
                  </span>
                  <div className="flex items-center gap-1.5 ml-1">
                    <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" />
                  </div>
                </div>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>
        </div>

        {/* CHATGPT FLOATING BOTTOM INPUT BAR */}
        <div className="p-4 bg-[#171717] border-t border-white/10 w-full">
          <div className="max-w-3xl mx-auto space-y-2.5">
            {/* Quick Action Prompt Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
              <button
                onClick={() => {
                  setSidePanelMode("avatar");
                  setIsSidePanelOpen(true);
                  setShowAvatarPickerModal(true);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#2f2f2f] hover:bg-[#383838] border border-white/10 text-slate-300 font-medium transition flex-shrink-0 cursor-pointer"
              >
                🎭 Avatar ရွေးမည်
              </button>
              <button
                onClick={() => handleSendMessage("ကပြပါလား")}
                className="px-3.5 py-1.5 rounded-full bg-[#2f2f2f] hover:bg-[#383838] border border-white/10 text-slate-300 font-medium transition flex-shrink-0 cursor-pointer"
              >
                💃 ကပြပါလား
              </button>
              <button
                onClick={() => openGameInSidePanel("game_air_drumming")}
                className="px-3.5 py-1.5 rounded-full bg-[#2f2f2f] hover:bg-[#383838] border border-white/10 text-slate-300 font-medium transition flex-shrink-0 cursor-pointer"
              >
                🥁 Air Drumming
              </button>
            </div>

            {/* ChatGPT Input Capsule */}
            <div className="flex items-center gap-2 bg-[#2f2f2f] p-2 rounded-2xl border border-white/10 shadow-inner">
              <button
                onClick={toggleVoiceListen}
                className={`p-2.5 rounded-xl transition-all ${
                  isListening
                    ? "bg-red-500 text-white animate-pulse"
                    : "bg-transparent text-slate-400 hover:text-white"
                }`}
                title={voiceStatus}
              >
                <Mic className="w-5 h-5" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="စကားပြောရန် သို့မဟုတ် စာရိုက်ပါ..."
                className="flex-1 bg-transparent px-2 py-1 text-sm md:text-base text-slate-100 placeholder-slate-500 focus:outline-none"
              />

              <button
                onClick={() => handleSendMessage()}
                className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition shadow-md"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <AudioWaveVisualizer isListening={isListening} />
          </div>
        </div>
      </div>

        {/* RIGHT COLUMN: CLAUDE-STYLE INTERACTIVE SIDE PANEL */}
        {isSidePanelOpen && (
          <div
            className={`flex flex-col h-full bg-slate-950/95 border-l border-indigo-900/60 transition-all duration-300 shadow-2xl z-30 ${
              sidePanelState === "maximized"
                ? "absolute inset-0 w-full z-50"
                : "w-full md:w-1/2 lg:w-7/12"
            }`}
          >
            {/* CLAUDE-STYLE SIDE PANEL HEADER */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-indigo-900/60 bg-slate-900/80 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-400 animate-ping" />
                <h3 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300">
                  {sidePanelMode === "avatar"
                    ? `✨ 3D Interactive Avatar (${selectedAvatarName})`
                    : sidePanelMode === "media"
                    ? "🎵 Calming Media Library (သဘာဝ တေးဂီတ & ဗီဒီယို)"
                    : "🎮 Interactive Therapeutic Suite"}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {sidePanelMode === "avatar" && (
                  <button
                    onClick={() => setShowAvatarPickerModal(!showAvatarPickerModal)}
                    className="px-2.5 py-1 rounded-lg bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-xs font-bold border border-purple-500/40 transition flex items-center gap-1"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Avatar ရွေးမည်</span>
                  </button>
                )}

                <button
                  onClick={() =>
                    setSidePanelState((prev) => (prev === "split" ? "maximized" : "split"))
                  }
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
                  title={sidePanelState === "split" ? "Maximize Full Screen" : "Minimize Split Screen"}
                >
                  {sidePanelState === "split" ? (
                    <Maximize2 className="w-4 h-4" />
                  ) : (
                    <Minimize2 className="w-4 h-4" />
                  )}
                </button>

                <button
                  onClick={() => setIsSidePanelOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-red-900/80 text-slate-300 hover:text-white transition"
                  title="Close Side Panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* SIDE PANEL CONTENT CONTAINER */}
            <div className="flex-1 overflow-hidden relative p-3 flex flex-col items-center justify-center">
              {sidePanelMode === "avatar" && (
                <div className="w-full h-full flex flex-col items-center justify-between relative rounded-2xl overflow-hidden border border-indigo-900/40 bg-slate-900/40">
                  
                  {/* 3D AVATAR SELECTION MODAL OVERLAY */}
                  {showAvatarPickerModal && (
                    <div className="absolute inset-0 z-40 bg-slate-950/95 backdrop-blur-md p-4 overflow-y-auto no-scrollbar flex flex-col items-center">
                      <div className="flex items-center justify-between w-full pb-3 border-b border-indigo-900/60">
                        <h4 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-pink-300">
                          🎭 3D Avatar ရုပ်ပုံ ရွေးချယ်ပါ
                        </h4>
                        <button
                          onClick={() => setShowAvatarPickerModal(false)}
                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full my-4">
                        {adminAvatars.length > 0 ? (
                          adminAvatars.map((av) => (
                            <div
                              key={av.id}
                              onClick={() => handleSelectAvatar(av)}
                              className={`p-4 rounded-2xl border-2 transition-all transform hover:scale-105 cursor-pointer flex flex-col items-center text-center ${
                                selectedAvatarUrl === av.modelUrl
                                  ? "bg-gradient-to-b from-purple-900/80 to-pink-900/60 border-pink-400 shadow-xl shadow-pink-500/20"
                                  : "bg-slate-900/80 border-indigo-900/60 hover:border-purple-500"
                              }`}
                            >
                              {av.thumbnailUrl ? (
                                <img
                                  src={av.thumbnailUrl}
                                  alt={av.name}
                                  className="w-16 h-16 object-cover rounded-xl mb-2 border border-purple-500/30"
                                />
                              ) : (
                                <span className="text-4xl mb-2">🎭</span>
                              )}
                              <h5 className="text-xs font-black text-slate-100 mb-1">{av.name}</h5>
                              <p className="text-[10px] text-slate-400">{av.rigType || "Mixamo Rig"}</p>
                              {selectedAvatarUrl === av.modelUrl && (
                                <span className="mt-2 text-[10px] font-black text-pink-300 bg-pink-950 border border-pink-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Selected
                                </span>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="col-span-full py-8 text-center text-slate-400 text-xs font-semibold">
                            Backend မော်ဒယ်များ ရယူနေပါသည်...
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="w-full flex-1 relative">
                    <AvatarCanvas
                      activeAnimation={activeAnimation}
                      avatarUrl={selectedAvatarUrl}
                    />
                  </div>

                  <div className="w-full p-3 bg-slate-900/90 border-t border-indigo-900/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 z-20">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <span className="text-xs font-bold text-slate-400 mr-1">Actions:</span>
                      <button
                        onClick={() => setActiveAnimation("idle")}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                          activeAnimation === "idle" ? "bg-purple-600 text-white shadow" : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        🧍 Idle
                      </button>

                      {adminAnimations.length > 0 ? (
                        adminAnimations.map((anim) => (
                          <button
                            key={anim.id}
                            onClick={() => setActiveAnimation(anim.glbUrl)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition capitalize ${
                              activeAnimation === anim.glbUrl || activeAnimation === anim.name
                                ? "bg-pink-600 text-white shadow"
                                : "bg-slate-800 text-slate-400 hover:text-white"
                            }`}
                          >
                            ✨ {anim.name}
                          </button>
                        ))
                      ) : (
                        <>
                          <button
                            onClick={() => setActiveAnimation("sillydancing")}
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                              activeAnimation === "sillydancing" ? "bg-pink-600 text-white shadow" : "bg-slate-800 text-slate-400 hover:text-white"
                            }`}
                          >
                            💃 Dance
                          </button>
                          <button
                            onClick={() => setActiveAnimation("salute")}
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                              activeAnimation === "salute" ? "bg-amber-600 text-white shadow" : "bg-slate-800 text-slate-400 hover:text-white"
                            }`}
                          >
                            🫡 Salute
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => setShowAvatarPickerModal(true)}
                      className="px-2.5 py-1 rounded-lg bg-pink-950/80 border border-pink-700/60 text-pink-300 font-extrabold text-xs hover:bg-pink-900 transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>🎭 Avatar ရွေးမည်</span>
                    </button>
                  </div>
                </div>
              )}

              {sidePanelMode === "game" && (
                <div className="w-full h-full flex items-center justify-center relative rounded-2xl overflow-hidden border border-indigo-900/40 bg-slate-950">
                  <TherapeuticGameSuite
                    initialGameId={activeGameId}
                    allowedGames={childControls?.allowedGames}
                    onClose={() => setIsSidePanelOpen(false)}
                    onOpenAvatarModal={() => {
                      setSidePanelMode("avatar");
                      setShowAvatarPickerModal(true);
                    }}
                  />
                </div>
              )}

              {sidePanelMode === "media" && (
                <div className="w-full h-full flex flex-col justify-between relative rounded-3xl overflow-hidden border border-indigo-500/40 bg-[#07080e] shadow-2xl">
                  
                  {/* REAL TIKTOK VERTICAL SCROLL SNAP CONTAINER (Centered 9:16 Feed Container like TikTok Web) */}
                  <div
                    onScroll={handleSnapScroll}
                    className="w-full flex-1 overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar relative bg-[#05060a] flex flex-col items-center"
                  >
                    {childMediaList.length === 0 ? (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-semibold p-8 text-center">
                        🎵 Media မရှိသေးပါခင်ဗျာ Caregiver Portal မှ ထည့်သွင်းပေးပါ
                      </div>
                    ) : (
                      childMediaList.map((item) => (
                        <TikTokReelCard
                          key={item.id}
                          item={item}
                          isActive={selectedChildMediaItem?.id === item.id}
                          onPrev={handlePrevTikTokMedia}
                          onNext={handleNextTikTokMedia}
                          onToggleLike={toggleLikeMedia}
                          isLiked={!!mediaLikedState[item.id]}
                        />
                      ))
                    )}
                  </div>

                  {/* BOTTOM HORIZONTAL THUMBNAILS CAROUSEL FEED */}
                  <div className="w-full p-2.5 bg-[#090b14] border-t border-indigo-900/60 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 z-30">
                    <span className="text-[10px] font-extrabold text-slate-400 shrink-0 uppercase tracking-wider px-1">
                      Media ({childMediaList.length}):
                    </span>
                    {childMediaList.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedChildMediaItem(item)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 cursor-pointer border ${
                          selectedChildMediaItem?.id === item.id
                            ? "bg-gradient-to-r from-pink-600 to-purple-600 text-white border-pink-400 shadow-lg"
                            : "bg-[#14172a] text-slate-400 hover:text-white border-indigo-900/60"
                        }`}
                      >
                        <span>{item.modality === "video" ? "🎬" : item.modality === "image" ? "🖼️" : "🎵"}</span>
                        <span className="truncate max-w-[90px]">{item.title}</span>
                      </button>
                    ))}
                  </div>

                </div>
              )}
            </div>
          </div>
        )}
      {/* =========================================================================
         CONCISE CHILD PROFILE CARD MODAL
         ========================================================================= */}
      {showChildProfileModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#141727] border border-indigo-500/30 rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl animate-fade-in text-center relative overflow-hidden">
            
            {/* Background Glow */}
            <div className="absolute -top-12 -left-12 w-32 h-32 bg-purple-600/30 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-indigo-600/30 rounded-full blur-2xl pointer-events-none" />

            {/* Close Button */}
            <button 
              onClick={() => setShowChildProfileModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1.5 rounded-xl hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Profile Avatar Image */}
            <div className="pt-2">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 border-2 border-indigo-400/50 flex items-center justify-center text-4xl shadow-xl mx-auto relative">
                <span>🐻</span>
                <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-400 rounded-full border-2 border-slate-900 animate-pulse" />
              </div>
            </div>

            {/* Profile Details */}
            <div className="space-y-1">
              <h2 className="text-xl font-black text-white">
                {childProfileData?.name || (typeof window !== "undefined" ? localStorage.getItem("active_child_name") : "") || "သူငယ်ချင်းလေး"}
              </h2>
              {childProfileData?.username && (
                <p className="text-xs text-indigo-300 font-semibold font-mono">
                  @{childProfileData.username}
                </p>
              )}
              <div className="pt-2 flex items-center justify-center gap-2">
                <span className="px-3 py-1 bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 rounded-full text-xs font-bold shadow">
                  အသက် {childProfileData?.age || 7} နှစ်
                </span>
                <span className="px-3 py-1 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 rounded-full text-xs font-bold shadow">
                  🟢 Active Account
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 space-y-2">
              <button
                onClick={() => {
                  setShowChildProfileModal(false);
                  setSidePanelMode("avatar");
                  setShowAvatarPickerModal(true);
                }}
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs rounded-xl shadow-lg transition active:scale-95 border border-purple-400/40 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>🎭 Change 3D Avatar</span>
              </button>

              <button
                onClick={handleChildLogout}
                className="w-full py-2.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-500/40 font-extrabold text-xs rounded-xl shadow-lg transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-400" />
                <span>အကောင့်မှ ထွက်မည် (Logout)</span>
              </button>

              <button
                onClick={() => setShowChildProfileModal(false)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                ပိတ်မည် (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
         CHATGPT LIVE VOICE MODE OVERLAY / FLOATING PIP WIDGET
         ========================================================================= */}
      {isLiveVoiceActive && (
        isLiveVoiceCompact || isSidePanelOpen ? (
          /* FLOATING PIP WIDGET MODE (Side-by-Side Dual View with Action Games / 3D Avatar Canvas) */
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 border-2 border-indigo-500/60 shadow-2xl rounded-3xl p-4 flex items-center gap-4 text-white backdrop-blur-2xl animate-fade-in select-none max-w-md border-cyan-400/40">
            {/* Animated Glowing Voice Orb Avatar */}
            <div className="relative flex items-center justify-center shrink-0">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-xl transition-all duration-500 ${
                  liveVoiceStatus === "listening"
                    ? "bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-600 border-2 border-cyan-300 scale-105 shadow-cyan-500/50 animate-pulse"
                    : liveVoiceStatus === "thinking"
                    ? "bg-gradient-to-r from-amber-400 via-purple-600 to-pink-500 border-2 border-purple-400 animate-spin"
                    : liveVoiceStatus === "speaking"
                    ? "bg-gradient-to-tr from-purple-500 via-pink-500 to-rose-400 border-2 border-pink-300 scale-110 shadow-pink-500/60 animate-bounce-subtle"
                    : "bg-slate-800 border-2 border-slate-700"
                }`}
              >
                {liveVoiceStatus === "listening"
                  ? "🎙️"
                  : liveVoiceStatus === "thinking"
                  ? "✨"
                  : liveVoiceStatus === "speaking"
                  ? "🗣️"
                  : "🌙"}
              </div>
            </div>

            {/* Status Info & Transcript */}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-black text-white tracking-wide truncate">
                  Harmony Live Voice
                </span>
              </div>
              <p className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-purple-200 to-pink-200 truncate">
                {liveVoiceStatus === "listening" && "အသံ နားထောင်နေသည်..."}
                {liveVoiceStatus === "thinking" && " Harmony AI စဉ်းစားနေသည်..."}
                {liveVoiceStatus === "speaking" && " Harmony AI စကားပြောနေသည်..."}
                {liveVoiceStatus === "idle" && "Live Voice အသင့်ရှိသည်"}
              </p>
              {liveVoiceTranscript && (
                <p className="text-[11px] text-cyan-300/90 font-medium truncate max-w-[200px]">
                  "{liveVoiceTranscript}"
                </p>
              )}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setIsLiveVoiceCompact(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-white/10 cursor-pointer"
                title="Fullscreen သို့ ပြောင်းမည်"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => toggleLiveVoiceMode()}
                className="p-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition shadow cursor-pointer"
                title="End Live Call"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* FULLSCREEN OVERLAY MODE */
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-8 select-none animate-fade-in text-white">
            {/* Top Bar Header */}
            <div className="flex items-center justify-between w-full max-w-4xl mx-auto">
              <div className="flex items-center gap-2.5 bg-slate-900/80 px-4 py-2 rounded-full border border-white/10 shadow-lg">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-black text-white tracking-wide">
                  Harmony AI ✦ Continuous Live Voice
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsLiveVoiceCompact(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition border border-white/10 cursor-pointer"
                  title="Floating Compact Mode သို့ ပြောင်းမည်"
                >
                  <Minimize2 className="w-4 h-4" />
                  <span>Compact Mode</span>
                </button>
                <button
                  onClick={() => toggleLiveVoiceMode()}
                  className="p-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-white/10 cursor-pointer"
                  title="Live Mode ပိတ်မည်"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Center Glowing Voice Orb */}
            <div className="flex flex-col items-center justify-center flex-1 space-y-8">
              <div className="relative flex items-center justify-center">
                <div
                  className={`absolute w-72 h-72 rounded-full blur-3xl transition-all duration-700 pointer-events-none ${
                    liveVoiceStatus === "listening"
                      ? "bg-cyan-500/30 animate-pulse"
                      : liveVoiceStatus === "thinking"
                      ? "bg-purple-500/30 animate-spin"
                      : liveVoiceStatus === "speaking"
                      ? "bg-pink-500/40 animate-ping"
                      : "bg-blue-500/20"
                  }`}
                />

                <div
                  className={`w-52 h-52 md:w-64 md:h-64 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 transform ${
                    liveVoiceStatus === "listening"
                      ? "bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-600 border-4 border-cyan-300/40 scale-105 shadow-cyan-500/50"
                      : liveVoiceStatus === "thinking"
                      ? "bg-gradient-to-r from-amber-400 via-purple-600 to-pink-500 border-4 border-purple-400/40 rotate-180 scale-100 shadow-purple-500/50"
                      : liveVoiceStatus === "speaking"
                      ? "bg-gradient-to-tr from-purple-500 via-pink-500 to-rose-400 border-4 border-pink-300/60 scale-110 shadow-pink-500/60 animate-pulse"
                      : "bg-slate-800 border-4 border-slate-700"
                  }`}
                >
                  <div className="text-center px-4">
                    <div className="text-5xl mb-2">
                      {liveVoiceStatus === "listening"
                        ? "🎙️"
                        : liveVoiceStatus === "thinking"
                        ? "✨"
                        : liveVoiceStatus === "speaking"
                        ? "🗣️"
                        : "🌙"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Myanmar Status Text */}
              <div className="text-center space-y-2 max-w-lg">
                <h2 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-purple-200 to-pink-200">
                  {liveVoiceStatus === "listening" && "အသံ နားထောင်နေသည်... (စကားပြောပါ)"}
                  {liveVoiceStatus === "thinking" && "Harmony AI စဉ်းစားနေသည်..."}
                  {liveVoiceStatus === "speaking" && "Harmony AI စကားပြောနေသည်..."}
                  {liveVoiceStatus === "idle" && "Live Voice အသင့်ဖြစ်နေပါသည်"}
                </h2>

                {liveVoiceTranscript && (
                  <div className="p-3 bg-slate-900/80 border border-cyan-500/30 rounded-2xl text-xs md:text-sm text-cyan-200 font-medium max-w-md mx-auto shadow-inner">
                    "{liveVoiceTranscript}"
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Floating Control Pill */}
            <div className="flex items-center justify-center w-full max-w-md mx-auto">
              <div className="flex items-center gap-3 bg-[#1e1e1e] p-2 px-4 rounded-full border border-white/10 shadow-2xl">
                <button
                  onClick={() => setIsLiveVoiceCompact(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Minimize2 className="w-4 h-4 text-slate-300" />
                  <span>Floating View</span>
                </button>

                <button
                  onClick={() => toggleLiveVoiceMode()}
                  className={`p-3 rounded-full transition cursor-pointer ${
                    isListening
                      ? "bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/40"
                      : "bg-slate-800 text-slate-400 hover:text-white"
                  }`}
                  title="Microphone Toggle"
                >
                  <Mic className="w-5 h-5" />
                </button>

                <button
                  onClick={() => toggleLiveVoiceMode()}
                  className="p-3 rounded-full bg-rose-600 text-white hover:bg-rose-500 font-bold transition shadow-lg cursor-pointer"
                  title="End Live Call"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )
      )}

      {/* CHILD CALMING MEDIA GALLERY MODAL */}
      {isChildMediaGalleryOpen && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#181a2e] border border-indigo-500/40 rounded-3xl p-6 max-w-2xl w-full space-y-5 shadow-2xl animate-fade-in text-slate-100 relative max-h-[85vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-indigo-900/60 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-2xl shadow-lg border border-blue-400/40">
                  🎵
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <span>သဘာဝ တေးဂီတ နှင့် ဗီဒီယိုများ</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-500/30">
                      My Calming Media
                    </span>
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    မိဘ/အုပ်ထိန်းသူမှ သမီးလေး/သားလေးအတွက် သီးသန့် ပြင်ဆင်ပေးထားသော စိတ်ငြိမ် တေးဂီတများ
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsChildMediaGalleryOpen(false);
                  setSelectedChildMediaItem(null);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selected Active Media Player Viewport */}
            {selectedChildMediaItem ? (
              <div className="bg-[#0f1120] border border-indigo-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">
                      {selectedChildMediaItem.modality === "video" ? "🎬" : selectedChildMediaItem.modality === "image" ? "🖼️" : "🎵"}
                    </span>
                    <h3 className="text-sm font-bold text-white">{selectedChildMediaItem.title}</h3>
                  </div>
                  <button
                    onClick={() => setSelectedChildMediaItem(null)}
                    className="text-xs text-indigo-300 hover:text-white underline cursor-pointer"
                  >
                    ← အခြား Media သို့ ပြန်သွားမည်
                  </button>
                </div>

                <div className="flex items-center justify-center min-h-[200px]">
                  {selectedChildMediaItem.modality === "video" || selectedChildMediaItem.mediaUrl?.endsWith(".mp4") || selectedChildMediaItem.mediaUrl?.endsWith(".webm") ? (
                    <video controls autoPlay src={selectedChildMediaItem.mediaUrl} className="w-full max-h-[300px] rounded-xl object-cover shadow-2xl border border-indigo-900/60" />
                  ) : selectedChildMediaItem.modality === "image" || selectedChildMediaItem.mediaUrl?.match(/\.(png|jpg|jpeg|gif|webp)$/i) ? (
                    <img src={selectedChildMediaItem.mediaUrl} alt={selectedChildMediaItem.title} className="w-full max-h-[300px] rounded-xl object-contain shadow-2xl border border-indigo-900/60" />
                  ) : (
                    <div className="w-full space-y-4 text-center py-6">
                      <div className="flex items-center justify-center gap-1.5 h-16">
                        <span className="w-2 h-12 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.4s]" />
                        <span className="w-2 h-16 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.2s]" />
                        <span className="w-2 h-10 bg-indigo-400 rounded-full animate-bounce" />
                        <span className="w-2 h-14 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-8 bg-pink-400 rounded-full animate-bounce [animation-delay:-0.1s]" />
                      </div>
                      <audio controls autoPlay src={selectedChildMediaItem.mediaUrl} className="w-full max-w-md mx-auto" />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Media Cards Grid */
              <div className="overflow-y-auto flex-1 pr-1 space-y-3">
                {childMediaList.length === 0 ? (
                  <div className="p-8 text-center bg-[#0f1120] border border-indigo-500/20 rounded-2xl space-y-2">
                    <p className="text-2xl">🎵</p>
                    <p className="text-xs text-slate-300 font-semibold">
                      Caregiver မှ Media မထည့်သွင်းရသေးပါ။ Caregiver Portal မှ Media အသစ် ထည့်သွင်းပေးပါ။
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {childMediaList.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedChildMediaItem(item)}
                        className="p-4 bg-[#0f1120] hover:bg-indigo-950/40 border border-indigo-500/30 hover:border-indigo-400/60 rounded-2xl transition cursor-pointer flex items-center gap-3.5 group shadow-lg active:scale-98"
                      >
                        <div className="w-12 h-12 rounded-xl bg-indigo-900/40 border border-indigo-500/30 flex items-center justify-center text-2xl group-hover:scale-110 transition shrink-0">
                          {item.modality === "video" ? "🎬" : item.modality === "image" ? "🖼️" : "🎵"}
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <h4 className="text-xs font-extrabold text-white truncate group-hover:text-indigo-200">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 font-semibold">
                              {item.sensoryTags && item.sensoryTags[0] ? item.sensoryTags[0] : "Sensory"}
                            </span>
                            <span className="text-[10px] text-cyan-300 font-bold flex items-center gap-1">
                              ▶️ ဖွင့်မည်
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t border-indigo-900/60 pt-3">
              <button
                onClick={() => {
                  setIsChildMediaGalleryOpen(false);
                  setSelectedChildMediaItem(null);
                }}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                ပိတ်မည် (Close)
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
