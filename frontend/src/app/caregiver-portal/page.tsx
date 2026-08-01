"use client";

import React, { useState } from "react";
import { 
  Users, AlertTriangle, Activity, Volume2, ShieldAlert, 
  BarChart3, FileText, Heart, Plus, Sparkles, Filter, CheckCircle2, XCircle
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
  sensoryTags: string[];
  isPersonalized: boolean;
  assignedChildId: string | null;
  assignedChildName?: string;
  successRate: number; // percentage e.g. 85
  isEnabled: boolean;
}

const INITIAL_CHILDREN: ChildProfile[] = [
  {
    id: "c1",
    name: "Hnin Hnin",
    age: 6,
    color: "bg-red-500 text-red-100 border-red-400",
    anxietyIndex: 0.82,
    emotion: "Angry / Anxious",
    hasActiveAlert: true,
    alertMessage: "Meltdown Alert: High distress for 5+ mins during study routine",
    sensitivity: "High"
  },
  {
    id: "c2",
    name: "Kaung Kaung",
    age: 8,
    color: "bg-blue-500 text-blue-100 border-blue-400",
    anxietyIndex: 0.25,
    emotion: "Happy",
    hasActiveAlert: false,
    sensitivity: "Medium"
  },
  {
    id: "c3",
    name: "Su Su",
    age: 5,
    color: "bg-purple-500 text-purple-100 border-purple-400",
    anxietyIndex: 0.40,
    emotion: "Neutral",
    hasActiveAlert: false,
    sensitivity: "Low"
  }
];

const INITIAL_MEDIA: MediaItem[] = [
  {
    id: "m1",
    title: "Interactive Breathing Bubble",
    modality: "breathing",
    sensoryTags: ["soft", "guided"],
    isPersonalized: false,
    assignedChildId: null,
    assignedChildName: "အားလုံး (Shared)",
    successRate: 88,
    isEnabled: true
  },
  {
    id: "m2",
    title: "Soft Rain & Nature Soundscape",
    modality: "rain_sounds",
    sensoryTags: ["auditory_calm", "soft"],
    isPersonalized: false,
    assignedChildId: null,
    assignedChildName: "အားလုံး (Shared)",
    successRate: 75,
    isEnabled: true
  },
  {
    id: "m3",
    title: "Mom's Soothing Voice Note",
    modality: "family_media",
    sensoryTags: ["personalized", "soft_voice"],
    isPersonalized: true,
    assignedChildId: "c1",
    assignedChildName: "Hnin Hnin",
    successRate: 92,
    isEnabled: true
  },
  {
    id: "m4",
    title: "High Tempo Rock Drums",
    modality: "lofi_music",
    sensoryTags: ["loud", "fast_tempo"],
    isPersonalized: false,
    assignedChildId: null,
    assignedChildName: "အားလုံး (Shared)",
    successRate: 15,
    isEnabled: false // Default disabled due to risky tag
  }
];

