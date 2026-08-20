"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, User, Lock, ArrowRight, ShieldCheck } from "lucide-react";

export default function ChildLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:4001/api/child/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password: password
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.child) {
        localStorage.setItem("active_child_token", data.token);
        localStorage.setItem("active_child_id", data.child.id);
        localStorage.setItem("active_child_name", data.child.name);
        localStorage.setItem("active_child_profile", JSON.stringify(data.child));
        if (data.child.sensoryPreferences) {
          localStorage.setItem("active_child_prefs", JSON.stringify(data.child.sensoryPreferences));
        }
        router.push("/child-dashboard");
      } else {
        setError(data.error || "Username သို့မဟုတ် Password မှားယွင်းနေပါသည်။");
      }
    } catch (err) {
      console.error(err);
      setError("Server သို့ ချိတ်ဆက်၍ မရပါ။ Server ဖွင့်ထားခြင်း ရှိမရှိ စစ်ဆေးပါ။");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] text-slate-100 flex flex-col items-center justify-center p-4 font-sans select-none">
      
      {/* Decorative Top Badge */}
      <div className="mb-6 flex items-center gap-2 px-4 py-2 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-indigo-300 text-xs font-bold shadow-lg animate-pulse">
        <Sparkles className="h-4 w-4 text-amber-300" />
        <span>မင်္ဂလာပါ သူငယ်ချင်း! ✨</span>
      </div>

      <div className="w-full max-w-md bg-[#18182b]/80 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-8 shadow-2xl space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center text-3xl shadow-xl border border-indigo-400/40">
            🐻
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Child Companion Login
          </h1>
          <p className="text-xs text-slate-400">
            ဆရာ/မ သတ်မှတ်ပေးထားသော Username နှင့် Password ဖြင့် ဝင်ရောက်ပါ
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 bg-red-950/90 border border-red-500/50 rounded-2xl text-xs font-bold text-red-200 text-center animate-shake">
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-indigo-400" />
              <span>Username</span>
            </label>
            <input 
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ဥပမာ 'aung123'"
              className="w-full bg-[#111122] border border-indigo-900/60 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Password</span>
            </label>
            <input 
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#111122] border border-indigo-900/60 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl text-sm shadow-xl flex items-center justify-center gap-2 transition transform active:scale-95 disabled:opacity-50"
          >
            {loading ? (
              <span>🔄 ဝင်ရောက်နေသည်...</span>
            ) : (
              <>
                <span>ဝင်ရောက်မည်</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Links */}
        <div className="pt-4 border-t border-indigo-950 flex items-center justify-between text-xs text-slate-400 font-semibold">
          <Link href="/caregiver-portal/login" className="hover:text-indigo-300 transition flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            <span>Caregiver Login</span>
          </Link>
          <Link href="/" className="hover:text-slate-200 transition">
            🏠 Home သို့
          </Link>
        </div>

      </div>

    </div>
  );
}
