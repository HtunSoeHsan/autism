"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { 
  Smile, Mic, Send, Volume2, Sparkles, X, Play, Maximize2, Minimize2, 
  User, Check, Eye, Expand, Shrink, Brain, ShieldCheck, CheckCircle, MessageSquare, Heart
} from "lucide-react";

// Dynamically load 3D Avatar Canvas & Therapeutic Game Suite (No SSR)
const AvatarCanvas = dynamic(() => import("../../components/AvatarCanvas"), {
  ssr: false,
});

const TherapeuticGameSuite = dynamic(() => import("../../components/TherapeuticGameSuite"), {
  ssr: false,
});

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
            height: `${Math.floor(Math.random() * 20) + 8}px`,
            animationDelay: `${bar * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
};

export default function ChildDashboardPage() {
  const router = useRouter();
  const [inputText, setInputText] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Auth Guard Check: Redirect to /child-login if not logged in
  useEffect(() => {
    const childId = localStorage.getItem("active_child_id");
    if (!childId) {
      router.push("/child-login");
    }
  }, [router]);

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
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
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
  const [sidePanelMode, setSidePanelMode] = useState<"avatar" | "game">("avatar");
  const [sidePanelState, setSidePanelState] = useState<"split" | "maximized">("split");
  const [activeGameId, setActiveGameId] = useState<string | null>("game_air_drumming");
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);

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
  const [isProfileConfirmed, setIsProfileConfirmed] = useState(false);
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
    const activeChildId = typeof window !== "undefined" ? localStorage.getItem("active_child_id") || "sample-child-id-123" : "sample-child-id-123";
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

  // Web Speech Synthesis (TTS) Helper
  const speakResponse = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "my-MM";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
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
  const handleSendMessage = (textToSend?: string) => {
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

    const lower = text.toLowerCase();

    // INTENT DETECTOR: Avatar Selection Query
    if (lower.includes("avatar") || lower.includes("ရုပ်ပုံ") || lower.includes("မော်ဒယ်")) {
      setShowAvatarPickerModal(true);
      setSidePanelMode("avatar");
      setIsSidePanelOpen(true);

      const replyText = "၃D Avatar ရုပ်ပုံ ရွေးချယ်စရာများကို ဖွင့်ပေးထားပါတယ်! ကြိုက်နှစ်သက်ရာကို ရွေးချယ်ပါ 🎭✨";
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

    // INTENT DETECTOR: 3D Animation Commands
    if (lower.includes("ကပြ") || lower.includes("ကပါ") || lower.includes("dance") || lower.includes("လှုပ်ရှား")) {
      const animToPlay = adminAnimations.length > 0 ? adminAnimations[0].glbUrl : "sillydancing";
      setActiveAnimation(animToPlay);
      setSidePanelMode("avatar");
      setIsSidePanelOpen(true);
      setShowAvatarPickerModal(false);
      
      const replyText = "ကပြပါ့မယ်ဗျာ! ဘေးက Panel မှာ ၃D Avatar ကပြနေတာ ကြည့်ပေးပါ 💃✨";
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

      const replyText = "အလေးပြုလိုက်ပါတယ်ခင်ဗျာ! 🫡✨";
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
      const replyText = "Air Drumming Stage ကို ဘေးက Panel မှာ ဖွင့်ပေးထားပါတယ်! စတင်တီးခတ်ပါ 🥁";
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
      const replyText = "MediaPipe Air Drawing Pad ကို ဖွင့်ပေးထားပါတယ်! လေထဲတွင် လက်ညှိုးဖြင့် ပုံဆွဲပါ 🎨";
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

    // Default Conversational Reply
    let replyText = "မင်းပြောတာ ကြားပါတယ်ကွာ! ငါတို့ အတူတူ သီချင်းတီးမလား သို့မဟုတ် ပုံဆွဲကြမလား?";
    let card: any = undefined;

    if (lower.includes("ပျော်") || lower.includes("ကောင်း")) {
      replyText = "မင်း ပျော်နေတာ ကြားရတာ ငါလည်း ဝမ်းသာပါတယ်! ဒီနေ့ တီးဝိုင်းဗုံတီး ကစားကြရအောင် 🥁";
      card = {
        id: "game_air_drumming",
        title: "🥁 Air Drumming Concert Stage",
        description: "၆ မျိုးစုံ Drum kit ကို တီဝိုင်းသီချင်းများဖြင့် တီးခတ်ပါ",
        icon: "🥁",
        type: "air_drumming"
      };
    } else if (lower.includes("စိတ်ညစ်") || lower.includes("ဝမ်းနည်း") || lower.includes("ကြောက်")) {
      replyText = "စိတ်မပူပါနဲ့ကွာ၊ ငါ မင်းဘေးမှာ ရှိပါတယ်။ အတူတူ ပူပေါင်း ရှူသွင်း ရှူထုတ် လေ့ကျင့်ခန်း လုပ်ကြမလား? 🧘";
      card = {
        id: "game_breathing",
        title: "🧘 ပူပေါင်း အသက်ရှူ လေ့ကျင့်ခန်း",
        description: "စိတ်အေးချမ်းစေရန် ပူပေါင်းနှင့်အတူ အသက်ရှူပါ",
        icon: "🧘",
        type: "breathing"
      };
    }

    const replyMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: "companion",
      text: replyText,
      timestamp: timeStr,
      suggestionCard: card
    };

    setMessages((prev) => [...prev, replyMsg]);
    speakResponse(replyText);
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

  // Open Game / Tool in Side Panel
  const openGameInSidePanel = (gameId: string) => {
    setActiveGameId(gameId);
    setSidePanelMode("game");
    setIsSidePanelOpen(true);
    setShowAvatarPickerModal(false);
  };

  // Open 3D Avatar & Dance in Side Panel
  const openAvatarInSidePanel = (animTarget?: string) => {
    const target = animTarget || (adminAnimations.length > 0 ? adminAnimations[0].glbUrl : "sillydancing");
    setActiveAnimation(target);
    setSidePanelMode("avatar");
    setIsSidePanelOpen(true);
    setShowAvatarPickerModal(false);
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
    <div className="flex h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none relative">
      {/* BACKGROUND GRADIENT GLOWS */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-900/20 rounded-full blur-3xl pointer-events-none" />

      {/* MAIN CONTAINER (FULL SCREEN CHATGPT / CLAUDE STYLE FLEX SPLIT) */}
      <div className="flex w-full h-full relative z-10">
        
        {/* =========================================================================
           LEFT COLUMN: FULL-BLEED CHATGPT-STYLE MAIN CHAT INTERFACE
           ========================================================================= */}
        <div
          className={`flex flex-col h-full transition-all duration-300 ${
            isSidePanelOpen && sidePanelState === "maximized"
              ? "hidden"
              : isSidePanelOpen
              ? "w-full md:w-1/2 lg:w-5/12 border-r border-indigo-900/40 bg-slate-950/90"
              : "w-full h-full bg-slate-950/90"
          }`}
        >
          {/* MAIN CHAT HEADER */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-indigo-900/40 bg-slate-900/60 backdrop-blur-md w-full">
            <div className="flex items-center gap-3">
              {/* Child Profile Avatar / Image Badge */}
              <div 
                onClick={() => setShowChildProfileModal(true)}
                className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 border border-indigo-400/50 text-2xl shadow-lg cursor-pointer hover:scale-105 transition"
                title="Profile အချက်အလက် ကြည့်ရန်"
              >
                <span>🐻</span>
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-slate-900 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-black text-white tracking-wide flex items-center gap-2">
                    <span>{childProfileData?.name || (typeof window !== "undefined" ? localStorage.getItem("active_child_name") : "") || "သူငယ်ချင်းလေး"}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 border border-indigo-500/50 text-indigo-300 font-extrabold shadow">
                      {childProfileData?.age || 7} နှစ်
                    </span>
                  </h1>
                </div>
                <p className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
                  <span>Harmony AI Companion</span>
                  <span className="text-emerald-400 font-bold">• Active</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Fullscreen Mode Toggle Button */}
              <button
                onClick={toggleFullScreen}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition cursor-pointer"
                title="Full Screen Mode ⛶"
              >
                {isFullscreen ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? "Exit Full" : "Full Screen ⛶"}</span>
              </button>

              {/* Focus Mode Toggle */}
              <button
                onClick={() => setFocusMode(!focusMode)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                  focusMode
                    ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                    : "bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
                title="အာရုံစူးစိုက်မှု အေးချမ်းရေး မုဒ်"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{focusMode ? "Focus" : "Focus"}</span>
              </button>

              {/* View Child Profile Modal Button */}
              <button
                onClick={() => setShowChildProfileModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-blue-400/50 cursor-pointer"
                title="ကလေး Profile အချက်အလက်များ ကြည့်ရန်"
              >
                <User className="w-3.5 h-3.5" />
                <span>👤 Profile</span>
              </button>

              {/* Open 3D Avatar Side Panel Button */}
              <button
                onClick={() => openAvatarInSidePanel()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-purple-400/50 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>3D Avatar 💃</span>
              </button>

              {/* Game 1: Air Drumming */}
              {(!childControls?.allowedGames || childControls.allowedGames.includes("air_drumming")) && (
                <button
                  onClick={() => openGameInSidePanel("game_air_drumming")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-amber-400/50 cursor-pointer"
                  title="🥁 Air Drumming Stage"
                >
                  <span>🥁 Drums</span>
                </button>
              )}

              {/* Game 2: Air Drawing */}
              {(!childControls?.allowedGames || childControls.allowedGames.includes("air_drawing")) && (
                <button
                  onClick={() => openGameInSidePanel("game_air_drawing")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-cyan-400/50 cursor-pointer"
                  title="🎨 Air Drawing & Vision AI"
                >
                  <span>🎨 Drawing</span>
                </button>
              )}

              {/* Game 3: Music Tiles */}
              {(!childControls?.allowedGames || childControls.allowedGames.includes("music_tiles")) && (
                <button
                  onClick={() => openGameInSidePanel("game_music_tiles")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-emerald-400/50 cursor-pointer"
                  title="🎵 Music Tiles Piano"
                >
                  <span>🎵 Music Tiles</span>
                </button>
              )}

              {/* Game 4: Memory Match */}
              {(!childControls?.allowedGames || childControls.allowedGames.includes("memory_match")) && (
                <button
                  onClick={() => openGameInSidePanel("game_memory_match")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-indigo-400/50 cursor-pointer"
                  title="🧩 Sensory Memory Match"
                >
                  <span>🧩 Memory</span>
                </button>
              )}

              {/* Game 5: Breathing Bubble */}
              {(!childControls?.allowedGames || childControls.allowedGames.includes("breathing")) && (
                <button
                  onClick={() => openGameInSidePanel("game_breathing")}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-pink-400/50 cursor-pointer"
                  title="🫁 4-7-8 Breathing Bubble"
                >
                  <span>🫁 Breathing</span>
                </button>
              )}
            </div>
          </div>

          {/* CHAT MESSAGES STREAM - CHATGPT FULL-BLEED STREAM */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-5 no-scrollbar w-full max-w-5xl mx-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "child" ? "items-end" : "items-start"}`}
              >
                <div className="flex items-end gap-3 max-w-[85%]">
                  {msg.sender === "companion" && (
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white text-xs font-black shadow-md flex-shrink-0">
                      AI
                    </div>
                  )}

                  <div
                    className={`rounded-3xl px-5 py-4 shadow-xl text-sm md:text-base leading-relaxed ${
                      msg.sender === "child"
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none border border-purple-400/30"
                        : "bg-slate-900/90 text-slate-100 border border-indigo-900/60 rounded-bl-none backdrop-blur-md"
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span className="text-[10px] text-slate-400 font-semibold block mt-2 text-right">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>

                {/* INLINE SUGGESTION CARD INSIDE CHAT STREAM */}
                {msg.suggestionCard && (
                  <div className="mt-3 ml-12 max-w-md w-full">
                    <div
                      onClick={() => openGameInSidePanel(msg.suggestionCard!.id)}
                      className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-purple-950/90 border border-purple-500/40 hover:border-pink-400/80 transition-all transform hover:-translate-y-1 shadow-2xl cursor-pointer group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl p-2 rounded-xl bg-purple-900/40 group-hover:scale-110 transition">
                            {msg.suggestionCard.icon}
                          </span>
                          <div>
                            <h4 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-pink-300 group-hover:text-pink-300">
                              {msg.suggestionCard.title}
                            </h4>
                            <p className="text-xs text-slate-400 font-medium">
                              {msg.suggestionCard.description}
                            </p>
                          </div>
                        </div>
                        <Play className="w-5 h-5 text-purple-400 group-hover:text-pink-300 group-hover:translate-x-1 transition" />
                      </div>
                      <div className="mt-2 text-[11px] text-purple-300 font-extrabold text-right">
                        ဘေး Panel တွင် ဖွင့်ပါ ➔
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={chatBottomRef} />
          </div>

          {/* CHAT INPUT BAR & LIVE VOICE CONTROLLER - CHATGPT FULL-BLEED FOOTER */}
          <div className="p-4 md:p-6 border-t border-indigo-900/40 bg-slate-900/80 backdrop-blur-md w-full">
            <div className="max-w-5xl mx-auto flex flex-col gap-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar text-xs">
                <button
                  onClick={() => {
                    setSidePanelMode("avatar");
                    setIsSidePanelOpen(true);
                    setShowAvatarPickerModal(true);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-pink-900/40 hover:bg-pink-800/60 border border-pink-700/50 text-pink-200 font-bold transition flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <span>🎭 Avatar ရွေးမည်</span>
                </button>
                <button
                  onClick={() => handleSendMessage("ကပြပါလား")}
                  className="px-3.5 py-1.5 rounded-full bg-purple-900/40 hover:bg-purple-800/60 border border-purple-700/50 text-purple-200 font-bold transition flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <span>💃 ကပြပါလား</span>
                </button>
                <button
                  onClick={() => openGameInSidePanel("game_air_drumming")}
                  className="px-3.5 py-1.5 rounded-full bg-amber-900/40 hover:bg-amber-800/60 border border-amber-700/50 text-amber-200 font-bold transition flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <span>🥁 Air Drumming</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={toggleVoiceListen}
                  className={`p-4 rounded-2xl transition-all transform active:scale-95 shadow-xl flex items-center justify-center cursor-pointer ${
                    isListening
                      ? "bg-gradient-to-r from-red-600 to-pink-600 text-white animate-pulse ring-4 ring-pink-500/50 shadow-pink-500/50"
                      : "bg-slate-800 hover:bg-slate-700 text-purple-300 border border-indigo-700/60"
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
                  className="flex-1 bg-slate-950 border border-indigo-900/80 rounded-2xl px-5 py-3.5 text-sm md:text-base text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-inner"
                />

                <button
                  onClick={() => handleSendMessage()}
                  className="p-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold shadow-lg transition active:scale-95 cursor-pointer"
                >
                  <Send className="w-5 h-5" />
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
                onClick={() => setShowChildProfileModal(false)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                ပိတ်မည် (Close)
              </button>
            </div>

          </div>
        </div>
      )}

      </div>
    </div>
  );
}
