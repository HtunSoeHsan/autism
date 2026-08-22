"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Users, AlertTriangle, Activity, Volume2, ShieldAlert,
  BarChart3, FileText, Heart, Plus, Sparkles, Filter, CheckCircle2, XCircle,
  Image as ImageIcon, Mic, Check, X, LogOut, User, Brain, Stethoscope,
  PhoneCall, Pill, Shield, BookOpen, Smile, MessageSquare, Edit, Edit3
} from "lucide-react";

interface ChildProfile {
  id: string;
  name: string;
  age: number;
  color: string;
  anxietyIndex: number;
  emotion: string;
  hasActiveAlert: boolean;
  alertMessage?: string;
  sensitivity: "High" | "Medium" | "Low";
  // Extended profile
  autismLevel?: number | null;
  communicationLevel?: string | null;
  triggers?: string[];
  calmingStrategies?: string[];
  likes?: string[];
  dislikes?: string[];
  medications?: string[];
  allergies?: string[];
  therapyTypes?: string[];
  emergencyContact?: { name: string; phone: string; relation: string } | null;
  notes?: string | null;
  allowedGames?: string[];
  dailyTimeLimit?: number | null;
  bedtimeLock?: boolean;
}

interface MediaItem {
  id: string;
  title: string;
  modality: string;
  mediaUrl?: string | null;
  r2StorageKey?: string | null;
  sensoryTag: string; // e.g. "တိတ်ဆိတ်", "အသံကျယ်"
  isRisky?: boolean;
  isPersonalized: boolean;
  assignedChildId: string | null;
  assignedChildName: string; // e.g. "အားလုံး", "Hnin ချည်း"
  assignedChildColor?: string;
  typeIcon?: "image" | "mic" | "default";
  successRate: number | null; // e.g. 86 or null if no data
  isEnabled: boolean;
}

