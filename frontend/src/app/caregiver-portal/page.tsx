"use client";

import React, { useState } from "react";
import { 
  Users, AlertTriangle, Activity, Volume2, ShieldAlert, 
  BarChart3, FileText, Heart, Plus, Sparkles, Filter, CheckCircle2, XCircle,
  Image as ImageIcon, Mic, Check, X
} from "lucide-react";

interface ChildProfile {
  id: string;
  name: string;
  age: number;
  color: string;
  anxietyIndex: number; // 0.0 to 1.0
  emotion: string;
  hasActiveAlert: boolean;
  alertMessage?: string;
  sensitivity: "High" | "Medium" | "Low";
}

interface MediaItem {
  id: string;
  title: string;
  modality: string;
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

const INITIAL_CHILDREN: ChildProfile[] = [
  {
    id: "c1",
    name: "Hnin",
    age: 6,
    color: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    anxietyIndex: 0.82,
    emotion: "Angry / Anxious",
    hasActiveAlert: true,
    alertMessage: "Meltdown Alert: High distress for 5+ mins during study routine",
    sensitivity: "High"
  },
  {
    id: "c2",
    name: "Kaung",
    age: 8,
    color: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    anxietyIndex: 0.25,
    emotion: "Happy",
    hasActiveAlert: false,
    sensitivity: "Medium"
  },
  {
    id: "c3",
    name: "Su Su",
    age: 5,
    color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    anxietyIndex: 0.40,
    emotion: "Neutral",
    hasActiveAlert: false,
    sensitivity: "Low"
  }
];

const INITIAL_MEDIA: MediaItem[] = [
  {
    id: "m1",
    title: "Breathing Bubble",
    modality: "breathing",
    sensoryTag: "တိတ်ဆိတ်",
    isPersonalized: false,
    assignedChildId: null,
    assignedChildName: "အားလုံး",
    successRate: 86,
    isEnabled: true
  },
  {
    id: "m2",
    title: "Firework ဂိမ်း",
    modality: "game",
    sensoryTag: "အသံကျယ်",
    isRisky: true,
    isPersonalized: false,
    assignedChildId: null,
    assignedChildName: "အားလုံး",
    successRate: 47,
    isEnabled: true
  },
  {
    id: "m3",
    title: "မိသားစု ဓာတ်ပုံများ",
    modality: "family_photo",
    sensoryTag: "—",
    isPersonalized: true,
    assignedChildId: "c1",
    assignedChildName: "Hnin ချည်း",
    assignedChildColor: "bg-red-950/80 text-rose-300 border-rose-900/60",
    typeIcon: "image",
    successRate: 82,
    isEnabled: true
  },
  {
    id: "m4",
    title: "အဖေ့အသံ voice note",
    modality: "voice_note",
    sensoryTag: "—",
    isPersonalized: true,
    assignedChildId: "c2",
    assignedChildName: "Kaung ချည်း",
    assignedChildColor: "bg-blue-950/80 text-blue-300 border-blue-900/60",
    typeIcon: "mic",
    successRate: null,
    isEnabled: true
  }
];

export default function CaregiverPortal() {
  const [children, setChildren] = useState<ChildProfile[]>(INITIAL_CHILDREN);
  const [mediaList, setMediaList] = useState<MediaItem[]>(INITIAL_MEDIA);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "trend" | "logs">("overview");
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>("ALL");
  const [mainNav, setMainNav] = useState<"media" | "children" | "burnout">("media");

  // Modal State for Adding New Media
  const [isAddMediaOpen, setIsAddMediaOpen] = useState(false);
  const [newMediaTitle, setNewMediaTitle] = useState("");
  const [newMediaSensoryTag, setNewMediaSensoryTag] = useState("တိတ်ဆိတ်");
  const [newMediaIsPersonalized, setNewMediaIsPersonalized] = useState(false);
  const [newMediaAssignedChildId, setNewMediaAssignedChildId] = useState("c1");

  const activeAlerts = children.filter(c => c.hasActiveAlert);
  const selectedChild = children.find(c => c.id === selectedChildId);

  const toggleMediaEnabled = (id: string) => {
    setMediaList(prev => prev.map(m => m.id === id ? { ...m, isEnabled: !m.isEnabled } : m));
  };

  const handleAddMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMediaTitle.trim()) return;

    let targetChildName = "အားလုံး";
    let targetChildColor = "";
    let iconType: "image" | "mic" | "default" = "default";

    if (newMediaIsPersonalized) {
      const foundChild = children.find(c => c.id === newMediaAssignedChildId);
      if (foundChild) {
        targetChildName = `${foundChild.name} ချည်း`;
        targetChildColor = foundChild.id === "c1" ? "bg-red-950/80 text-rose-300 border-rose-900/60" : "bg-blue-950/80 text-blue-300 border-blue-900/60";
      }
    }

