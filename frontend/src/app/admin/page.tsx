"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  Upload, Trash2, Eye, EyeOff, User, Zap, CheckCircle,
  AlertCircle, RefreshCw, Play, X, ChevronDown, Edit3, Save
} from "lucide-react";

const AvatarCanvas = dynamic(() => import("../../components/AvatarCanvas"), { ssr: false });

const BACKEND = "http://localhost:4001";

const EMOTION_OPTIONS = [
  { value: "Happy",   label: "😊 ပျော်ရွှင်",    clip: "happy_dance" },
  { value: "Sad",     label: "😢 ဝမ်းနည်း",      clip: "sad_walk" },
  { value: "Angry",   label: "😠 ဒေါသ",          clip: "angry_stomp" },
  { value: "Fear",    label: "😨 ကြောက်ရွံ့",     clip: "dying" },
  { value: "Bored",   label: "😐 ပျင်းရိ",        clip: "idle" },
  { value: "Neutral", label: "😶 ပုံမှန်",         clip: "idle" },
  { value: "Greeting",label: "👋 နှုတ်ဆက်",       clip: "waving" },
  { value: "Calm",    label: "🫧 ငြိမ်သက်",       clip: "breathing_exercise" },
];

interface AvatarItem {
  id: string;
  name: string;
  thumbnailUrl: string | null;
  modelUrl: string;
  rigType: string;
  isActive: boolean;
  createdAt: string;
}

interface AnimationItem {
  id: string;
  name: string;
  emotion: string;
  intensity?: string;
  isDefault?: boolean;
  tags?: string[];
  glbUrl: string;
  rigType: string;
  isActive: boolean;
  createdAt: string;
}