export default function CaregiverPortal() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticatedUser, setAuthenticatedUser] = useState<{ id: string; email: string } | null>(null);

  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "profile" | "trend" | "logs" | "telegram">("overview");
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>("ALL");
  const [mainNav, setMainNav] = useState<"children" | "media" | "games" | "burnout" | "telegram">("children");

  // Telegram Bot Pairing State
  const [telegramPairingCode, setTelegramPairingCode] = useState<string | null>(null);
  const [telegramDeepLink, setTelegramDeepLink] = useState<string | null>(null);
  const [isTelegramLinked, setIsTelegramLinked] = useState<boolean>(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState<boolean>(false);

  // Modal State for Adding New Media & Cloudflare R2 Uploads
  const [isAddMediaOpen, setIsAddMediaOpen] = useState(false);
  const [uploadSourceType, setUploadSourceType] = useState<"file" | "url">("file");
  const [newMediaTitle, setNewMediaTitle] = useState("");
  const [newMediaDirectUrl, setNewMediaDirectUrl] = useState("");
  const [newMediaSensoryTag, setNewMediaSensoryTag] = useState("တိတ်ဆိတ်");
  const [newMediaCaregiverNotes, setNewMediaCaregiverNotes] = useState("");
  const [newMediaIsPersonalized, setNewMediaIsPersonalized] = useState(false);
  const [newMediaAssignedChildId, setNewMediaAssignedChildId] = useState("");
  const [newMediaSelectedChildIds, setNewMediaSelectedChildIds] = useState<string[]>([]);
  const [newMediaFile, setNewMediaFile] = useState<File | null>(null);
  const [newMediaCategory, setNewMediaCategory] = useState<"audio" | "video" | "image" | "custom">("audio");
  const [isUploadingR2, setIsUploadingR2] = useState(false);
  const [r2Config, setR2Config] = useState<{ isR2Configured: boolean; bucketName: string; publicDomain: string } | null>(null);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [activePreviewItem, setActivePreviewItem] = useState<MediaItem | null>(null);

  // Modal State for Creating/Editing Child Account
  const [isAddChildOpen, setIsAddChildOpen] = useState(false);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [childModalStep, setChildModalStep] = useState<1 | 2>(1);
  // Step 1 fields
  const [newChildName, setNewChildName] = useState("");
  const [newChildUsername, setNewChildUsername] = useState("");
  const [usernameCheckMessage, setUsernameCheckMessage] = useState<{ available?: boolean; message?: string } | null>(null);
  const [newChildPassword, setNewChildPassword] = useState("");
  const [newChildAge, setNewChildAge] = useState("7");
  const [newChildAvatar, setNewChildAvatar] = useState<"bear" | "robot" | "star">("bear");
  // Step 2 fields
  const [newChildAutismLevel, setNewChildAutismLevel] = useState<"" | "1" | "2" | "3">("1");
  const [newChildCommLevel, setNewChildCommLevel] = useState("phrase");
  const [newChildTriggers, setNewChildTriggers] = useState<string[]>([]);
  const [newChildCalming, setNewChildCalming] = useState<string[]>([]);
  const [newChildLikes, setNewChildLikes] = useState<string[]>([]);
  const [newChildDislikes, setNewChildDislikes] = useState<string[]>([]);
  const [newChildMedications, setNewChildMedications] = useState<string[]>([]);
  const [newChildAllergies, setNewChildAllergies] = useState<string[]>([]);
  const [newChildTherapy, setNewChildTherapy] = useState<string[]>([]);
  const [newChildEmergencyName, setNewChildEmergencyName] = useState("");
  const [newChildEmergencyPhone, setNewChildEmergencyPhone] = useState("");
  const [newChildEmergencyRelation, setNewChildEmergencyRelation] = useState("မိဘ");
  const [newChildNotes, setNewChildNotes] = useState("");
  // Tag input buffers
  const [tagInputs, setTagInputs] = useState<Record<string, string>>({
    triggers: "", calming: "", likes: "", dislikes: "", medications: "", allergies: ""
  });
  const [childModalError, setChildModalError] = useState("");
  const [childModalLoading, setChildModalLoading] = useState(false);

  const fetchTelegramStatus = async () => {
    try {
      const res = await fetch("http://localhost:4001/api/parents/telegram-status");
      const data = await res.json();
      if (data.success) {
        setIsTelegramLinked(data.isLinked);
      }
    } catch (e) {
      console.error("Fetch Telegram status error:", e);
    }
  };

  const handleGenerateTelegramCode = async () => {
    setIsGeneratingCode(true);
    try {
      const res = await fetch("http://localhost:4001/api/parents/telegram-pairing-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await res.json();
      if (data.success) {
        setTelegramPairingCode(data.pairingCode);
        setTelegramDeepLink(data.deepLink);
      }
    } catch (e) {
      console.error("Generate Telegram code error:", e);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  useEffect(() => {
    fetchTelegramStatus();
    const token = localStorage.getItem("teacher_token");
    if (!token) {
      router.push("/caregiver-portal/login");
      return;
    }

    fetch("http://localhost:4001/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.user) {
          setAuthenticatedUser(data.user);
          // Fetch registered children for caregiver if available
          fetch("http://localhost:4001/api/caregiver/children", {
            headers: { Authorization: `Bearer ${token}` }
          })
            .then(res => res.json())
            .then(cData => {
              if (cData.success && cData.children && cData.children.length > 0) {
                const mapped: ChildProfile[] = cData.children.map((c: any, index: number) => ({
                  id: c.id,
                  name: c.name,
                  age: c.age || 7,
                  color: index === 0 ? "bg-rose-500/20 text-rose-300 border-rose-500/40" : index === 1 ? "bg-blue-500/20 text-blue-300 border-blue-500/40" : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
                  anxietyIndex: 0.35,
                  emotion: "Happy",
                  hasActiveAlert: false,
                  sensitivity: "Medium",
                  autismLevel: c.autismLevel,
                  communicationLevel: c.communicationLevel,
                  triggers: c.triggers || [],
                  calmingStrategies: c.calmingStrategies || [],
                  likes: c.likes || [],
                  dislikes: c.dislikes || [],
                  medications: c.medications || [],
                  allergies: c.allergies || [],
                  therapyTypes: c.therapyTypes || [],
                  emergencyContact: c.emergencyContact || null,
                  notes: c.notes || null
                }));
                setChildren(mapped);
                if (mapped.length > 0) {
                  setNewMediaAssignedChildId(mapped[0].id);
                  setNewMediaSelectedChildIds([mapped[0].id]);
                }
              }

              // Fetch Real Media Items & Cloudflare R2 Config from Backend API
              fetch("http://localhost:4001/api/caregiver/media", {
                headers: { Authorization: `Bearer ${token}` }
              })
                .then(mRes => mRes.json())
                .then(mData => {
                  if (mData.success && mData.media) {
                    setMediaList(mData.media);
                  }
                })
                .catch(() => { });

              fetch("http://localhost:4001/api/caregiver/r2-config", {
                headers: { Authorization: `Bearer ${token}` }
              })
                .then(rRes => rRes.json())
                .then(rData => {
                  if (rData.success) {
                    setR2Config(rData);
                  }
                })
                .catch(() => { });
            })
            .catch(err => console.error("Error fetching caregiver children:", err))
            .finally(() => setAuthLoading(false));
        } else {
          localStorage.removeItem("teacher_token");
          localStorage.removeItem("teacher_user");
          router.push("/caregiver-portal/login");
        }
      })
      .catch(() => {
        const storedUser = localStorage.getItem("teacher_user");
        if (storedUser) {
          try {
            setAuthenticatedUser(JSON.parse(storedUser));
            setAuthLoading(false);
          } catch {
            router.push("/caregiver-portal/login");
          }
        } else {
          router.push("/caregiver-portal/login");
        }
      });
  }, [router]);

  // Real-time Username Uniqueness Checker
  useEffect(() => {
    if (!newChildUsername.trim() || editingChildId) {
      setUsernameCheckMessage(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`http://localhost:4001/api/caregiver/check-username?username=${encodeURIComponent(newChildUsername.trim())}`)
        .then(res => res.json())
        .then(data => setUsernameCheckMessage(data))
        .catch(() => setUsernameCheckMessage(null));
    }, 350);
    return () => clearTimeout(timer);
  }, [newChildUsername, editingChildId]);

  const handleLogout = () => {
    localStorage.removeItem("teacher_token");
    localStorage.removeItem("teacher_user");
    router.push("/caregiver-portal/login");
  };

  const activeAlerts = children.filter(c => c.hasActiveAlert);
  const selectedChild = children.find(c => c.id === selectedChildId);

  const toggleMediaEnabled = (id: string) => {
    const token = localStorage.getItem("teacher_token");
    setMediaList(prev => prev.map(m => m.id === id ? { ...m, isEnabled: !m.isEnabled } : m));
    if (token) {
      fetch(`http://localhost:4001/api/caregiver/media/${id}/toggle`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => { });
    }
  };

  const handleDeleteMedia = async (id: string) => {
    const token = localStorage.getItem("teacher_token");
    setMediaList(prev => prev.filter(m => m.id !== id));
    if (token) {
      try {
        await fetch(`http://localhost:4001/api/caregiver/media/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Error deleting media item:", err);
      }
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMediaTitle.trim()) return;

    const token = localStorage.getItem("teacher_token");
    let targetChildName = "အားလုံး";

    if (newMediaIsPersonalized) {
      const foundChild = children.find(c => c.id === newMediaAssignedChildId);
      if (foundChild) {
        targetChildName = `${foundChild.name} ချည်း`;
      }
    }

    setIsUploadingR2(true);

    try {
      const formData = new FormData();
      formData.append("title", newMediaTitle.trim());
      formData.append("sensoryTag", newMediaSensoryTag);
      formData.append("isPersonalized", String(newMediaIsPersonalized));
      if (newMediaIsPersonalized) {
        formData.append("assignedChildId", newMediaAssignedChildId);
      }
      formData.append("modality", newMediaCategory);

      if (uploadSourceType === "file" && newMediaFile) {
        formData.append("file", newMediaFile);
      } else if (uploadSourceType === "url" && newMediaDirectUrl) {
        formData.append("mediaUrl", newMediaDirectUrl.trim());
      }

      if (token) {
        const res = await fetch("http://localhost:4001/api/caregiver/media/upload", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        });
        const data = await res.json();
        if (data.success && data.item) {
          setMediaList(prev => [{
            ...data.item,
            assignedChildName: targetChildName,
            sensoryTag: newMediaSensoryTag
          }, ...prev]);
        }
      }
    } catch (err) {
      console.error("Error uploading media to Cloudflare R2:", err);
    } finally {
      setIsUploadingR2(false);
    }

    setNewMediaTitle("");
    setNewMediaDirectUrl("");
    setNewMediaSensoryTag("တိတ်ဆိတ်");
    setNewMediaCaregiverNotes("");
    setNewMediaIsPersonalized(false);
    setNewMediaFile(null);
    setPreviewMediaUrl(null);
    setIsAddMediaOpen(false);
  };

  const resetChildModal = () => {
    setEditingChildId(null);
    setChildModalStep(1);
    setNewChildName(""); setNewChildUsername(""); setNewChildPassword(""); setNewChildAge("7"); setNewChildAvatar("bear");
    setNewChildAutismLevel("1"); setNewChildCommLevel("phrase");
    setNewChildTriggers([]); setNewChildCalming([]); setNewChildLikes([]); setNewChildDislikes([]);
    setNewChildMedications([]); setNewChildAllergies([]); setNewChildTherapy([]);
    setNewChildEmergencyName(""); setNewChildEmergencyPhone(""); setNewChildEmergencyRelation("မိဘ");
    setNewChildNotes(""); setChildModalError("");
    setTagInputs({ triggers: "", calming: "", likes: "", dislikes: "", medications: "", allergies: "" });
  };

  const openEditChildModal = (child: ChildProfile) => {
    setEditingChildId(child.id);
    setChildModalStep(1);
    setNewChildName(child.name);
    setNewChildUsername(child.id);
    setNewChildPassword("••••••••");
    setNewChildAge(String(child.age));
    setNewChildAutismLevel(child.autismLevel ? String(child.autismLevel) as any : "1");
    setNewChildCommLevel(child.communicationLevel || "phrase");
    setNewChildTriggers(child.triggers || []);
    setNewChildCalming(child.calmingStrategies || []);
    setNewChildLikes(child.likes || []);
    setNewChildDislikes(child.dislikes || []);
    setNewChildMedications(child.medications || []);
    setNewChildAllergies(child.allergies || []);
    setNewChildTherapy(child.therapyTypes || []);
    setNewChildEmergencyName(child.emergencyContact?.name || "");
    setNewChildEmergencyPhone(child.emergencyContact?.phone || "");
    setNewChildEmergencyRelation(child.emergencyContact?.relation || "မိဘ");
    setNewChildNotes(child.notes || "");
    setChildModalError("");
    setIsAddChildOpen(true);
  };

  const addTag = (field: string, setter: React.Dispatch<React.SetStateAction<string[]>>, current: string[]) => {
    const val = tagInputs[field]?.trim();
    if (val && !current.includes(val)) setter([...current, val]);
    setTagInputs(prev => ({ ...prev, [field]: "" }));
  };

  const removeTag = (setter: React.Dispatch<React.SetStateAction<string[]>>, current: string[], idx: number) => {
    setter(current.filter((_, i) => i !== idx));
  };

  const THERAPY_OPTIONS = ["ABA", "Speech Therapy", "Occupational Therapy (OT)", "Physical Therapy (PT)", "Play Therapy", "Music Therapy"];

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildName.trim()) {
      setChildModalError("ကျေးဇူးပြု၍ ကလေးအမည် ပြည့်စုံစွာ ဖြည့်စွက်ပါ");
      return;
    }

    if (!editingChildId && (!newChildUsername.trim() || !newChildPassword.trim())) {
      setChildModalError("ကျေးဇူးပြု၍ Username နှင့် Password ပြည့်စုံစွာ ဖြည့်စွက်ပါ");
      return;
    }

    const token = localStorage.getItem("teacher_token");
    setChildModalLoading(true);
    setChildModalError("");

    const payload = {
      name: newChildName.trim(),
      ...(newChildUsername ? { username: newChildUsername.trim() } : {}),
      ...(newChildPassword && newChildPassword !== "••••••••" ? { password: newChildPassword.trim() } : {}),
      age: parseInt(newChildAge) || 7,
      sensoryPreferences: { avatarType: newChildAvatar, soundSensitivity: "medium", colorPreference: "cool" },
      autismLevel: newChildAutismLevel ? parseInt(newChildAutismLevel) : null,
      communicationLevel: newChildCommLevel,
      triggers: newChildTriggers,
      calmingStrategies: newChildCalming,
      likes: newChildLikes,
      dislikes: newChildDislikes,
      medications: newChildMedications,
      allergies: newChildAllergies,
      therapyTypes: newChildTherapy,
      emergencyContact: newChildEmergencyName ? {
        name: newChildEmergencyName.trim(),
        phone: newChildEmergencyPhone.trim(),
        relation: newChildEmergencyRelation
      } : null,
      notes: newChildNotes.trim() || null
    };

    try {
      if (editingChildId) {
        // UPDATE MODE
        if (token) {
          await fetch(`http://localhost:4001/api/caregiver/child/${editingChildId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          }).catch(err => console.error("Update API call failed:", err));
        }

        // Update local state
        setChildren(prev => prev.map(c => {
          if (c.id === editingChildId) {
            return {
              ...c,
              name: payload.name,
              age: payload.age,
              autismLevel: payload.autismLevel,
              communicationLevel: payload.communicationLevel,
              triggers: payload.triggers,
              calmingStrategies: payload.calmingStrategies,
              likes: payload.likes,
              dislikes: payload.dislikes,
              medications: payload.medications,
              allergies: payload.allergies,
              therapyTypes: payload.therapyTypes,
              emergencyContact: payload.emergencyContact,
              notes: payload.notes
            };
          }
          return c;
        }));

        setIsAddChildOpen(false);
        resetChildModal();
      } else {
        // CREATE MODE
        const res = await fetch("http://localhost:4001/api/caregiver/child", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok && data.success && data.child) {
          const newProfile: ChildProfile = {
            id: data.child.id,
            name: data.child.name,
            age: data.child.age,
            color: "bg-purple-500/20 text-purple-300 border-purple-500/40",
            anxietyIndex: 0.20,
            emotion: "Happy",
            hasActiveAlert: false,
            sensitivity: "Medium",
            autismLevel: data.child.autismLevel,
            communicationLevel: data.child.communicationLevel,
            triggers: data.child.triggers || [],
            calmingStrategies: data.child.calmingStrategies || [],
            likes: data.child.likes || [],
            dislikes: data.child.dislikes || [],
            therapyTypes: data.child.therapyTypes || [],
          };
          setChildren(prev => [...prev, newProfile]);
          setIsAddChildOpen(false);
          resetChildModal();
        } else {
          setChildModalError(data.error || "အကောင့်ဖန်တီးခြင်း မအောင်မြင်ပါ။");
        }
      }
    } catch (err: any) {
      console.error(err);
      setChildModalError("Server သို့ ချိတ်ဆက်၍ မရပါ။");
    } finally {
      setChildModalLoading(false);
    }
  };

  const filteredMedia = mediaList.filter(m => {
    if (selectedChildFilter === "ALL") return true;
    return !m.assignedChildId || m.assignedChildId === selectedChildFilter;
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#121212] text-slate-100 flex flex-col items-center justify-center gap-3 font-sans select-none">
        <div className="w-9 h-9 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-slate-400">Authenticating Caregiver Session...</p>
      </div>
    );
  }

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-[#121212] text-slate-100 flex flex-col font-sans select-none">

      {/* 1. TOP FIXED NAVBAR */}
      <header className="h-16 flex-shrink-0 bg-[#181818] border-b border-[#262626] px-6 flex items-center justify-between z-30 shadow-md">

        {/* Left Logo / Brand */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setMainNav("children"); setSelectedChildId(null); setIsAddChildOpen(false); }}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-900/30">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-sm text-slate-100 tracking-wide">AutismCare</h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-950/80 border border-blue-800 text-blue-300">
                Caregiver Portal
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Sensory & Behavioral Management Console</p>
          </div>
        </div>



        {/* Right Status & Profile Controls */}
        <div className="flex items-center gap-4">
          {activeAlerts.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-red-950/80 border border-red-800 text-rose-300 rounded-full text-xs font-bold animate-pulse">
              <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
              <span>{activeAlerts.length} Meltdown Active</span>
            </div>
          )}

          {authenticatedUser && (
            <div className="flex items-center gap-2 pl-3 border-l border-[#2e2e2e]">
              <div className="w-8 h-8 rounded-full bg-blue-900/40 border border-blue-700/50 flex items-center justify-center text-blue-300 font-bold text-xs">
                {authenticatedUser.email[0].toUpperCase()}
              </div>
              <span className="text-xs text-slate-300 font-medium hidden md:inline truncate max-w-[150px]">
                {authenticatedUser.email}
              </span>
            </div>
          )}

          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2 bg-[#222222] hover:bg-red-950/50 hover:text-red-400 border border-[#333333] text-slate-400 rounded-xl transition"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

      </header>

      {/* 2. BODY SECTION (Fixed height below Top Navbar) */}
      <div className="flex-1 flex overflow-hidden">

        {/* LEFT SIDEBAR (Fixed & Independent Scroll) */}
        <aside className="w-60 flex-shrink-0 bg-[#181818] border-r border-[#262626] p-5 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-6">
            <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase">Account Navigation</span>

            <nav className="space-y-1.5">
              <button
                onClick={() => { setMainNav("children"); setSelectedChildId(null); setIsAddChildOpen(false); }}
                className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition ${mainNav === "children" && !selectedChildId && !isAddChildOpen ? "bg-[#282828] text-white border border-[#383838]" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                <Users className="h-4 w-4 text-blue-400" />
                <span>ကလေးများ Overview ({children.length})</span>
              </button>

              <button
                onClick={() => { setMainNav("media"); setIsAddChildOpen(false); }}
                className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition ${mainNav === "media" ? "bg-[#282828] text-white border border-[#383838]" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                <Activity className="h-4 w-4 text-emerald-400" />
                <span>🎵 Media စီမံခန့်ခွဲမှု</span>
              </button>

              <button
                onClick={() => { setMainNav("games"); setIsAddChildOpen(false); }}
                className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition ${mainNav === "games" ? "bg-[#282828] text-white border border-[#383838]" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                <Brain className="h-4 w-4 text-purple-400" />
                <span>🎮 Games Controls</span>
              </button>

              <button
                onClick={() => { setMainNav("burnout"); setIsAddChildOpen(false); }}
                className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition ${mainNav === "burnout" ? "bg-[#282828] text-white border border-[#383838]" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                <Heart className="h-4 w-4 text-rose-400" />
                <span>မိသားစု ပံ့ပိုးမှု</span>
              </button>

              <button
                onClick={() => { setMainNav("telegram"); setIsAddChildOpen(false); setSelectedChildId(null); }}
                className={`w-full p-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold transition ${mainNav === "telegram" ? "bg-[#282828] text-white border border-[#383838]" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                <span>📱 Telegram Bot & Notis</span>
              </button>
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="pt-4 border-t border-[#262626] space-y-3">
            <div className="p-3 bg-[#121212] border border-[#2a2a2a] rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-slate-400 block">Logged in as:</span>
              <p className="text-xs font-semibold text-slate-200 truncate">{authenticatedUser?.email || "Caregiver"}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full p-2 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center gap-2 text-xs font-semibold transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ထွက်မည် (Logout)</span>
            </button>
          </div>
        </aside>

        {/* CENTER MAIN CONTENT WORKSPACE (ONLY THIS AREA IS SCROLLABLE!) */}
        <main className="flex-1 bg-[#121212] p-8 overflow-y-auto">

          {/* SCREEN 1: SENSORY MEDIA CATALOG */}
          {mainNav === "media" && (
            <div className="space-y-6 max-w-5xl">
              {/* Header + Add Media Button */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <span>Media Catalog</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 font-semibold">
                      📁 Sensory Library
                    </span>
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    ASD ကလေးများ စိတ်တည်ငြိမ်စေရန် သဘာဝတေးဂီတ၊ အသံဖိုင်များနှင့် ဗီဒီယိုများကို စီမံနိုင်ပါသည်
                  </p>
                </div>
                <button
                  onClick={() => setIsAddMediaOpen(true)}
                  className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/40 text-white rounded-xl text-xs font-bold shadow-lg flex items-center gap-2 transition active:scale-95 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Media အသစ်ထည့်ရန်</span>
                </button>
              </div>

              {/* Storage Status Header Banner (Clean Non-Technical UI) */}
              <div className="bg-[#181a20] border border-[#2b2f3a] rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-black text-lg shadow-inner shrink-0">
                    ☁️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-100">Sensory Media Storage Center</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        🟢 စနစ် ချိတ်ဆက်ထားသည် (Ready)
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      အသံဖိုင်များ၊ ဗီဒီယိုများနှင့် ဓာတ်ပုံများကို အကန့်အသတ်မရှိ သိမ်းဆည်း ဖွင့်ပြနိုင်ပါသည်
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-300 bg-[#242731] px-3 py-1.5 rounded-xl border border-[#333745]">
                    ⚡ High Speed Playback Stream
                  </span>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-3 overflow-x-auto py-1">
                <button
                  onClick={() => setSelectedChildFilter("ALL")}
                  className={`px-5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${selectedChildFilter === "ALL"
                      ? "bg-blue-600 text-white border border-blue-400/50 shadow"
                      : "bg-[#1e1e1e] text-slate-400 hover:text-slate-200 border border-[#2e2e2e]"
                    }`}
                >
                  အားလုံး ({mediaList.length})
                </button>

                {children.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedChildFilter(c.id)}
                    className={`px-5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${selectedChildFilter === c.id
                        ? "bg-blue-600 text-white border border-blue-400/50 shadow"
                        : "bg-[#1e1e1e] text-slate-400 hover:text-slate-200 border border-[#2e2e2e]"
                      }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* Media Table with Preview Player Button */}
              <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl overflow-hidden shadow-2xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2e2e2e] text-slate-400 text-xs font-medium bg-[#161616]">
                      <th className="p-4 pl-6">Media File</th>
                      <th className="p-4">Direct Preview / Player</th>
                      <th className="p-4">သက်ဆိုင်သော ကလေး</th>
                      <th className="p-4">Sensory tag</th>
                      <th className="p-4 pr-6">အခြေအနေ & Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2a2a] text-sm">
                    {filteredMedia.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500 text-xs">
                          Media ဖိုင် မရှိသေးပါ။ "Media အသစ်ထည့်ရန်" ခလုတ်ကို နှိပ်၍ ဖိုင်တင်ပါ သို့မဟုတ် ထည့်သွင်းပါ။
                        </td>
                      </tr>
                    ) : (
                      filteredMedia.map(m => (
                        <tr key={m.id} className="hover:bg-[#242424] transition">

                          {/* Column 1: Media Title & Clean Format Badge */}
                          <td className="p-4 pl-6 font-semibold text-slate-200">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-[#2a2a2a] border border-[#383838] flex items-center justify-center text-base shrink-0">
                                {m.modality === "video" ? "🎬" : m.modality === "image" ? "🖼️" : "🎵"}
                              </div>
                              <div>
                                <p className="font-bold text-slate-100 text-xs">{m.title}</p>
                                <span className="text-[10px] text-blue-400 font-semibold block">
                                  {m.modality === "video" ? "🎬 Calming Video" : m.modality === "image" ? "🖼️ Sensory Photo" : "🎵 Audio Sound"}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Column 2: Direct Interactive Player & Dedicated Preview Modal Trigger */}
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {m.mediaUrl ? (
                                m.modality === "video" || m.mediaUrl.endsWith(".mp4") || m.mediaUrl.endsWith(".webm") ? (
                                  <video controls src={m.mediaUrl} className="h-12 w-20 rounded-lg object-cover border border-[#383838]" />
                                ) : m.modality === "image" || m.mediaUrl.match(/\.(png|jpg|jpeg|gif|webp)$/i) ? (
                                  <img src={m.mediaUrl} alt={m.title} className="h-10 w-10 rounded-lg object-cover border border-[#383838]" />
                                ) : (
                                  <audio controls src={m.mediaUrl} className="h-8 max-w-[180px]" />
                                )
                              ) : (
                                <span className="text-xs text-slate-500 italic">—</span>
                              )}

                              {/* Dedicated Fullscreen Preview Player Button */}
                              <button
                                onClick={() => setActivePreviewItem(m)}
                                className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/40 text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
                                title="Media Player ဖြင့် ဖွင့်ကြည့်မည်"
                              >
                                <span>▶️ ဖွင့်ကြည့်မည်</span>
                              </button>
                            </div>
                          </td>

                          {/* Column 3: Thasaing Thaw Kalay (Assigned Child Badge) */}
                          <td className="p-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 w-fit ${m.isPersonalized
                                ? m.assignedChildColor || "bg-red-950/80 text-rose-300 border-rose-900/60"
                                : "bg-[#282828] border-[#383838] text-slate-400"
                              }`}>
                              {m.typeIcon === "image" && <ImageIcon className="h-3 w-3" />}
                              {m.typeIcon === "mic" && <Mic className="h-3 w-3" />}
                              <span>{m.assignedChildName}</span>
                            </span>
                          </td>

                          {/* Column 4: Sensory Tag */}
                          <td className="p-4">
                            <span className="px-2.5 py-1 rounded-md bg-[#282828] border border-[#383838] text-xs font-medium text-slate-300">
                              {m.sensoryTag}
                            </span>
                          </td>

                          {/* Column 5: Enable Checkbox Switch & Delete Button */}
                          <td className="p-4 pr-6">
                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={m.isEnabled}
                                  onChange={() => toggleMediaEnabled(m.id)}
                                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                                />
                                <span className="text-xs text-slate-400">{m.isEnabled ? "ဖွင့်ထားသည်" : "ပိတ်ထားသည်"}</span>
                              </label>

                              <button
                                onClick={() => handleDeleteMedia(m.id)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition cursor-pointer ml-auto"
                                title="Media ဖျက်မည်"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </td>

                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SCREEN 2: CHILDREN OVERVIEW & DETAIL DASHBOARD & DYNAMIC FORM SWITCH */}
          {mainNav === "children" && (
            <div className="space-y-6 max-w-5xl">
              {/* Active Meltdown Priority Banners */}
              {activeAlerts.length > 0 && !isAddChildOpen && (
                <div className="space-y-3">
                  {activeAlerts.map(alertChild => (
                    <div key={alertChild.id} className="p-4 bg-red-950/90 border border-red-500 rounded-2xl flex items-center justify-between shadow-lg animate-pulse">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-6 w-6 text-red-400 flex-shrink-0" />
                        <div>
                          <h3 className="font-bold text-red-100 text-sm">{alertChild.name} — Meltdown Alert Active!</h3>
                          <p className="text-xs text-red-300">{alertChild.alertMessage}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => { setIsAddChildOpen(false); setSelectedChildId(alertChild.id); }}
                        className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow"
                      >
                        Inspect Child State
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* DYNAMIC VIEW SWITCH 1: CHILD PROFILE FORM STEPPER (CREATE / EDIT MODE) */}
              {isAddChildOpen ? (
                <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-3xl p-7 space-y-6 shadow-2xl animate-fade-in">

                  {/* Form View Header */}
                  <div className="flex items-center justify-between border-b border-[#2e2e2e] pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                        <Brain className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-100">
                          {editingChildId ? `${newChildName || 'ကလေး'} ၏ Profile ကို ပြင်ဆင်ရန်` : "ကလေး Profile အသစ် ဖန်တီးရန်"}
                        </h2>
                        <p className="text-xs text-slate-400">Caregiver Dashboard • Dynamic Stepper Form</p>
                      </div>
                    </div>
                    <button
                      onClick={() => { setIsAddChildOpen(false); resetChildModal(); }}
                      className="px-4 py-2 bg-[#262626] hover:bg-[#333333] border border-[#383838] text-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <X className="h-4 w-4" />
                      <span>မလုပ်တော့ပါ (Cancel)</span>
                    </button>
                  </div>

                  {/* Dynamic Step Tabs Switcher */}
                  <div className="flex items-center gap-3 border-b border-[#2e2e2e] pb-3">
                    <button
                      type="button"
                      onClick={() => setChildModalStep(1)}
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${childModalStep === 1
                          ? "bg-[#0957d0] text-white shadow-lg"
                          : "bg-[#242424] text-slate-400 hover:text-slate-200 border border-[#333333]"
                        }`}
                    >
                      <User className="h-4 w-4" />
                      <span>1. အခြေခံ အချက်အလက်</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newChildName.trim()) {
                          setChildModalError("ကျေးဇူးပြု၍ ကလေးအမည် ဖြည့်သွင်းပါ");
                          return;
                        }
                        setChildModalError("");
                        setChildModalStep(2);
                      }}
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${childModalStep === 2
                          ? "bg-[#0957d0] text-white shadow-lg"
                          : "bg-[#242424] text-slate-400 hover:text-slate-200 border border-[#333333]"
                        }`}
                    >
                      <Brain className="h-4 w-4 text-purple-400" />
                      <span>2. Autism Profile အသေးစိတ်</span>
                    </button>
                  </div>

                  {childModalError && (
                    <div className="p-3 bg-red-950/80 border border-red-500/50 rounded-xl text-xs font-semibold text-red-300">
                      ⚠️ {childModalError}
                    </div>
                  )}

                  {/* ── STEP 1 FORM ── */}
                  {childModalStep === 1 && (
                    <div className="space-y-5 animate-fade-in max-w-2xl">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300">ကလေးအမည် (Full Name) *</label>
                        <input type="text" required value={newChildName} onChange={e => setNewChildName(e.target.value)}
                          placeholder="ဥပမာ 'Aung Aung'"
                          className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500" />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">Username {!editingChildId && "*"}</label>
                          <input type="text" required={!editingChildId} value={newChildUsername} onChange={e => setNewChildUsername(e.target.value.toLowerCase().trim())}
                            disabled={!!editingChildId}
                            placeholder="aung123"
                            className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 disabled:opacity-50 font-mono" />
                          {usernameCheckMessage && !editingChildId && (
                            <p className={`text-[11px] font-medium mt-1 flex items-center gap-1 ${usernameCheckMessage.available ? "text-emerald-400" : "text-rose-400"}`}>
                              <span>{usernameCheckMessage.available ? "🟢" : "🔴"}</span>
                              <span>{usernameCheckMessage.message}</span>
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">Password {!editingChildId && "*"}</label>
                          <input type="password" required={!editingChildId} value={newChildPassword} onChange={e => setNewChildPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">အသက် (Age) *</label>
                          <input type="number" required min={1} max={18} value={newChildAge} onChange={e => setNewChildAge(e.target.value)}
                            className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">Sensory Avatar</label>
                          <select value={newChildAvatar} onChange={e => setNewChildAvatar(e.target.value as any)}
                            className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none">
                            <option value="bear">🐻 Bear Avatar</option>
                            <option value="robot">🤖 Robot Avatar</option>
                            <option value="star">🌟 Star Avatar</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── STEP 2 FORM ── */}
                  {childModalStep === 2 && (
                    <div className="space-y-6 animate-fade-in">

                      {/* Autism Level */}
                      <div className="space-y-2 max-w-xl">
                        <label className="text-xs font-semibold text-slate-300">Autism Level (ASD)</label>
                        <div className="flex gap-3">
                          {(["1", "2", "3"] as const).map(lvl => (
                            <button key={lvl} type="button"
                              onClick={() => setNewChildAutismLevel(lvl)}
                              className={`flex-1 py-3 rounded-xl border text-xs font-bold transition ${newChildAutismLevel === lvl ? "bg-blue-600 border-blue-500 text-white shadow-lg" : "bg-[#242424] border-[#383838] text-slate-400 hover:text-white"}`}>
                              Level {lvl}
                            </button>
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {newChildAutismLevel === "1" && "Level 1 — Support လိုအပ်မှု အနည်းငယ် (Asperger's နှင့် ဆင်တူ)"}
                          {newChildAutismLevel === "2" && "Level 2 — Support လိုအပ်မှု သိသာထင်ရှား"}
                          {newChildAutismLevel === "3" && "Level 3 — Support လိုအပ်မှု အလွန်များ"}
                        </p>
                      </div>

                      {/* Communication Level */}
                      <div className="space-y-1.5 max-w-xl">
                        <label className="text-xs font-semibold text-slate-300">ဆက်သွယ်ရေး အဆင့် (Communication Level)</label>
                        <select value={newChildCommLevel} onChange={e => setNewChildCommLevel(e.target.value)}
                          className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none">
                          <option value="nonverbal">Nonverbal — စကားမပြောနိုင်</option>
                          <option value="single_word">Single Word — တစ်လုံးချင်း</option>
                          <option value="phrase">Phrase — စကားစုများ</option>
                          <option value="sentence">Sentence — ဝါကျပြည့်</option>
                        </select>
                      </div>

                      {/* Tag Input Helper Component with Suggestions */}
                      <div className="grid grid-cols-2 gap-5">
                        {([
                          {
                            label: "🔴 Triggers (Meltdown ဖြစ်စေသော အကြောင်းများ)",
                            field: "triggers",
                            state: newChildTriggers,
                            setter: setNewChildTriggers,
                            placeholder: "ဥပမာ: အသံကျယ်မှု",
                            suggestions: newChildAutismLevel ? [
                              ...(newChildAutismLevel === "1" ? ["အစီအစဉ် ရုတ်တရက်ပြောင်းခြင်း", "လူအများကြား ကြာရှည်နေရခြင်း", "ရှုံးသွားခြင်း/မှားသွားခြင်း", "အသံကျယ်/မီးရောင်", "စွပ်စွဲခံရခြင်း"] : []),
                              ...(newChildAutismLevel === "2" ? ["လိုချင်တာ မပြောပြနိုင်ခြင်း", "လူစည်ကားသောနေရာ", "မကြိုက်သော အစားအသောက်", "Routine နှောင့်ယှက်ခံရခြင်း", "အိပ်ရေးပျက်ခြင်း/ဗိုက်ဆာခြင်း"] : []),
                              ...(newChildAutismLevel === "3" ? ["စပီကာ/ကားဟွန်း အသံကျယ်", "ခန္ဓာကိုယ် နာကျင်မှု", "ပတ်ဝန်းကျင် ပြောင်းလဲခြင်း", "အမိန့်များစွာ ပေးခံရခြင်း", "လူအုပ်ကြား ရောက်သွားခြင်း"] : [])
                            ] : []
                          },
                          {
                            label: "🟢 Calming Strategies (ငြိမ်သက်စေသော နည်းလမ်းများ)",
                            field: "calming",
                            state: newChildCalming,
                            setter: setNewChildCalming,
                            placeholder: "ဥပမာ: ဂီတနားထောင်ခြင်း",
                            suggestions: newChildAutismLevel ? [
                              ...(newChildAutismLevel === "1" ? ["သီးသန့် နေရာတွင် နားခြင်း", "Headphone ဖြင့် သီချင်းနားထောင်ခြင်း", "စာဖတ်ခြင်း/ဂိမ်းဆော့ခြင်း", "အသက်ရှူလေ့ကျင့်ခန်း"] : []),
                              ...(newChildAutismLevel === "2" ? ["တစ်ယောက်တည်း တိတ်ဆိတ်စွာနေခြင်း", "ကြိုက်သော အရုပ် ကိုင်ထားခြင်း", "ရေနွေးနွေးဖြင့် ရေချိုးခြင်း", "ညင်သာသော တေးဂီတ"] : []),
                              ...(newChildAutismLevel === "3" ? ["Noise-canceling Headphone", "လေးလံသော စောင် (Weighted blanket)", "ပွေ့ဖက်/ငြိမ်သက်စွာ ပွတ်သပ်ပေးခြင်း", "Deep pressure therapy"] : [])
                            ] : []
                          },
                          { label: "💛 Likes (ကြိုက်နှစ်သက်သောများ)", field: "likes", state: newChildLikes, setter: setNewChildLikes, placeholder: "ဥပမာ: dinosaur", suggestions: [] },
                          { label: "⚫ Dislikes (မကြိုက်သောများ)", field: "dislikes", state: newChildDislikes, setter: setNewChildDislikes, placeholder: "ဥပမာ: လင်းရောင်", suggestions: [] },
                          { label: "💊 Medications (ဆေးများ)", field: "medications", state: newChildMedications, setter: setNewChildMedications, placeholder: "ဥပမာ: Risperidone 0.5mg", suggestions: [] },
                          { label: "⚠️ Allergies (ဓာတ်မတည့်မှုများ)", field: "allergies", state: newChildAllergies, setter: setNewChildAllergies, placeholder: "ဥပမာ: Peanuts", suggestions: [] },
                        ]).map(({ label, field, state, setter, placeholder, suggestions }) => (
                          <div key={field} className="space-y-2 p-4 bg-[#151515] border border-[#2a2a2a] rounded-2xl">
                            <label className="text-xs font-semibold text-slate-300">{label}</label>

                            {/* Suggested Quick Add Chips for Level */}
                            {suggestions && suggestions.length > 0 && (
                              <div className="p-2.5 bg-[#1c1c1c] border border-[#2a2a2a] rounded-xl space-y-1.5">
                                <span className="text-[10px] font-bold text-blue-400 flex items-center gap-1">
                                  ✨ Suggested for Level {newChildAutismLevel} (Quick Add):
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {suggestions.map((sug, idx) => {
                                    const isAdded = state.includes(sug);
                                    return (
                                      <button
                                        key={idx}
                                        type="button"
                                        disabled={isAdded}
                                        onClick={() => {
                                          if (!isAdded) setter([...state, sug]);
                                        }}
                                        className={`text-[10px] px-2.5 py-1 rounded-md border transition flex items-center gap-1 ${isAdded
                                            ? "bg-blue-950/60 border-blue-800/60 text-blue-300 opacity-60 cursor-default"
                                            : "bg-[#252525] border-[#383838] text-slate-300 hover:border-blue-500 hover:text-white"
                                          }`}
                                      >
                                        {isAdded ? "✓ " : "+ "}{sug}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={tagInputs[field] || ""}
                                onChange={e => setTagInputs(prev => ({ ...prev, [field]: e.target.value }))}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(field, setter, state); } }}
                                placeholder={placeholder}
                                className="flex-1 bg-[#242424] border border-[#333333] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                              />
                              <button type="button" onClick={() => addTag(field, setter, state)}
                                className="px-3.5 py-2 bg-[#2a2a2a] border border-[#383838] rounded-xl text-xs text-slate-300 hover:text-white transition">
                                + Add
                              </button>
                            </div>
                            {state.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {state.map((tag, i) => (
                                  <span key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-[#242424] border border-[#383838] rounded-full text-xs text-slate-200">
                                    {tag}
                                    <button type="button" onClick={() => removeTag(setter, state, i)} className="text-slate-500 hover:text-red-400 transition">
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Therapy Types */}
                      <div className="space-y-2 p-4 bg-[#151515] border border-[#2a2a2a] rounded-2xl max-w-xl">
                        <label className="text-xs font-semibold text-slate-300">🏥 Therapy အမျိုးအစားများ</label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {THERAPY_OPTIONS.map(t => (
                            <label key={t} className="flex items-center gap-2 p-2.5 bg-[#242424] border border-[#333333] rounded-xl cursor-pointer hover:border-blue-500/50 transition">
                              <input type="checkbox" checked={newChildTherapy.includes(t)}
                                onChange={e => setNewChildTherapy(prev => e.target.checked ? [...prev, t] : prev.filter(x => x !== t))}
                                className="w-4 h-4 accent-blue-600 cursor-pointer" />
                              <span className="text-xs text-slate-300">{t}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Emergency Contact */}
                      <div className="space-y-2 p-4 bg-[#151515] border border-[#2a2a2a] rounded-2xl max-w-xl">
                        <label className="text-xs font-semibold text-slate-300">📞 အရေးပေါ် ဆက်သွယ်ရမည့် သူ</label>
                        <div className="grid grid-cols-3 gap-3">
                          <input type="text" value={newChildEmergencyName} onChange={e => setNewChildEmergencyName(e.target.value)}
                            placeholder="အမည်" className="bg-[#242424] border border-[#333333] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none" />
                          <input type="text" value={newChildEmergencyPhone} onChange={e => setNewChildEmergencyPhone(e.target.value)}
                            placeholder="ဖုန်းနံပါတ်" className="bg-[#242424] border border-[#333333] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none" />
                          <select value={newChildEmergencyRelation} onChange={e => setNewChildEmergencyRelation(e.target.value)}
                            className="bg-[#242424] border border-[#333333] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none">
                            <option value="မိဘ">မိဘ</option>
                            <option value="အဖေ">အဖေ</option>
                            <option value="အမေ">အမေ</option>
                            <option value="ဆရာ/ဆရာမ">ဆရာ/ဆရာမ</option>
                            <option value="အခြား">အခြား</option>
                          </select>
                        </div>
                      </div>

                      {/* Notes */}
                      <div className="space-y-1.5 p-4 bg-[#151515] border border-[#2a2a2a] rounded-2xl max-w-xl">
                        <label className="text-xs font-semibold text-slate-300">📝 Caregiver မှတ်ချက် (Notes)</label>
                        <textarea value={newChildNotes} onChange={e => setNewChildNotes(e.target.value)} rows={3}
                          placeholder="ကလေးနှင့်ပတ်သက်သော အထူးမှတ်ချက်များ..."
                          className="w-full bg-[#242424] border border-[#333333] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none resize-none" />
                      </div>

                    </div>
                  )}

                  {/* Form Action Controls */}
                  <div className="flex items-center justify-between pt-5 border-t border-[#2e2e2e]">
                    {childModalStep === 1 ? (
                      <>
                        <button type="button" onClick={() => { setIsAddChildOpen(false); resetChildModal(); }}
                          className="px-5 py-2.5 bg-[#262626] hover:bg-[#333333] text-slate-300 rounded-xl text-xs font-semibold border border-[#383838]">
                          မလုပ်တော့ပါ (Cancel)
                        </button>
                        <button type="button"
                          onClick={() => {
                            if (!newChildName.trim()) {
                              setChildModalError("ကျေးဇူးပြု၍ ကလေးအမည် ဖြည့်သွင်းပါ");
                              return;
                            }
                            setChildModalError("");
                            setChildModalStep(2);
                          }}
                          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-2 transition">
                          <span>Next: Profile Details →</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => setChildModalStep(1)}
                          className="px-5 py-2.5 bg-[#262626] hover:bg-[#333333] text-slate-300 rounded-xl text-xs font-semibold border border-[#383838]">
                          ← Back to Basic Info
                        </button>
                        <button type="button" disabled={childModalLoading} onClick={handleAddChild as any}
                          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-2 transition">
                          {childModalLoading ? "🔄 သိမ်းဆည်းနေသည်..." : (editingChildId ? "💾 ပြင်ဆင်ချက်များ သိမ်းမည်" : "✅ Profile ဖန်တီးမည်")}
                        </button>
                      </>
                    )}
                  </div>

                </div>
              ) : !selectedChild ? (
                /* Multi-Child Summary Grid */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-100">ကလေးများ Overview</h2>
                    <button
                      onClick={() => { setIsAddChildOpen(true); resetChildModal(); }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-2 transition"
                    >
                      <Plus className="h-4 w-4" />
                      <span>ကလေးအကောင့်အသစ် ဖန်တီးရန်</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {children.map(child => (
                      <div
                        key={child.id}
                        onClick={() => setSelectedChildId(child.id)}
                        className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] hover:border-blue-500/80 rounded-2xl cursor-pointer transition space-y-3 shadow-md group"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-base border ${child.color}`}>
                              {child.name[0]}
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-100 text-base group-hover:text-blue-400 transition">{child.name}</h3>
                              <p className="text-xs text-slate-400">Age: {child.age} | Sensitivity: {child.sensitivity}</p>
                            </div>
                          </div>
                        </div>

                        {/* ASD Level & Communication Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {child.autismLevel ? (
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${child.autismLevel === 1 ? "bg-blue-950/80 border-blue-800 text-blue-300" :
                                child.autismLevel === 2 ? "bg-amber-950/80 border-amber-800 text-amber-300" :
                                  "bg-red-950/80 border-red-800 text-red-300"
                              }`}>
                              ASD Level {child.autismLevel}
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-[#282828] border border-[#383838] text-slate-400">
                              ASD Level —
                            </span>
                          )}
                          {child.communicationLevel && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-[#262626] border border-[#383838] text-slate-300">
                              {child.communicationLevel}
                            </span>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#2e2e2e] flex items-center justify-between">
                          <span className="text-xs text-slate-400">Anxiety Index</span>
                          <span className={`text-base font-bold ${child.anxietyIndex > 0.6 ? "text-red-400" : "text-emerald-400"}`}>
                            {(child.anxietyIndex * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Child Detail Header with Badges */}
                  <div className="flex items-center justify-between bg-[#1e1e1e] border border-[#2e2e2e] p-5 rounded-2xl">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl border ${selectedChild.color}`}>
                        {selectedChild.name[0]}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-bold text-slate-100">{selectedChild.name}</h2>
                          {selectedChild.autismLevel && (
                            <span className={`text-xs px-3 py-1 rounded-full font-bold border ${selectedChild.autismLevel === 1 ? "bg-blue-950/80 border-blue-800 text-blue-300" :
                                selectedChild.autismLevel === 2 ? "bg-amber-950/80 border-amber-800 text-amber-300" :
                                  "bg-red-950/80 border-red-800 text-red-300"
                              }`}>
                              ASD Level {selectedChild.autismLevel}
                            </span>
                          )}
                          {selectedChild.communicationLevel && (
                            <span className="text-xs px-3 py-1 rounded-full font-semibold bg-[#2a2a2a] border border-[#383838] text-slate-300">
                              💬 {selectedChild.communicationLevel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">Age: {selectedChild.age} | Sensitivity: {selectedChild.sensitivity}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditChildModal(selectedChild)}
                        className="px-3.5 py-2 bg-[#262626] hover:bg-[#333333] border border-[#383838] text-blue-400 hover:text-blue-300 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                      >
                        <Edit3 className="h-4 w-4" />
                        <span>Profile ပြင်မည်</span>
                      </button>
                      <button
                        onClick={() => setSelectedChildId(null)}
                        className="px-3.5 py-2 bg-[#262626] hover:bg-[#333333] border border-[#383838] text-slate-300 text-xs font-semibold rounded-xl transition"
                      >
                        ← Back to Overview
                      </button>
                    </div>
                  </div>

                  {/* Child Detail Tab Header */}
                  <div className="flex items-center gap-2 border-b border-[#2e2e2e] pb-2">
                    <button
                      onClick={() => setActiveTab("overview")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "overview" ? "bg-[#0957d0] text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <Activity className="h-4 w-4" /> Overview & Live Status
                    </button>
                    <button
                      onClick={() => setActiveTab("profile")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "profile" ? "bg-[#0957d0] text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <Brain className="h-4 w-4 text-purple-400" /> Autism Profile & Care Details
                    </button>
                    <button
                      onClick={() => setActiveTab("trend")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "trend" ? "bg-[#0957d0] text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <BarChart3 className="h-4 w-4" /> 7-Day Stress Trends
                    </button>
                    <button
                      onClick={() => setActiveTab("logs")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "logs" ? "bg-[#0957d0] text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <FileText className="h-4 w-4" /> Speech & Drawing Logs
                    </button>
                  </div>

                  {/* Tab Body */}
                  {activeTab === "overview" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Current Emotion</span>
                          <p className="text-xl font-bold text-slate-100">{selectedChild.emotion}</p>
                        </div>
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Anxiety Score</span>
                          <p className={`text-xl font-bold ${selectedChild.anxietyIndex > 0.6 ? "text-red-400" : "text-emerald-400"}`}>
                            {(selectedChild.anxietyIndex * 100).toFixed(0)}%
                          </p>
                        </div>
                      </div>

                      {/* Quick Profile Summary in Overview */}
                      <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                        <div className="flex items-center justify-between border-b border-[#2a2a2a] pb-2">
                          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                            <Brain className="h-4 w-4 text-blue-400" /> Key Profile Snapshot
                          </span>
                          <button onClick={() => setActiveTab("profile")} className="text-xs text-blue-400 hover:underline font-semibold">
                            View Full Details →
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-semibold text-red-400">🔴 Meltdown Triggers</span>
                            <div className="flex flex-wrap gap-1">
                              {selectedChild.triggers && selectedChild.triggers.length > 0 ? (
                                selectedChild.triggers.map((t, i) => (
                                  <span key={i} className="text-[10px] px-2 py-0.5 bg-red-950/60 border border-red-900/60 text-rose-300 rounded-md">
                                    {t}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-500">မသတ်မှတ်ရသေးပါ</span>
                              )}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-semibold text-emerald-400">🟢 Calming Strategies</span>
                            <div className="flex flex-wrap gap-1">
                              {selectedChild.calmingStrategies && selectedChild.calmingStrategies.length > 0 ? (
                                selectedChild.calmingStrategies.map((c, i) => (
                                  <span key={i} className="text-[10px] px-2 py-0.5 bg-emerald-950/60 border border-emerald-900/60 text-emerald-300 rounded-md">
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
                    </div>
                  )}

                  {/* ── NEW FULL AUTISM PROFILE TAB ── */}
                  {activeTab === "profile" && (
                    <div className="space-y-6 animate-fade-in">

                      {/* Header bar inside profile tab */}
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                          <Brain className="h-5 w-5 text-purple-400" />
                          Autism & Caregiver Management Profile
                        </h3>
                        <button
                          onClick={() => openEditChildModal(selectedChild)}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow flex items-center gap-2 transition"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span>Profile အချက်အလက် ပြင်ဆင်ရန်</span>
                        </button>
                      </div>

                      {/* Section 1: Clinical & Communication */}
                      <div className="grid grid-cols-3 gap-4">

                        {/* ASD Level Box */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Brain className="h-4 w-4 text-blue-400" /> Autism Severity Level
                          </span>
                          {selectedChild.autismLevel ? (
                            <div>
                              <span className={`text-lg font-bold ${selectedChild.autismLevel === 1 ? "text-blue-400" :
                                  selectedChild.autismLevel === 2 ? "text-amber-400" : "text-red-400"
                                }`}>
                                Level {selectedChild.autismLevel}
                              </span>
                              <p className="text-xs text-slate-400 mt-1">
                                {selectedChild.autismLevel === 1 && "Support လိုအပ်မှု အနည်းငယ် (Asperger's နှင့် ဆင်တူ)"}
                                {selectedChild.autismLevel === 2 && "Support လိုအပ်မှု သိသာထင်ရှား"}
                                {selectedChild.autismLevel === 3 && "Support လိုအပ်မှု အလွန်များ"}
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                        {/* Communication Level Box */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <MessageSquare className="h-4 w-4 text-purple-400" /> Communication Level
                          </span>
                          {selectedChild.communicationLevel ? (
                            <div>
                              <p className="text-lg font-bold text-slate-100 capitalize">{selectedChild.communicationLevel}</p>
                              <p className="text-xs text-slate-400 mt-1">
                                {selectedChild.communicationLevel === "nonverbal" && "စကားမပြောနိုင် (Non-verbal)"}
                                {selectedChild.communicationLevel === "single_word" && "တစ်လုံးချင်း ပြောဆိုနိုင်"}
                                {selectedChild.communicationLevel === "phrase" && "စကားစုများဖြင့် ပြောဆိုနိုင်"}
                                {selectedChild.communicationLevel === "sentence" && "ဝါကျပြည့် ပြောဆိုနိုင်"}
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                        {/* Therapy Types Box */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Stethoscope className="h-4 w-4 text-emerald-400" /> Active Therapies
                          </span>
                          {selectedChild.therapyTypes && selectedChild.therapyTypes.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {selectedChild.therapyTypes.map((t, i) => (
                                <span key={i} className="text-xs px-2.5 py-1 bg-emerald-950/60 border border-emerald-800 text-emerald-300 rounded-lg font-medium">
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Therapy မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                      </div>

                      {/* Section 2: Triggers & Calming Strategies */}
                      <div className="grid grid-cols-2 gap-4">

                        {/* Triggers */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                            🔴 Triggers (Meltdown ဖြစ်စေသော အကြောင်းများ)
                          </h3>
                          {selectedChild.triggers && selectedChild.triggers.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {selectedChild.triggers.map((trig, idx) => (
                                <span key={idx} className="px-3 py-1.5 bg-red-950/70 border border-red-800/80 text-rose-200 rounded-xl text-xs font-medium">
                                  ⚡ {trig}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Triggers မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                        {/* Calming Strategies */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            🟢 Calming Strategies (ငြိမ်သက်စေသော နည်းလမ်းများ)
                          </h3>
                          {selectedChild.calmingStrategies && selectedChild.calmingStrategies.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {selectedChild.calmingStrategies.map((calm, idx) => (
                                <span key={idx} className="px-3 py-1.5 bg-emerald-950/70 border border-emerald-800/80 text-emerald-200 rounded-xl text-xs font-medium">
                                  🌿 {calm}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Calming Strategies မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                      </div>

                      {/* Section 3: Likes & Dislikes */}
                      <div className="grid grid-cols-2 gap-4">

                        {/* Likes */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                            💛 Likes (ကြိုက်နှစ်သက်သောများ)
                          </h3>
                          {selectedChild.likes && selectedChild.likes.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {selectedChild.likes.map((like, idx) => (
                                <span key={idx} className="px-3 py-1 bg-amber-950/70 border border-amber-800/80 text-amber-200 rounded-xl text-xs font-medium">
                                  ⭐ {like}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                        {/* Dislikes */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                            ⚫ Dislikes (မကြိုက်သောများ)
                          </h3>
                          {selectedChild.dislikes && selectedChild.dislikes.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {selectedChild.dislikes.map((dislike, idx) => (
                                <span key={idx} className="px-3 py-1 bg-[#282828] border border-[#383838] text-slate-300 rounded-xl text-xs font-medium">
                                  ✖ {dislike}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                      </div>

                      {/* Section 4: Medical, Emergency & Notes */}
                      <div className="grid grid-cols-3 gap-4">

                        {/* Medical & Allergies */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Pill className="h-4 w-4 text-rose-400" /> Medications & Allergies
                          </h3>
                          <div className="space-y-2">
                            <div>
                              <span className="text-[10px] font-semibold text-slate-400">Medications:</span>
                              {selectedChild.medications && selectedChild.medications.length > 0 ? (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {selectedChild.medications.map((m, i) => (
                                    <span key={i} className="text-[10px] px-2 py-0.5 bg-blue-950/60 border border-blue-900 text-blue-300 rounded-md">💊 {m}</span>
                                  ))}
                                </div>
                              ) : <p className="text-[11px] text-slate-500">မရှိပါ</p>}
                            </div>
                            <div>
                              <span className="text-[10px] font-semibold text-slate-400">Allergies:</span>
                              {selectedChild.allergies && selectedChild.allergies.length > 0 ? (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {selectedChild.allergies.map((a, i) => (
                                    <span key={i} className="text-[10px] px-2 py-0.5 bg-red-950/60 border border-red-900 text-rose-300 rounded-md">⚠️ {a}</span>
                                  ))}
                                </div>
                              ) : <p className="text-[11px] text-slate-500">မရှိပါ</p>}
                            </div>
                          </div>
                        </div>

                        {/* Emergency Contact */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <PhoneCall className="h-4 w-4 text-emerald-400" /> Emergency Contact
                          </h3>
                          {selectedChild.emergencyContact ? (
                            <div className="space-y-1 text-xs">
                              <p className="font-bold text-slate-100">{selectedChild.emergencyContact.name} ({selectedChild.emergencyContact.relation})</p>
                              <p className="text-emerald-400 font-mono text-sm">{selectedChild.emergencyContact.phone}</p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">အရေးပေါ်ဖုန်း မသတ်မှတ်ရသေးပါ</p>
                          )}
                        </div>

                        {/* Notes */}
                        <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-3">
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-amber-400" /> Caregiver Notes
                          </h3>
                          {selectedChild.notes ? (
                            <p className="text-xs text-slate-300 italic bg-[#151515] p-3 rounded-xl border border-[#2a2a2a] leading-relaxed">
                              "{selectedChild.notes}"
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500">မှတ်ချက် မရှိပါ</p>
                          )}
                        </div>

                      </div>

                    </div>
                  )}

                  {activeTab === "trend" && (
                    <div className="p-6 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-4">
                      <h3 className="font-bold text-slate-100 text-sm">24-Hour Anxiety Level Progression</h3>
                      <div className="h-40 bg-[#121212] rounded-xl p-4 flex items-end justify-between border border-[#2e2e2e]">
                        {[0.2, 0.35, 0.82, 0.45, 0.25, 0.30, 0.15].map((val, idx) => (
                          <div key={idx} className="flex flex-col items-center gap-2 w-8">
                            <div
                              className={`w-full rounded-t transition-all ${val > 0.6 ? "bg-red-500" : "bg-emerald-500"}`}
                              style={{ height: `${val * 120}px` }}
                            />
                            <span className="text-[10px] text-slate-400">{idx * 4}h</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === "logs" && (
                    <div className="space-y-4">
                      <div className="p-4 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                        <span className="text-xs font-bold text-blue-400">Speech Audio Transcript (10:15 AM)</span>
                        <p className="text-sm text-slate-200">"ကြောက်တယ် မေမေ။ အသံကျယ်လွန်းတယ်။"</p>
                      </div>
                      <div className="p-4 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                        <span className="text-xs font-bold text-blue-400">Air Drawing Vision OCR (10:12 AM)</span>
                        <p className="text-sm text-slate-200">Detected: "Myanmar Word Mingalabar" | Tremor Score: 0.12</p>
                      </div>
                    </div>
                  )}

                  {activeTab === "telegram" && (
                    <div className="space-y-6">
                      <div className="p-6 bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-purple-950/40 border border-blue-800/30 rounded-3xl space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-blue-600/20 text-blue-400 rounded-2xl">
                            <MessageSquare className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-slate-100">Telegram Parent Bot & Dangerous Content Alerts</h3>
                            <p className="text-xs text-slate-400">
                              Telegram Bot နှင့် ချိတ်ဆက်ထားခြင်းဖြင့် ကလေး၏ နေ့စဉ် လှုပ်ရှားမှုများကို မေးမြန်းနိုင်ပြီး အန္တရာယ်ရှိပါက အရေးပေါ် Noti ရရှိပါမည်။
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">ချိတ်ဆက်မှု အခြေအနေ:</span>
                            {isTelegramLinked ? (
                              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-xs font-bold flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Telegram ချိတ်ဆက်ပြီးပါပြီ
                              </span>
                            ) : (
                              <span className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full text-xs font-bold flex items-center gap-1">
                                <XCircle className="h-3.5 w-3.5" /> မချိတ်ဆက်ရသေးပါ
                              </span>
                            )}
                          </div>

                          <button
                            onClick={handleGenerateTelegramCode}
                            disabled={isGeneratingCode}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30"
                          >
                            {isGeneratingCode ? "Generating..." : "⚡ Pairing Code / Link ရယူမည်"}
                          </button>
                        </div>
                      </div>

                      {telegramPairingCode && (
                        <div className="p-6 bg-[#18181b] border border-blue-500/40 rounded-3xl space-y-4">
                          <h4 className="text-sm font-bold text-blue-300">📱 Telegram Bot တွင် ချိတ်ဆက်ရန် လမ်းညွှန်:</h4>
                          
                          <div className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-slate-800">
                            <div>
                              <span className="text-xs text-slate-400 font-semibold uppercase">သင့် Pairing Code:</span>
                              <p className="text-3xl font-extrabold text-blue-400 tracking-wider mt-1">{telegramPairingCode}</p>
                              <span className="text-[11px] text-amber-400">⏱️ သက်တမ်း ၁၀ မိနစ် ရပါသည်</span>
                            </div>

                            {telegramDeepLink && (
                              <a
                                href={telegramDeepLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg"
                              >
                                🚀 1-Click Direct Open Telegram
                              </a>
                            )}
                          </div>

                          <div className="p-4 bg-slate-900/80 rounded-2xl space-y-2 text-xs text-slate-300">
                            <p className="font-bold text-slate-200">အသုံးပြုပုံ အဆင့်များ:</p>
                            <ol className="list-decimal list-inside space-y-1 text-slate-400">
                              <li>အထက်ပါ <b>"1-Click Direct Open Telegram"</b> ကို နှိပ်ပါ သို့မဟုတ် Telegram တွင် <code>@AutismCompanionBot</code> ကို ရှာပါ။</li>
                              <li>Telegram Bot ထံတွင် <code className="bg-slate-800 px-2 py-0.5 rounded text-blue-300">/pair {telegramPairingCode}</code> ဟု ရိုက်ထည့်ပါ။</li>
                              <li>ချိတ်ဆက်မှု အောင်မြင်ပါက နေ့စဉ် အချက်အလက်များ မေးမြန်းနိုင်ပြီး အရေးပေါ် သတိပေးချက်များ တန်းဝင်လာပါမည်။</li>
                            </ol>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 3: CAREGIVER BURNOUT SUPPORT */}
          {mainNav === "burnout" && (
            <div className="max-w-3xl space-y-6">
              <div className="p-6 bg-gradient-to-r from-rose-950/60 to-purple-950/60 border border-rose-800/40 rounded-3xl space-y-3">
                <div className="flex items-center gap-3 text-rose-300">
                  <Heart className="h-6 w-6 fill-current" />
                  <h2 className="text-xl font-bold">မိဘများနှင့် အုပ်ထိန်းသူများအတွက် စာနာစကား</h2>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  ကလေးငယ်များကို တစ်ပြိုင်နက် မမောနိုင်မပန်းနိုင် စောင့်ရှောက်ပေးနေရသော မိဘများ၏ ကြိုးစားအားထုတ်မှုကို အပြည့်အဝ အသိအမှတ်ပြုပါသည်။ မိမိကိုယ်ကို စိတ်အပန်းဖြေချိန် ပေးရန်လည်း အလွန်အရေးကြီးပါသည်။
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                  <Volume2 className="h-5 w-5 text-blue-400" />
                  <h3 className="font-bold text-slate-100 text-sm">စိတ်အပန်းပြေ တေးဂီတ (Guided Relaxation)</h3>
                  <p className="text-xs text-slate-400">မိမိအတွက် ၅ မိနစ်စာ ညင်သာသော ဇာတ်ကြောင်းနှင့် စိတ်ငြိမ်းအေးတေးဂီတ ဖွင့်စက်</p>
                  <button className="mt-2 px-3 py-1.5 bg-[#0957d0] hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition">ဖွင့်မည်</button>
                </div>
                <div className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl space-y-2">
                  <Sparkles className="h-5 w-5 text-purple-400" />
                  <h3 className="font-bold text-slate-100 text-sm">အသက်ရှူလေ့ကျင့်ခန်း (Caregiver Breathing)</h3>
                  <p className="text-xs text-slate-400">မိဘများအတွက် စိတ်ဖိစီးမှု လျှော့ချရေး 4-7-8 Breathing Technique</p>
                  <button className="mt-2 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition">စတင်မည်</button>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN: TELEGRAM BOT & NOTIFICATIONS MANAGEMENT (GLOBAL PARENT LEVEL) */}
          {mainNav === "telegram" && (
            <div className="space-y-6 max-w-4xl animate-fade-in">
              <div className="flex items-center justify-between border-b border-[#2e2e2e] pb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <MessageSquare className="h-6 w-6 text-cyan-400" />
                    Telegram Parent Bot & Dangerous Content Alerts
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    မိဘအကောင့်တစ်ဦးတည်းဖြင့် ကလေးများအားလုံး ({children.map(c => c.name).join(", ") || "သင့်ကလေးများ"}) ၏ နေ့စဉ် လှုပ်ရှားမှုများကို မေးမြန်းနိုင်ပြီး အရေးပေါ် သတိပေးချက်များကို ချက်ချင်း လက်ခံရရှိနိုင်ပါသည်။
                  </p>
                </div>
              </div>

              <div className="p-6 bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-purple-950/40 border border-blue-800/30 rounded-3xl space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-600/20 text-blue-400 rounded-2xl">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-100">Telegram Bot ချိတ်ဆက်မှု အခြေအနေ</h3>
                    <p className="text-xs text-slate-400">
                      Bot အမည်: <code className="text-cyan-300 bg-slate-900 px-2 py-0.5 rounded">@AutismCaregiverAssistantBot</code>
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-400">ချိတ်ဆက်မှု အခြေအနေ:</span>
                    {isTelegramLinked ? (
                      <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Telegram ချိတ်ဆက်ပြီးပါပြီ
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full text-xs font-bold flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> မချိတ်ဆက်ရသေးပါ
                      </span>
                    )}
                  </div>

                  <button
                    onClick={handleGenerateTelegramCode}
                    disabled={isGeneratingCode}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/30"
                  >
                    {isGeneratingCode ? "Generating..." : "⚡ Pairing Code / Link ရယူမည်"}
                  </button>
                </div>
              </div>

              {telegramPairingCode && (
                <div className="p-6 bg-[#18181b] border border-blue-500/40 rounded-3xl space-y-4">
                  <h4 className="text-sm font-bold text-blue-300">📱 Telegram Bot တွင် ချိတ်ဆက်ရန် လမ်းညွှန်:</h4>
                  
                  <div className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-slate-800">
                    <div>
                      <span className="text-xs text-slate-400 font-semibold uppercase">သင့် Pairing Code:</span>
                      <p className="text-3xl font-extrabold text-blue-400 tracking-wider mt-1">{telegramPairingCode}</p>
                      <span className="text-[11px] text-amber-400">⏱️ သက်တမ်း ၁၀ မိနစ် ရပါသည်</span>
                    </div>

                    {telegramDeepLink && (
                      <a
                        href={telegramDeepLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg"
                      >
                        🚀 1-Click Direct Open Telegram
                      </a>
                    )}
                  </div>

                  <div className="p-4 bg-slate-900/80 rounded-2xl space-y-2 text-xs text-slate-300">
                    <p className="font-bold text-slate-200">အသုံးပြုပုံ အဆင့်များ:</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-400">
                      <li>အထက်ပါ <b>"1-Click Direct Open Telegram"</b> ကို နှိပ်ပါ သို့မဟုတ် Telegram တွင် <code>@AutismCaregiverAssistantBot</code> ကို ရှာပါ။</li>
                      <li>Telegram Bot ထံတွင် <code className="bg-slate-800 px-2 py-0.5 rounded text-blue-300">/pair {telegramPairingCode}</code> ဟု ရိုက်ထည့်ပါ။</li>
                      <li>ချိတ်ဆက်မှု အောင်မြင်ပါက ကလေးများအားလုံး၏ နေ့စဉ် အချက်အလက်များ မေးမြန်းနိုင်ပြီး အရေးပေါ် သတိပေးချက်များ တန်းဝင်လာပါမည်။</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCREEN 4: THERAPEUTIC GAMES CONTROL (DEDICATED SECTION) */}
          {mainNav === "games" && (
            <div className="space-y-6 max-w-5xl animate-fade-in">
              <div className="flex items-center justify-between border-b border-[#2e2e2e] pb-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <Brain className="h-6 w-6 text-purple-400" />
                    Therapeutic Games Controls (ဂိမ်းအလိုက် ဖွင့်/ပိတ် ထိန်းချုပ်ရန်)
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    ကလေးတစ်ဦးချင်းစီအတွက် ခွင့်ပြုထားသော Therapeutic Games များကို သီးခြား ON/OFF ပြုလုပ်နိုင်ပါသည်။
                  </p>
                </div>
              </div>

              {/* Child Selector Pills */}
              {children.length > 0 ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">ကလေး ရွေးချယ်ပါ:</span>
                    <div className="flex flex-wrap gap-2">
                      {children.map(c => (
                        <button
                          key={c.id}
                          onClick={() => setSelectedChildId(c.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${selectedChildId === c.id || (!selectedChildId && children[0]?.id === c.id)
                              ? "bg-blue-600 border-blue-500 text-white shadow-lg"
                              : "bg-[#1e1e1e] border-[#2e2e2e] text-slate-400 hover:text-slate-200"
                            }`}
                        >
                          <User className="h-3.5 w-3.5" />
                          <span>{c.name} (အသက် {c.age})</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Active Child's Games Toggle Cards */}
                  {(() => {
                    const targetChild = children.find(c => c.id === selectedChildId) || children[0];
                    if (!targetChild) return null;

                    const currentAllowed = targetChild.allowedGames || ["air_drumming", "air_drawing", "music_tiles", "memory_match", "breathing"];

                    const toggleGameAccess = async (gameId: string) => {
                      const isEnabled = currentAllowed.includes(gameId);
                      const newAllowed = isEnabled
                        ? currentAllowed.filter(g => g !== gameId)
                        : [...currentAllowed, gameId];

                      // Local state update
                      setChildren(prev => prev.map(c => c.id === targetChild.id ? { ...c, allowedGames: newAllowed } : c));

                      // Backend DB sync
                      const token = localStorage.getItem("teacher_token");
                      if (token) {
                        try {
                          await fetch(`http://localhost:4001/api/caregiver/child/${targetChild.id}`, {
                            method: "PUT",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ allowedGames: newAllowed })
                          });
                        } catch (err) {
                          console.error("Error updating allowedGames:", err);
                        }
                      }
                    };

                    const GAMES_LIST = [
                      { id: "air_drumming", name: "🥁 Air Drumming Stage", desc: "WebCam Vision AI 6-instrument air drumming", icon: "🥁", category: "Motor & Rhythm" },
                      { id: "air_drawing", name: "🎨 Air Drawing & Vision AI", desc: "Google Gemini Vision AI tremor & drawing OCR", icon: "🎨", category: "Cognitive & Art" },
                      { id: "music_tiles", name: "🎵 Sensory Music Tiles", desc: "Interactive high-frequency piano visualizer tiles", icon: "🎵", category: "Auditory Calm" },
                      { id: "memory_match", name: "🧩 Sensory Memory Match", desc: "Visual memory paired cards with audio feedback", icon: "🧩", category: "Memory & Focus" },
                      { id: "breathing", name: "🫁 4-7-8 Breathing Bubble", desc: "Expanding soothing bubble for anxiety relief", icon: "🫁", category: "Meltdown Relief" }
                    ];

                    return (
                      <div className="space-y-4 animate-fade-in">
                        <div className="p-4 bg-[#181818] border border-[#2e2e2e] rounded-2xl flex items-center justify-between">
                          <div>
                            <h3 className="text-sm font-bold text-slate-200">
                              {targetChild.name} ၏ Games Access Controls
                            </h3>
                            <p className="text-xs text-slate-400">
                              {currentAllowed.length} of {GAMES_LIST.length} Games Currently Enabled (ဖွင့်လှစ်ထားပါသည်)
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {GAMES_LIST.map(game => {
                            const isAllowed = currentAllowed.includes(game.id);
                            return (
                              <div
                                key={game.id}
                                className={`p-5 rounded-2xl border transition flex items-start justify-between gap-4 ${isAllowed
                                    ? "bg-[#1e1e1e] border-blue-500/40 shadow-md"
                                    : "bg-[#161616] border-[#282828] opacity-60"
                                  }`}
                              >
                                <div className="space-y-1.5 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xl">{game.icon}</span>
                                    <h4 className="text-sm font-bold text-slate-100">{game.name}</h4>
                                  </div>
                                  <p className="text-xs text-slate-400 leading-relaxed">{game.desc}</p>
                                  <span className="inline-block text-[10px] px-2 py-0.5 bg-[#262626] border border-[#383838] rounded-md text-slate-300 font-semibold">
                                    {game.category}
                                  </span>
                                </div>

                                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                                  <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isAllowed}
                                      onChange={() => toggleGameAccess(game.id)}
                                      className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-[#333333] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                  </label>
                                  <span className={`text-[10px] font-bold ${isAllowed ? "text-emerald-400" : "text-slate-500"}`}>
                                    {isAllowed ? "ON (ဖွင့်ထား)" : "OFF (ပိတ်ထား)"}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl text-slate-400 text-xs">
                  ကလေး Profile မရှိသေးပါ။ ကျေးဇူးပြု၍ ကလေးအကောင့်အသစ် ဖန်တီးပါ။
                </div>
              )}
            </div>
          )}

        </main>
      </div>

      {/* 3. ADD MEDIA MODAL FORM (CLOUDFLARE R2 OBJECT STORAGE & LINK INTEGRATION) */}
      {isAddMediaOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2e2e2e] rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl animate-fade-in text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e2e2e] pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <span>Media ဖိုင် / Web Link ထည့်သွင်းရန်</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/30 font-mono">
                    ☁️ R2 Storage
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400">Audio, Video, Image ဖိုင် တင်မည် သို့မဟုတ် Direct URL ချိတ်ဆက်ပါ</p>
              </div>
              <button
                onClick={() => setIsAddMediaOpen(false)}
                className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Source Tab Switcher */}
            <div className="grid grid-cols-2 p-1 bg-[#222222] border border-[#333333] rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUploadSourceType("file")}
                className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${uploadSourceType === "file" ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-slate-200"}`}
              >
                <span>☁️ File Upload</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadSourceType("url")}
                className={`py-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${uploadSourceType === "url" ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-slate-200"}`}
              >
                <span>🔗 Direct Web Link</span>
              </button>
            </div>

            <form onSubmit={handleAddMedia} className="space-y-4">

              {/* Source Option 1: File Upload */}
              {uploadSourceType === "file" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Media File (Cloudflare R2 Storage)</label>
                  <div className="border-2 border-dashed border-[#383838] hover:border-cyan-500/60 rounded-2xl p-4 text-center bg-[#202020] transition group cursor-pointer">
                    <input
                      type="file"
                      accept="audio/*,video/*,image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          setNewMediaFile(file);
                          setPreviewMediaUrl(URL.createObjectURL(file));
                          if (!newMediaTitle) setNewMediaTitle(file.name.replace(/\.[^/.]+$/, ""));
                          if (file.type.includes("audio")) setNewMediaCategory("audio");
                          else if (file.type.includes("video")) setNewMediaCategory("video");
                          else if (file.type.includes("image")) setNewMediaCategory("image");
                        }
                      }}
                      className="hidden"
                      id="r2-file-input"
                    />
                    <label htmlFor="r2-file-input" className="cursor-pointer space-y-2 block">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 mx-auto flex items-center justify-center text-xl shadow-inner border border-cyan-500/20 group-hover:scale-110 transition">
                        ☁️
                      </div>
                      {newMediaFile ? (
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-cyan-300 truncate max-w-[280px] mx-auto">{newMediaFile.name}</p>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/40 font-mono">
                            {(newMediaFile.size / (1024 * 1024)).toFixed(2)} MB ✦ {newMediaFile.type || "Cloud File"}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <p className="text-xs font-bold text-slate-200">ဖိုင်တင်ရန် နှိပ်ပါ သို့မဟုတ် ရွှေ့ထည့်ပါ</p>
                          <p className="text-[10px] text-slate-400">Audio (.mp3, .wav), Video (.mp4), Image (.png, .jpg)</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              ) : (
                /* Source Option 2: Direct Web URL / YouTube Link */
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Direct Web URL Link</label>
                  <input
                    type="url"
                    required={uploadSourceType === "url"}
                    value={newMediaDirectUrl}
                    onChange={(e) => {
                      setNewMediaDirectUrl(e.target.value);
                      setPreviewMediaUrl(e.target.value);
                    }}
                    placeholder="https://example.com/calming-sound.mp3 သို့မဟုတ် YouTube link"
                    className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-400">Online Direct Audio/Video Stream သို့မဟုတ် Image Link ထည့်သွင်းပါ</p>
                </div>
              )}

              {/* Preview Player if file or URL selected */}
              {previewMediaUrl && (
                <div className="p-2.5 bg-[#222222] border border-[#333333] rounded-xl flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-300">Live Preview:</span>
                  {newMediaCategory === "video" ? (
                    <video src={previewMediaUrl} controls className="h-12 w-20 rounded-md object-cover" />
                  ) : newMediaCategory === "image" ? (
                    <img src={previewMediaUrl} alt="Preview" className="h-10 w-10 rounded-md object-cover" />
                  ) : (
                    <audio src={previewMediaUrl} controls className="h-7 max-w-[180px]" />
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400">Media ခေါင်းစဉ် (Title)</label>
                <input
                  type="text"
                  required
                  value={newMediaTitle}
                  onChange={(e) => setNewMediaTitle(e.target.value)}
                  placeholder="ဥပမာ 'တိတ်ဆိတ်သော သဘာဝတေးဂီတ'"
                  className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400">Category Type</label>
                  <select
                    value={newMediaCategory}
                    onChange={(e) => setNewMediaCategory(e.target.value as any)}
                    className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="audio">🎵 Audio Music / Sound</option>
                    <option value="video">🎬 Nature / Calming Video</option>
                    <option value="image">🖼️ Sensory Photo / Image</option>
                    <option value="custom">🧩 Custom Media</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400">Sensory Tag</label>
                  <select
                    value={newMediaSensoryTag}
                    onChange={(e) => setNewMediaSensoryTag(e.target.value)}
                    className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="တိတ်ဆိတ်">တိတ်ဆိတ် (Soft/Calm)</option>
                    <option value="သီချင်း">သီချင်း (Music Melody)</option>
                    <option value="အသံကျယ်">အသံကျယ် (Loud/High-Tempo)</option>
                    <option value="သဘာဝ">သဘာဝ (Nature Sound)</option>
                  </select>
                </div>
              </div>

              {/* Personalized Toggle */}
              <div className="flex items-center justify-between p-3 bg-[#222222] border border-[#333333] rounded-xl">
                <div>
                  <span className="text-xs font-semibold text-slate-200">ကလေးသီးသန့် (Personalized)</span>
                  <p className="text-[10px] text-slate-400">သတ်မှတ်ထားသော ကလေးအတွက်သာ ဖွင့်ခွင့်ပေးမည်</p>
                </div>
                <input
                  type="checkbox"
                  checked={newMediaIsPersonalized}
                  onChange={(e) => setNewMediaIsPersonalized(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* Dynamic Child Selection Dropdown (Fetch from DB!) */}
              {newMediaIsPersonalized && (
                <div className="space-y-1.5 animate-fade-in">
                  <label className="text-xs font-medium text-slate-400 flex items-center justify-between">
                    <span>သက်ဆိုင်သော ကလေး ရွေးချယ်ပါ (Database Dynamic)</span>
                    <span className="text-[10px] text-blue-400 font-mono">({children.length} profiles found)</span>
                  </label>
                  {children.length === 0 ? (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
                      ကလေး Profile မရှိသေးပါ။ ကလေးအကောင့် အသစ်ဖန်တီးပါ။
                    </div>
                  ) : (
                    <select
                      value={newMediaAssignedChildId}
                      onChange={(e) => setNewMediaAssignedChildId(e.target.value)}
                      className="w-full bg-[#242424] border border-blue-500/50 rounded-xl px-3.5 py-2 text-xs text-slate-100 font-semibold focus:outline-none cursor-pointer"
                    >
                      {children.map(c => (
                        <option key={c.id} value={c.id}>
                          👶 {c.name} (အသက် {c.age} နှစ် - Level {c.autismLevel || 1})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Caregiver Notes (Optional) */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400">Caregiver Notes / လမ်းညွှန်ချက် (Optional)</label>
                <textarea
                  rows={2}
                  value={newMediaCaregiverNotes}
                  onChange={(e) => setNewMediaCaregiverNotes(e.target.value)}
                  placeholder="ဥပမာ 'ကျောင်းမှပြန်လာပြီး စိတ်အာရုံ တင်းမာနေချိန်တွင် ဖွင့်ပြရန်'"
                  className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddMediaOpen(false)}
                  className="flex-1 py-2.5 bg-[#262626] hover:bg-[#333333] text-slate-300 rounded-xl text-xs font-semibold border border-[#383838] cursor-pointer"
                >
                  မလုပ်တော့ပါ
                </button>
                <button
                  type="submit"
                  disabled={isUploadingR2}
                  className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl text-xs font-bold shadow flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isUploadingR2 ? (
                    <>
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      <span>သိမ်းဆည်းနေသည်...</span>
                    </>
                  ) : (
                    <span>{uploadSourceType === "file" ? "Media ဖိုင် တင်မည်" : "Link သိမ်းဆည်းမည်"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. DEDICATED SENSORY MEDIA PREVIEW PLAYER MODAL */}
      {activePreviewItem && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-[#2e2e32] rounded-3xl p-6 max-w-xl w-full space-y-5 shadow-2xl animate-fade-in text-slate-100 relative">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#2a2a2e] pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-xl shrink-0">
                  {activePreviewItem.modality === "video" ? "🎬" : activePreviewItem.modality === "image" ? "🖼️" : "🎵"}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-100">{activePreviewItem.title}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800/60 font-medium">
                      {activePreviewItem.sensoryTag}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      သက်ဆိုင်သော ကလေး: <strong className="text-slate-200">{activePreviewItem.assignedChildName}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActivePreviewItem(null)}
                className="p-2 rounded-xl bg-[#26262a] hover:bg-[#333338] text-slate-400 hover:text-white transition cursor-pointer"
                title="ပိတ်မည်"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Media Player Viewport Body */}
            <div className="bg-[#0d0d0f] border border-[#242428] rounded-2xl p-4 flex flex-col items-center justify-center min-h-[220px]">
              {activePreviewItem.mediaUrl ? (
                activePreviewItem.modality === "video" || activePreviewItem.mediaUrl.endsWith(".mp4") || activePreviewItem.mediaUrl.endsWith(".webm") ? (
                  <video controls autoPlay src={activePreviewItem.mediaUrl} className="w-full max-h-[340px] rounded-xl object-cover shadow-2xl border border-[#333]" />
                ) : activePreviewItem.modality === "image" || activePreviewItem.mediaUrl.match(/\.(png|jpg|jpeg|gif|webp)$/i) ? (
                  <img src={activePreviewItem.mediaUrl} alt={activePreviewItem.title} className="w-full max-h-[340px] rounded-xl object-contain shadow-2xl border border-[#333]" />
                ) : (
                  <div className="w-full space-y-5 text-center py-4">
                    {/* Animated Waveform Visualizer */}
                    <div className="flex items-center justify-center gap-1.5 h-16">
                      <span className="w-1.5 h-12 bg-cyan-500 rounded-full animate-bounce [animation-delay:-0.4s]" />
                      <span className="w-1.5 h-16 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.2s]" />
                      <span className="w-1.5 h-10 bg-indigo-500 rounded-full animate-bounce" />
                      <span className="w-1.5 h-14 bg-purple-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-8 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.1s]" />
                    </div>
                    <audio controls autoPlay src={activePreviewItem.mediaUrl} className="w-full max-w-md mx-auto" />
                  </div>
                )
              ) : (
                <div className="text-slate-500 text-xs py-8">Media File ဖွင့်၍ မရနိုင်ပါ</div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400 italic">
                💡 Caregiver Preview Mode (ကလေးထံ ဖွင့်မပြမီ အသံ/ဗီဒီယို စမ်းသပ်ရန်)
              </span>
              <button
                onClick={() => setActivePreviewItem(null)}
                className="px-5 py-2.5 bg-[#26262a] hover:bg-[#333338] text-slate-200 rounded-xl text-xs font-bold border border-[#38383e] transition cursor-pointer"
              >
                ပိတ်မည် (Close Preview)
              </button>
            </div>

          </div>
        </div>
      )}


    </div>
  );
}