    const newItem: MediaItem = {
      id: `m_${Date.now()}`,
      title: newMediaTitle.trim(),
      modality: "custom",
      sensoryTag: newMediaSensoryTag,
      isPersonalized: newMediaIsPersonalized,
      assignedChildId: newMediaIsPersonalized ? newMediaAssignedChildId : null,
      assignedChildName: targetChildName,
      assignedChildColor: targetChildColor,
      typeIcon: iconType,
      successRate: null,
      isEnabled: true
    };

    setMediaList(prev => [newItem, ...prev]);
    setIsAddMediaOpen(false);
    setNewMediaTitle("");
  };

  const filteredMedia = mediaList.filter(m => {
    if (selectedChildFilter === "ALL") return true;
    return !m.assignedChildId || m.assignedChildId === selectedChildFilter;
  });

  return (
    <div className="min-h-screen bg-[#121212] text-slate-100 flex font-sans select-none">
      
      {/* 1. LEFT SIDEBAR (Matching UI Spec) */}
      <aside className="w-64 bg-[#181818] border-r border-[#262626] p-6 flex flex-col justify-between">
        <div className="space-y-6">
          <span className="text-xs font-bold text-slate-500 tracking-wider">Account</span>

          <nav className="space-y-2">
            {/* Nav Item 1: Children Overview */}
            <button
              onClick={() => { setMainNav("children"); setSelectedChildId(null); }}
              className={`w-full p-3 rounded-xl flex items-center gap-3 text-sm font-medium transition ${
                mainNav === "children" && !selectedChildId ? "bg-[#242424] text-white font-bold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="h-5 w-5 text-slate-400" />
              <span>ကလေးများ ({children.length})</span>
            </button>

            {/* Nav Item 2: Media Management (Active by Default as in UI Screenshot) */}
            <button
              onClick={() => setMainNav("media")}
              className={`w-full p-3 rounded-xl flex items-center gap-3 text-sm font-medium transition ${
                mainNav === "media" ? "bg-[#242424] text-white font-bold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Activity className="h-5 w-5 text-blue-400" />
              <span>Media စီမံခန့်ခွဲမှု</span>
            </button>

            {/* Nav Item 3: Caregiver Burnout Support */}
            <button
              onClick={() => setMainNav("burnout")}
              className={`w-full p-3 rounded-xl flex items-center gap-3 text-sm font-medium transition ${
                mainNav === "burnout" ? "bg-[#242424] text-white font-bold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Heart className="h-5 w-5 text-rose-400" />
              <span>မိသားစုများအတွက်</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* 2. CENTER MAIN CONTENT WORKSPACE */}
      <main className="flex-1 bg-[#1a1a1a] p-8 overflow-y-auto">

        {/* SCREEN 1: MEDIA CATALOG (Matching User's Provided Screenshot) */}
        {mainNav === "media" && (
          <div className="space-y-6 max-w-5xl">
            {/* Header + Add Media Button */}
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-100">Media Catalog</h1>
              <button 
                onClick={() => setIsAddMediaOpen(true)}
                className="px-4 py-2.5 bg-[#262626] hover:bg-[#333333] border border-[#383838] text-slate-200 rounded-xl text-xs font-semibold shadow flex items-center gap-2 transition"
              >
                <Plus className="h-4 w-4" />
                <span>Media အသစ်ထည့်ရန်</span>
              </button>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedChildFilter("ALL")}
                className={`px-5 py-2 rounded-full text-xs font-semibold transition ${
                  selectedChildFilter === "ALL" 
                    ? "bg-[#2a2a2a] text-white border border-[#404040]" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                အားလုံး
              </button>

              {children.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChildFilter(c.id)}
                  className={`px-5 py-2 rounded-full text-xs font-semibold transition ${
                    selectedChildFilter === c.id 
                      ? "bg-[#2a2a2a] text-white border border-[#404040]" 
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Media Table */}
            <div className="bg-[#1e1e1e] border border-[#2e2e2e] rounded-2xl overflow-hidden shadow-2xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#2e2e2e] text-slate-400 text-xs font-medium">
                    <th className="p-4 pl-6">Media</th>
                    <th className="p-4">သက်ဆိုင်သော ကလေး</th>
                    <th className="p-4">Sensory tag</th>
                    <th className="p-4">Success rate</th>
                    <th className="p-4 pr-6">ဖွင့်/ပိတ်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a2a2a] text-sm">
                  {filteredMedia.map(m => (
                    <tr key={m.id} className="hover:bg-[#242424] transition">
                      
                      {/* Column 1: Media Title */}
                      <td className="p-4 pl-6 font-semibold text-slate-200">{m.title}</td>
                      
                      {/* Column 2: Thasaing Thaw Kalay (Assigned Child Badge) */}
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 w-fit ${
                          m.isPersonalized 
                            ? m.assignedChildColor || "bg-red-950/80 text-rose-300 border-rose-900/60"
                            : "bg-[#282828] border-[#383838] text-slate-400"
                        }`}>
                          {m.typeIcon === "image" && <ImageIcon className="h-3 w-3" />}
                          {m.typeIcon === "mic" && <Mic className="h-3 w-3" />}
                          <span>{m.assignedChildName}</span>
                        </span>
                      </td>

                      {/* Column 3: Sensory Tag */}
                      <td className="p-4">
                        {m.isRisky ? (
                          <span className="text-xs font-semibold text-rose-500">
                            {m.sensoryTag}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-300">
                            {m.sensoryTag}
                          </span>
                        )}
                      </td>

                      {/* Column 4: Success Rate % */}
                      <td className="p-4">
                        {m.successRate !== null ? (
                          <span className={`text-sm font-bold ${m.successRate > 75 ? "text-emerald-500" : "text-slate-300"}`}>
                            {m.successRate}%
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>

                      {/* Column 5: Enable Checkbox Switch */}
                      <td className="p-4 pr-6">
                        <input 
                          type="checkbox"
                          checked={m.isEnabled}
                          onChange={() => toggleMediaEnabled(m.id)}
                          className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                        />
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SCREEN 2: CHILDREN OVERVIEW & DETAIL DASHBOARD */}
        {mainNav === "children" && (
          <div className="space-y-6 max-w-5xl">
            {/* Active Meltdown Priority Banners */}
            {activeAlerts.length > 0 && (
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
                      onClick={() => setSelectedChildId(alertChild.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow"
                    >
                      Inspect Child State
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!selectedChild ? (
              /* Multi-Child Summary Grid */
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-100">ကလေးများ Overview</h2>
                <div className="grid grid-cols-3 gap-4">
                  {children.map(child => (
                    <div 
                      key={child.id}
                      onClick={() => setSelectedChildId(child.id)}
                      className="p-5 bg-[#1e1e1e] border border-[#2e2e2e] hover:border-blue-500/80 rounded-2xl cursor-pointer transition space-y-3 shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-base border ${child.color}`}>
                            {child.name[0]}
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-100 text-base">{child.name}</h3>
                            <p className="text-xs text-slate-400">Age: {child.age} | Sensitivity: {child.sensitivity}</p>
                          </div>
                        </div>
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
              /* Single Child Detail View */
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg border ${selectedChild.color}`}>
                      {selectedChild.name[0]}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-100">{selectedChild.name}</h2>
                      <p className="text-xs text-slate-400">Age: {selectedChild.age} | Sensitivity: {selectedChild.sensitivity}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedChildId(null)}
                    className="px-3 py-1.5 bg-[#262626] hover:bg-[#333333] border border-[#383838] text-slate-300 text-xs font-semibold rounded-lg"
                  >
                    ← Back to Overview
                  </button>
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

      </main>

      {/* 3. ADD MEDIA MODAL FORM */}
      {isAddMediaOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2e2e2e] rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-[#2e2e2e] pb-3">
              <h2 className="text-base font-bold text-slate-100">Media အသစ်ထည့်သွင်းရန်</h2>
              <button 
                onClick={() => setIsAddMediaOpen(false)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMedia} className="space-y-4">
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

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400">Sensory Tag</label>
                <select 
                  value={newMediaSensoryTag}
                  onChange={(e) => setNewMediaSensoryTag(e.target.value)}
                  className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="တိတ်ဆိတ်">တိတ်ဆိတ် (Soft/Calm)</option>
                  <option value="အသံကျယ်">အသံကျယ် (Loud/High-Tempo)</option>
                  <option value="—">သဘာဝ (Neutral)</option>
                </select>
              </div>

              {/* Personalized Toggle */}
              <div className="flex items-center justify-between p-3 bg-[#222222] border border-[#333333] rounded-xl">
                <div>
                  <span className="text-xs font-semibold text-slate-200">ကလေးသီးသန့် (Personalized)</span>
                  <p className="text-[10px] text-slate-400">သတ်မှတ်ထားသော ကလေးတစ်ဦးတည်းအတွက်သာ</p>
                </div>
                <input 
                  type="checkbox"
                  checked={newMediaIsPersonalized}
                  onChange={(e) => setNewMediaIsPersonalized(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              {newMediaIsPersonalized && (
                <div className="space-y-1.5 animate-fade-in">
                  <label className="text-xs font-medium text-slate-400">သက်ဆိုင်သော ကလေးရွေးချယ်ပါ</label>
                  <select 
                    value={newMediaAssignedChildId}
                    onChange={(e) => setNewMediaAssignedChildId(e.target.value)}
                    className="w-full bg-[#242424] border border-[#333333] rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    {children.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setIsAddMediaOpen(false)}
                  className="flex-1 py-2 bg-[#262626] hover:bg-[#333333] text-slate-300 rounded-xl text-xs font-semibold border border-[#383838]"
                >
                  မလုပ်တော့ပါ
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-2 bg-[#0957d0] hover:bg-blue-600 text-white rounded-xl text-xs font-bold shadow"
                >
                  ထည့်သွင်းမည်
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