function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-sm font-semibold transition-all ${
      type === "success" ? "bg-emerald-900 border border-emerald-700 text-emerald-200" : "bg-red-900 border border-red-700 text-red-200"
    }`}>
      {type === "success" ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
      {msg}
    </div>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState<"avatars" | "animations" | "models">("avatars");
  const [avatars, setAvatars] = useState<AvatarItem[]>([]);
  const [animations, setAnimations] = useState<AnimationItem[]>([]);
  const [previewAvatarUrl, setPreviewAvatarUrl] = useState<string | null>(null);
  const [previewAnimation, setPreviewAnimation] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(false);

  // Model Configuration State
  const [modelConfig, setModelConfig] = useState<any>(null);
  const [selectedDrawingModel, setSelectedDrawingModel] = useState("gemini-studio-2.5-flash");
  const [selectedVoiceModel, setSelectedVoiceModel] = useState("groq-gpt-oss-20b");
  const [geminiKeyInput, setGeminiKeyInput] = useState("");
  const [openrouterKeyInput, setOpenrouterKeyInput] = useState("");
  const [groqKeyInput, setGroqKeyInput] = useState("");

  // Avatar upload state
  const [avatarName, setAvatarName] = useState("");
  const [avatarModelFile, setAvatarModelFile] = useState<File | null>(null);
  const [avatarThumbFile, setAvatarThumbFile] = useState<File | null>(null);

  // Animation upload state
  const [animName, setAnimName] = useState("");
  const [animEmotion, setAnimEmotion] = useState("Happy");
  const [animIntensity, setAnimIntensity] = useState("Medium");
  const [animIsDefault, setAnimIsDefault] = useState(false);
  const [animTagsInput, setAnimTagsInput] = useState("");
  const [animFile, setAnimFile] = useState<File | null>(null);

  // Animation edit state
  const [editingAnimId, setEditingAnimId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmotion, setEditEmotion] = useState("");
  const [editIntensity, setEditIntensity] = useState("Medium");
  const [editIsDefault, setEditIsDefault] = useState(false);
  const [editTagsInput, setEditTagsInput] = useState("");

  const avatarModelRef = useRef<HTMLInputElement>(null);
  const avatarThumbRef = useRef<HTMLInputElement>(null);
  const animFileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAvatars = useCallback(async () => {
    const res = await fetch(`${BACKEND}/api/admin/avatars`);
    setAvatars(await res.json());
  }, []);

  const fetchAnimations = useCallback(async () => {
    const res = await fetch(`${BACKEND}/api/admin/animations`);
    setAnimations(await res.json());
  }, []);

  const fetchModelConfig = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND}/api/admin/model-config`);
      const data = await res.json();
      setModelConfig(data);
      if (data.active_drawing_vision_model) setSelectedDrawingModel(data.active_drawing_vision_model);
      if (data.active_voice_text_model) setSelectedVoiceModel(data.active_voice_text_model);
    } catch (err) {
      console.warn("Failed to fetch model config:", err);
    }
  }, []);

  useEffect(() => {
    fetchAvatars();
    fetchAnimations();
    fetchModelConfig();
  }, [fetchAvatars, fetchAnimations, fetchModelConfig]);

  // Auto-select initial avatar if none selected
  useEffect(() => {
    if (!previewAvatarUrl) {
      if (avatars.length > 0) {
        setPreviewAvatarUrl(`${BACKEND}${avatars[0].modelUrl}`);
      } else {
        setPreviewAvatarUrl("/models/avatar.glb");
      }
    }
  }, [avatars, previewAvatarUrl]);

  // ── Avatar Upload ──────────────────────────────────────────
  const handleAvatarUpload = async () => {
    if (!avatarModelFile) { showToast("GLB model file ရွေးပေးပါ", "error"); return; }
    if (!avatarName.trim()) { showToast("Avatar name ထည့်ပေးပါ", "error"); return; }

    setLoading(true);
    const fd = new FormData();
    fd.append("model", avatarModelFile);
    fd.append("name", avatarName);
    if (avatarThumbFile) fd.append("thumbnail", avatarThumbFile);

    try {
      const res = await fetch(`${BACKEND}/api/admin/avatars`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`"${data.avatar.name}" avatar upload အောင်မြင်ပါသည်`, "success");
      setAvatarName(""); setAvatarModelFile(null); setAvatarThumbFile(null);
      if (avatarModelRef.current) avatarModelRef.current.value = "";
      if (avatarThumbRef.current) avatarThumbRef.current.value = "";
      fetchAvatars();
    } catch (e: any) {
      showToast(e.message || "Upload မအောင်မြင်ပါ", "error");
    } finally { setLoading(false); }
  };

  const deleteAvatar = async (id: string) => {
    if (!confirm("ဤ Avatar ကို ဖျက်မည်လား?")) return;
    await fetch(`${BACKEND}/api/admin/avatars/${id}`, { method: "DELETE" });
    showToast("Avatar ဖျက်ပြီးပါပြီ", "success");
    if (previewAvatarUrl?.includes(id)) setPreviewAvatarUrl(null);
    fetchAvatars();
  };

  const toggleAvatar = async (id: string) => {
    await fetch(`${BACKEND}/api/admin/avatars/${id}/toggle`, { method: "PATCH" });
    fetchAvatars();
  };

  // ── Animation Upload ───────────────────────────────────────
  const handleAnimUpload = async () => {
    if (!animFile) { showToast("GLB animation file ရွေးပေးပါ", "error"); return; }
    if (!animName.trim()) { showToast("Animation name ထည့်ပေးပါ", "error"); return; }

    setLoading(true);
    const fd = new FormData();
    fd.append("glb", animFile);
    fd.append("name", animName.trim().replace(/\s+/g, "_").toLowerCase());
    fd.append("emotion", animEmotion);
    fd.append("intensity", animIntensity);
    fd.append("isDefault", String(animIsDefault));
    fd.append("tags", animTagsInput);

    try {
      const res = await fetch(`${BACKEND}/api/admin/animations`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`"${data.animation.name}" animation upload အောင်မြင်ပါသည်`, "success");
      setAnimName(""); setAnimFile(null); setAnimTagsInput(""); setAnimIsDefault(false);
      if (animFileRef.current) animFileRef.current.value = "";
      fetchAnimations();
    } catch (e: any) {
      showToast(e.message || "Upload မအောင်မြင်ပါ", "error");
    } finally { setLoading(false); }
  };

  const deleteAnimation = async (id: string) => {
    if (!confirm("ဤ Animation ကို ဖျက်မည်လား?")) return;
    await fetch(`${BACKEND}/api/admin/animations/${id}`, { method: "DELETE" });
    showToast("Animation ဖျက်ပြီးပါပြီ", "success");
    fetchAnimations();
  };

  const handleUpdateAnimation = async (id: string) => {
    try {
      const res = await fetch(`${BACKEND}/api/admin/animations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: editName, 
          emotion: editEmotion,
          intensity: editIntensity,
          isDefault: editIsDefault,
          tags: editTagsInput
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast("Animation ပြင်ဆင်ပြီးပါပြီ", "success");
      setEditingAnimId(null);
      fetchAnimations();
    } catch (e: any) {
      showToast(e.message || "Edit မအောင်မြင်ပါ", "error");
    }
  };

  const handleTestPlayAnimation = (animName: string) => {
    if (!previewAvatarUrl) {
      if (avatars.length > 0) {
        setPreviewAvatarUrl(`${BACKEND}${avatars[0].modelUrl}`);
      } else {
        setPreviewAvatarUrl("/models/avatar.glb");
      }
    }
    setPreviewAnimation(animName);
  };

  // ── Drag-and-drop helper ────────────────────────────────────
  const onDrop = (e: React.DragEvent, setter: (f: File) => void) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) setter(file);
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-slate-100 flex flex-col font-sans">
      {toast && <Toast msg={toast.msg} type={toast.type} />}

      {/* Header */}
      <header className="border-b border-[#1e1e1e] px-8 py-4 flex items-center justify-between bg-[#111111]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-100">Admin Dashboard</h1>
            <p className="text-xs text-slate-500">Avatar & Animation Manager</p>
          </div>
        </div>
        <a href="/" className="text-xs text-slate-500 hover:text-slate-300 transition flex items-center gap-1.5">
          <X className="h-3.5 w-3.5" /> Child Dashboard သို့ ပြန်သွား
        </a>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* LEFT: Controls */}
        <div className="w-[520px] border-r border-[#1e1e1e] flex flex-col overflow-y-auto">

          {/* Tab switcher */}
          <div className="flex border-b border-[#1e1e1e] sticky top-0 bg-[#0d0d0d] z-10">
            {(["avatars", "animations", "models"] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3.5 text-xs font-bold uppercase tracking-widest transition ${
                  tab === t ? "text-indigo-400 border-b-2 border-indigo-500" : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {t === "avatars" ? "🧑 Avatars" : t === "animations" ? "🎬 Animations" : "🤖 AI Models"}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-6">
            {/* ── AVATARS TAB ── */}
            {tab === "avatars" && (
              <>
                {/* Upload Card */}
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Avatar Upload</h2>

                  <input
                    type="text"
                    value={avatarName}
                    onChange={e => setAvatarName(e.target.value)}
                    placeholder="Avatar Name (e.g. Robot Friend)"
                    className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600"
                  />

                  {/* Model GLB Drop Zone */}
                  <div
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => onDrop(e, setAvatarModelFile)}
                    onClick={() => avatarModelRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                      avatarModelFile ? "border-indigo-500 bg-indigo-950/20" : "border-[#2e2e2e] hover:border-indigo-700"
                    }`}
                  >
                    <Upload className="h-5 w-5 text-slate-500" />
                    <p className="text-xs text-slate-500 text-center">
                      {avatarModelFile ? (
                        <span className="text-indigo-400 font-semibold">{avatarModelFile.name}</span>
                      ) : (
                        <><span className="text-indigo-400 font-semibold">Avatar Model GLB</span> ဆွဲချပါ<br/><span className="text-slate-600">Mixamo rig GLB/GLTF</span></>
                      )}
                    </p>
                    <input ref={avatarModelRef} type="file" accept=".glb,.gltf" className="hidden"
                      onChange={e => e.target.files?.[0] && setAvatarModelFile(e.target.files[0])} />
                  </div>

                  {/* Thumbnail Drop Zone */}
                  <div
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => onDrop(e, setAvatarThumbFile)}
                    onClick={() => avatarThumbRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-3 flex items-center justify-center gap-3 cursor-pointer transition text-xs ${
                      avatarThumbFile ? "border-emerald-600 bg-emerald-950/20 text-emerald-400" : "border-[#2e2e2e] text-slate-600 hover:border-slate-600"
                    }`}
                  >
                    {avatarThumbFile ? `🖼 ${avatarThumbFile.name}` : "🖼 Thumbnail image (optional — PNG/JPG)"}
                    <input ref={avatarThumbRef} type="file" accept="image/*" className="hidden"
                      onChange={e => e.target.files?.[0] && setAvatarThumbFile(e.target.files[0])} />
                  </div>

                  <button
                    onClick={handleAvatarUpload}
                    disabled={loading}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition flex items-center justify-center gap-2"
                  >
                    {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Avatar Upload လုပ်မည်
                  </button>
                </div>

                {/* Avatar List */}
                <div className="space-y-2">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Uploaded Avatars ({avatars.length})</h2>
                  {avatars.length === 0 && (
                    <p className="text-xs text-slate-600 text-center py-8">Avatar မရှိသေးပါ</p>
                  )}
                  {avatars.map(av => {
                    const fullUrl = `${BACKEND}${av.modelUrl}`;
                    const isSelected = previewAvatarUrl === fullUrl;
                    return (
                      <div 
                        key={av.id} 
                        onClick={() => setPreviewAvatarUrl(fullUrl)}
                        className={`bg-[#161616] border rounded-xl p-3.5 flex items-center gap-3 cursor-pointer transition ${
                          isSelected ? "border-indigo-500 bg-indigo-950/20 ring-1 ring-indigo-500/50" : av.isActive ? "border-[#2a2a2a] hover:border-slate-600" : "border-[#1e1e1e] opacity-50"
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="w-12 h-12 rounded-lg bg-[#1e1e1e] border border-[#2e2e2e] flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {av.thumbnailUrl
                            ? <img src={`${BACKEND}${av.thumbnailUrl}`} alt={av.name} className="w-full h-full object-cover" />
                            : <User className="h-5 w-5 text-slate-600" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-200 truncate">{av.name}</p>
                          <p className="text-xs text-slate-600">{av.rigType} · {new Date(av.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                          {/* Preview */}
                          <button
                            onClick={() => setPreviewAvatarUrl(fullUrl)}
                            className="p-2 hover:bg-indigo-950/60 text-indigo-400 rounded-lg transition"
                            title="Preview"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {/* Toggle */}
                          <button
                            onClick={() => toggleAvatar(av.id)}
                            className="p-2 hover:bg-[#2a2a2a] text-slate-400 rounded-lg transition"
                            title={av.isActive ? "Disable" : "Enable"}
                          >
                            {av.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-emerald-400" />}
                          </button>
                          {/* Delete */}
                          <button
                            onClick={() => deleteAvatar(av.id)}
                            className="p-2 hover:bg-red-950/60 text-red-400 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ── ANIMATIONS TAB ── */}
            {tab === "animations" && (
              <>
                {/* Upload Card */}
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Animation Upload & Tagging</h2>

                  <input
                    type="text"
                    value={animName}
                    onChange={e => setAnimName(e.target.value)}
                    placeholder="Animation name (e.g. happy_dance)"
                    className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600 font-mono"
                  />

                  {/* Emotion & Intensity row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <label className="text-[10px] text-slate-500 font-semibold uppercase block mb-1">Emotion Category</label>
                      <select
                        value={animEmotion}
                        onChange={e => setAnimEmotion(e.target.value)}
                        className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 appearance-none cursor-pointer"
                      >
                        {EMOTION_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-7 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold uppercase block mb-1">Intensity Level</label>
                      <select
                        value={animIntensity}
                        onChange={e => setAnimIntensity(e.target.value)}
                        className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-600 cursor-pointer"
                      >
                        <option value="Low">Low (ဆိတ်ငြိမ်)</option>
                        <option value="Medium">Medium (ပုံမှန်)</option>
                        <option value="High">High (တက်ကြွ/ပြင်းထန်)</option>
                      </select>
                    </div>
                  </div>

                  {/* Trigger Tags Input */}
                  <div>
                    <label className="text-[10px] text-slate-500 font-semibold uppercase block mb-1">Trigger Tags / Keywords (Comma Separated)</label>
                    <input
                      type="text"
                      value={animTagsInput}
                      onChange={e => setAnimTagsInput(e.target.value)}
                      placeholder="e.g. မင်္ဂလာပါ, ဟဲလို, နှုတ်ဆက်, hiphop, dance"
                      className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  {/* Is Default Checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={animIsDefault}
                      onChange={e => setAnimIsDefault(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-xs text-slate-300 font-medium">⭐ Set as Primary Default for {animEmotion}</span>
                  </label>

                  {/* GLB Drop Zone */}
                  <div
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => onDrop(e, setAnimFile)}
                    onClick={() => animFileRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                      animFile ? "border-purple-500 bg-purple-950/20" : "border-[#2e2e2e] hover:border-purple-700"
                    }`}
                  >
                    <Play className="h-5 w-5 text-slate-500" />
                    <p className="text-xs text-slate-500 text-center">
                      {animFile ? (
                        <span className="text-purple-400 font-semibold">{animFile.name}</span>
                      ) : (
                        <><span className="text-purple-400 font-semibold">Animation GLB</span> ဆွဲချပါ<br/><span className="text-slate-600">Mixamo rig — Without Skin</span></>
                      )}
                    </p>
                    <input ref={animFileRef} type="file" accept=".glb,.gltf" className="hidden"
                      onChange={e => e.target.files?.[0] && setAnimFile(e.target.files[0])} />
                  </div>

                  <button
                    onClick={handleAnimUpload}
                    disabled={loading}
                    className="w-full py-3 bg-purple-700 hover:bg-purple-600 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition flex items-center justify-center gap-2"
                  >
                    {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Animation Upload & Save Tags
                  </button>
                </div>

                {/* Animation List */}
                <div className="space-y-2">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Uploaded Animations ({animations.length})</h2>
                  {animations.length === 0 && (
                    <p className="text-xs text-slate-600 text-center py-8">Animation မရှိသေးပါ</p>
                  )}
                  {animations.map(anim => {
                    const isEditing = editingAnimId === anim.id;
                    return (
                      <div key={anim.id} className="bg-[#161616] border border-[#2a2a2a] rounded-xl p-3.5 flex flex-col gap-2">
                        {isEditing ? (
                          <div className="flex flex-col gap-2.5">
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={editName}
                                onChange={e => setEditName(e.target.value)}
                                placeholder="Clip name (e.g. happy_dance)"
                                className="bg-[#1c1c1c] border border-[#3e3e3e] rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                              />
                              <select
                                value={editEmotion}
                                onChange={e => setEditEmotion(e.target.value)}
                                className="bg-[#1c1c1c] border border-[#3e3e3e] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                              >
                                {EMOTION_OPTIONS.map(opt => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={editIntensity}
                                onChange={e => setEditIntensity(e.target.value)}
                                className="bg-[#1c1c1c] border border-[#3e3e3e] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                              >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                              </select>
                              <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={editIsDefault}
                                  onChange={e => setEditIsDefault(e.target.checked)}
                                  className="rounded border-slate-700 bg-slate-900 text-purple-600"
                                />
                                <span>⭐ Primary Default</span>
                              </label>
                            </div>

                            <input
                              type="text"
                              value={editTagsInput}
                              onChange={e => setEditTagsInput(e.target.value)}
                              placeholder="Tags (comma separated e.g. မင်္ဂလာပါ, hiphop)"
                              className="bg-[#1c1c1c] border border-[#3e3e3e] rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                            />

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                onClick={() => setEditingAnimId(null)}
                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition"
                              >
                                အဖျက်
                              </button>
                              <button
                                onClick={() => handleUpdateAnimation(anim.id)}
                                className="px-3 py-1 bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold rounded-lg transition flex items-center gap-1"
                              >
                                <Save className="h-3.5 w-3.5" /> သိမ်းမည်
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-3">
                              <div 
                                onClick={() => handleTestPlayAnimation(anim.glbUrl || anim.name)}
                                className="w-10 h-10 rounded-lg bg-purple-950/40 border border-purple-900/50 flex items-center justify-center flex-shrink-0 cursor-pointer hover:bg-purple-900/60 transition"
                                title="Play Preview"
                              >
                                <Play className="h-4 w-4 text-purple-400 fill-purple-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-slate-200 truncate font-mono">{anim.name}</p>
                                  {anim.isDefault && (
                                    <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded text-[10px] font-bold">
                                      ⭐ Primary
                                    </span>
                                  )}
                                  <span className="px-1.5 py-0.5 bg-slate-800 text-slate-400 text-[10px] rounded">
                                    {anim.intensity || "Medium"}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  <span className="text-purple-400 font-semibold">{EMOTION_OPTIONS.find(o => o.value === anim.emotion)?.label || anim.emotion}</span> ({anim.emotion})
                                </p>
                              </div>
                              
                              <button
                                onClick={() => handleTestPlayAnimation(anim.glbUrl || anim.name)}
                                className="px-2.5 py-1.5 bg-purple-950/60 hover:bg-purple-900 border border-purple-700/50 text-purple-300 rounded-lg transition flex items-center gap-1 text-xs font-semibold"
                                title="Play Animation Preview"
                              >
                                <Play className="h-3.5 w-3.5 fill-purple-400" />
                                <span>Play</span>
                              </button>

                              <button
                                onClick={() => {
                                  setEditingAnimId(anim.id);
                                  setEditName(anim.name);
                                  setEditEmotion(anim.emotion);
                                  setEditIntensity(anim.intensity || "Medium");
                                  setEditIsDefault(!!anim.isDefault);
                                  setEditTagsInput(Array.isArray(anim.tags) ? anim.tags.join(", ") : "");
                                }}
                                className="p-2 hover:bg-purple-950/60 text-purple-400 rounded-lg transition"
                                title="Edit Animation Details"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => deleteAnimation(anim.id)}
                                className="p-2 hover:bg-red-950/60 text-red-400 rounded-lg transition"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Tag Badges */}
                            {Array.isArray(anim.tags) && anim.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1 border-t border-[#222222]">
                                {anim.tags.map((tag, tIdx) => (
                                  <span key={tIdx} className="px-2 py-0.5 bg-[#222222] text-purple-300 text-[11px] rounded-md font-mono border border-[#333333]">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ── AI MODELS TAB ── */}
            {tab === "models" && (
              <div className="space-y-6">
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#262626] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        🎨 Drawing Vision AI Model
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        AI Air Drawing စစ်ဆေးရာတွင် သုံးမည့် Model (Strict Single-Model Mode)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {modelConfig?.available_drawing_models?.map((m: any) => (
                      <div
                        key={m.id}
                        onClick={() => setSelectedDrawingModel(m.id)}
                        className={`block border rounded-xl p-4 cursor-pointer transition ${
                          selectedDrawingModel === m.id
                            ? "border-indigo-500 bg-indigo-950/40 shadow-lg"
                            : "border-[#2a2a2a] bg-[#1c1c1c] hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-bold text-slate-200">{m.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-300">
                            {m.provider}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{m.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#262626] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        🎤 Voice & Text Intent AI Model
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Voice Chat စကားပြောနှင့် စိတ်ခံစားချက် စစ်ဆေးရာတွင် သုံးမည့် Model
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {modelConfig?.available_voice_models?.map((m: any) => (
                      <div
                        key={m.id}
                        onClick={() => setSelectedVoiceModel(m.id)}
                        className={`block border rounded-xl p-4 cursor-pointer transition ${
                          selectedVoiceModel === m.id
                            ? "border-emerald-500 bg-emerald-950/40 shadow-lg"
                            : "border-[#2a2a2a] bg-[#1c1c1c] hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-bold text-slate-200">{m.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                            {m.provider}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{m.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* API Keys Configuration Card */}
                <div className="bg-[#161616] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    🔑 API Keys Configuration
                  </h2>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-300">Google AI Studio API Key</label>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          modelConfig?.keys_status?.gemini_api_key_configured
                            ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                            : "bg-red-950 text-red-400 border border-red-800"
                        }`}>
                          {modelConfig?.keys_status?.gemini_api_key_configured ? "Connected ✓" : "Missing ✕"}
                        </span>
                      </div>
                      <input
                        type="password"
                        value={geminiKeyInput}
                        onChange={e => setGeminiKeyInput(e.target.value)}
                        placeholder="AIzaSy... (aistudio.google.com)"
                        className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-300">OpenRouter API Key</label>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          modelConfig?.keys_status?.openrouter_api_key_configured
                            ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                            : "bg-red-950 text-red-400 border border-red-800"
                        }`}>
                          {modelConfig?.keys_status?.openrouter_api_key_configured ? "Connected ✓" : "Missing ✕"}
                        </span>
                      </div>
                      <input
                        type="password"
                        value={openrouterKeyInput}
                        onChange={e => setOpenrouterKeyInput(e.target.value)}
                        placeholder="sk-or-v1-..."
                        className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-300">Groq API Key</label>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          modelConfig?.keys_status?.groq_api_key_configured
                            ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                            : "bg-red-950 text-red-400 border border-red-800"
                        }`}>
                          {modelConfig?.keys_status?.groq_api_key_configured ? "Connected ✓" : "Missing ✕"}
                        </span>
                      </div>
                      <input
                        type="password"
                        value={groqKeyInput}
                        onChange={e => setGroqKeyInput(e.target.value)}
                        placeholder="gsk_..."
                        className="w-full bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={async () => {
                    setLoading(true);
                    try {
                      const res = await fetch(`${BACKEND}/api/admin/model-config`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          drawing_vision_model: selectedDrawingModel,
                          voice_text_model: selectedVoiceModel,
                          gemini_api_key: geminiKeyInput,
                          openrouter_api_key: openrouterKeyInput,
                          groq_api_key: groqKeyInput
                        })
                      });
                      const data = await res.json();
                      if (!res.ok) throw new Error(data.error || "Failed to update model settings");
                      setModelConfig(data);
                      setGeminiKeyInput("");
                      setOpenrouterKeyInput("");
                      setGroqKeyInput("");
                      showToast("AI Model Settings အား သိမ်းဆည်းပြီးပါပြီ!", "success");
                    } catch (e: any) {
                      showToast(e.message || "Failed to update model settings", "error");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                  className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg transition flex items-center justify-center gap-2"
                >
                  <Save className="h-4 w-4" /> Save Model Settings
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Live 3D Preview */}
        <div className="flex-1 flex flex-col">
          <div className="border-b border-[#1e1e1e] px-6 py-3 flex items-center justify-between bg-[#0d0d0d]">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <span>🎭 Live 3D Preview</span>
            </h2>
            
            <div className="flex items-center gap-3">
              {/* Avatar Model Picker Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Model:</span>
                <select
                  value={previewAvatarUrl || "/models/avatar.glb"}
                  onChange={(e) => setPreviewAvatarUrl(e.target.value)}
                  className="bg-[#181818] border border-[#2e2e2e] rounded-xl px-3 py-1.5 text-xs text-indigo-300 font-bold focus:outline-none focus:border-indigo-500 cursor-pointer shadow"
                >
                  <option value="/models/avatar.glb">🤖 Default Companion</option>
                  {avatars.map((av) => (
                    <option key={av.id} value={`${BACKEND}${av.modelUrl}`}>
                      🧑 {av.name}
                    </option>
                  ))}
                </select>
              </div>

              {previewAvatarUrl && (
                <button
                  onClick={() => { setPreviewAnimation(null); }}
                  className="text-xs text-slate-500 hover:text-red-400 transition flex items-center gap-1 bg-[#181818] px-2.5 py-1 rounded-lg border border-[#2e2e2e]"
                  title="Stop Animation"
                >
                  <X className="h-3.5 w-3.5" /> Stop Anim
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 relative bg-[#060c1a]">
            {previewAvatarUrl ? (
              <AvatarCanvas
                avatarUrl={previewAvatarUrl}
                activeAnimation={previewAnimation}
                animationBaseUrl={`${BACKEND}/assets/animations`}
                onAnimationComplete={() => setPreviewAnimation(null)}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center">
                <div className="w-20 h-20 rounded-full bg-[#161616] border border-[#2a2a2a] flex items-center justify-center">
                  <User className="h-8 w-8 text-slate-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-500">Preview ကြည့်ရန်</p>
                  <p className="text-xs text-slate-700 mt-1">Avatar list မှ 👁 icon နှိပ်ပါ</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