export default function CaregiverPortal() {
  const [children, setChildren] = useState<ChildProfile[]>(INITIAL_CHILDREN);
  const [mediaList, setMediaList] = useState<MediaItem[]>(INITIAL_MEDIA);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "trend" | "logs">("overview");
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>("ALL");
  const [mainNav, setMainNav] = useState<"overview" | "media" | "burnout">("overview");

  const activeAlerts = children.filter(c => c.hasActiveAlert);
  const selectedChild = children.find(c => c.id === selectedChildId);

  const toggleMediaEnabled = (id: string) => {
    setMediaList(prev => prev.map(m => m.id === id ? { ...m, isEnabled: !m.isEnabled } : m));
  };

  const filteredMedia = mediaList.filter(m => {
    if (selectedChildFilter === "ALL") return true;
    return !m.assignedChildId || m.assignedChildId === selectedChildFilter;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="h-16 bg-slate-900/80 border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-xl">
            <ShieldAlert className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-white">Caregiver Portal</h1>
            <p className="text-xs text-slate-400">Multi-Child Monitoring & Management Dashboard</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <button 
            onClick={() => { setMainNav("overview"); setSelectedChildId(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${mainNav === "overview" && !selectedChildId ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            Overview & Children
          </button>
          <button 
            onClick={() => setMainNav("media")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${mainNav === "media" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            Media Management
          </button>
          <button 
            onClick={() => setMainNav("burnout")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${mainNav === "burnout" ? "bg-rose-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            မိဘများအတွက် (Burnout Support)
          </button>
        </nav>
      </header>

      {/* Main Content Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Child List */}
        <aside className="w-64 bg-slate-900/60 border-r border-slate-800 p-4 flex flex-col gap-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Children Profiles</h2>
          {children.map(child => (
            <button
              key={child.id}
              onClick={() => { setSelectedChildId(child.id); setMainNav("overview"); }}
              className={`p-3 rounded-xl flex items-center justify-between border transition text-left ${selectedChildId === child.id ? "bg-indigo-950/60 border-indigo-500" : "bg-slate-900 border-slate-800 hover:bg-slate-800/80"}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border ${child.color}`}>
                  {child.name[0]}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{child.name}</h3>
                  <p className="text-xs text-slate-400">Anxiety: {(child.anxietyIndex * 100).toFixed(0)}%</p>
                </div>
              </div>
              {child.hasActiveAlert && (
                <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" title="Active Meltdown Alert" />
              )}
            </button>
          ))}
        </aside>

        {/* Center Main View */}
        <main className="flex-1 p-6 overflow-y-auto">
          {mainNav === "media" ? (
            /* GLOBAL MEDIA MANAGEMENT SCREEN */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">Global Media Catalog Management</h2>
                  <p className="text-xs text-slate-400">Account-level catalog with per-child safety toggles and Thompson Sampling success tracking</p>
                </div>
                <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2">
                  <Plus className="h-4 w-4" /> Add Media File/Link
                </button>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
                <Filter className="h-4 w-4 text-slate-400 ml-2" />
                <span className="text-xs text-slate-400 mr-2">Filter View:</span>
                <button
                  onClick={() => setSelectedChildFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${selectedChildFilter === "ALL" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}
                >
                  အားလုံး (Shared Overview)
                </button>
                {children.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedChildFilter(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${selectedChildFilter === c.id ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* Media Catalog Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/60 text-slate-400 text-xs font-bold border-b border-slate-800">
                      <th className="p-4">Media Title</th>
                      <th className="p-4">Assigned Target</th>
                      <th className="p-4">Sensory Tags</th>
                      <th className="p-4">Success Rate %</th>
                      <th className="p-4">Status & Enable Toggle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {filteredMedia.map(m => (
                      <tr key={m.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-4 font-semibold text-white">{m.title}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${m.isPersonalized ? "bg-purple-950/80 border-purple-500 text-purple-200" : "bg-slate-800 border-slate-700 text-slate-300"}`}>
                            {m.assignedChildName}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-1 flex-wrap">
                            {m.sensoryTags.map(tag => (
                              <span key={tag} className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-emerald-400">{m.successRate}%</td>
                        <td className="p-4">
                          <button
                            onClick={() => toggleMediaEnabled(m.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${m.isEnabled ? "bg-emerald-950 border border-emerald-500 text-emerald-300" : "bg-slate-800 border border-slate-700 text-slate-500"}`}
                          >
                            {m.isEnabled ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <XCircle className="h-3.5 w-3.5 text-slate-500" />}
                            {m.isEnabled ? "Enabled" : "Disabled"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : mainNav === "burnout" ? (
            /* CAREGIVER BURNOUT SUPPORT SCREEN */
            <div className="max-w-3xl space-y-6">
              <div className="p-6 bg-gradient-to-r from-rose-950/80 to-purple-950/80 border border-rose-800/60 rounded-3xl space-y-3">
                <div className="flex items-center gap-3 text-rose-300">
                  <Heart className="h-6 w-6 fill-current" />
                  <h2 className="text-xl font-bold">မိဘများနှင့် အုပ်ထိန်းသူများအတွက် စာနာစကား</h2>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  ကလေးငယ်များကို တစ်ပြိုင်နက် မမောနိုင်မပန်းနိုင် စောင့်ရှောက်ပေးနေရသော မိဘများ၏ ကြိုးစားအားထုတ်မှုကို အပြည့်အဝ အသိအမှတ်ပြုပါသည်။ မိမိကိုယ်ကို စိတ်အပန်းဖြေချိန် ပေးရန်လည်း အလွန်အရေးကြီးပါသည်။
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                  <Volume2 className="h-5 w-5 text-indigo-400" />
                  <h3 className="font-bold text-white text-sm">စိတ်အပန်းပြေ တေးဂီတ (Guided Relaxation)</h3>
                  <p className="text-xs text-slate-400">မိမိအတွက် ၅ မိနစ်စာ ညင်သာသော ဇာတ်ကြောင်းနှင့် စိတ်ငြိမ်းအေးတေးဂီတ ဖွင့်စက်</p>
                  <button className="mt-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold">ဖွင့်မည်</button>
                </div>
                <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                  <Sparkles className="h-5 w-5 text-purple-400" />
                  <h3 className="font-bold text-white text-sm">အသက်ရှူလေ့ကျင့်ခန်း (Caregiver Breathing)</h3>
                  <p className="text-xs text-slate-400">မိဘများအတွက် စိတ်ဖိစီးမှု လျှော့ချရေး 4-7-8 Breathing Technique</p>
                  <button className="mt-2 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold">စတင်မည်</button>
                </div>
              </div>
            </div>
          ) : (
            /* OVERVIEW & CHILD DETAIL SCREEN */
            <div className="space-y-6">
              {/* Stacked Priority Meltdown Banners */}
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
                  <h2 className="text-lg font-bold text-white">Children Overview</h2>
                  <div className="grid grid-cols-3 gap-4">
                    {children.map(child => (
                      <div 
                        key={child.id}
                        onClick={() => setSelectedChildId(child.id)}
                        className="p-5 bg-slate-900 border border-slate-800 hover:border-indigo-500/80 rounded-2xl cursor-pointer transition space-y-3 shadow-md"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-base border ${child.color}`}>
                              {child.name[0]}
                            </div>
                            <div>
                              <h3 className="font-bold text-white text-base">{child.name}</h3>
                              <p className="text-xs text-slate-400">Age: {child.age} | Sensitivity: {child.sensitivity}</p>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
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
                        <h2 className="text-2xl font-bold text-white">{selectedChild.name}</h2>
                        <p className="text-xs text-slate-400">Age: {selectedChild.age} | Sensitivity: {selectedChild.sensitivity}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSelectedChildId(null)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                    >
                      ← Back to Overview
                    </button>
                  </div>

                  {/* Child Detail Tab Header */}
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                    <button 
                      onClick={() => setActiveTab("overview")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "overview" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <Activity className="h-4 w-4" /> Overview & Live Status
                    </button>
                    <button 
                      onClick={() => setActiveTab("trend")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "trend" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <BarChart3 className="h-4 w-4" /> 7-Day Stress Trends
                    </button>
                    <button 
                      onClick={() => setActiveTab("logs")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === "logs" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}
                    >
                      <FileText className="h-4 w-4" /> Speech & Drawing Logs
                    </button>
                  </div>

                  {/* Tab Body */}
                  {activeTab === "overview" && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Current Emotion</span>
                        <p className="text-xl font-bold text-white">{selectedChild.emotion}</p>
                      </div>
                      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                        <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Anxiety Score</span>
                        <p className={`text-xl font-bold ${selectedChild.anxietyIndex > 0.6 ? "text-red-400" : "text-emerald-400"}`}>
                          {(selectedChild.anxietyIndex * 100).toFixed(0)}%
                        </p>
                      </div>
                    </div>
                  )}

                  {activeTab === "trend" && (
                    <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                      <h3 className="font-bold text-white text-sm">24-Hour Anxiety Level Progression</h3>
                      <div className="h-40 bg-slate-950 rounded-xl p-4 flex items-end justify-between border border-slate-800">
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
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                        <span className="text-xs font-bold text-indigo-400">Speech Audio Transcript (10:15 AM)</span>
                        <p className="text-sm text-slate-200">"ကြောက်တယ် မေမေ။ အသံကျယ်လွန်းတယ်။"</p>
                      </div>
                      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                        <span className="text-xs font-bold text-indigo-400">Air Drawing Vision OCR (10:12 AM)</span>
                        <p className="text-sm text-slate-200">Detected: "Myanmar Word Mingalabar" | Tremor Score: 0.12</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

