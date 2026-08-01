"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ChildProfile {
  id: string;
  name: string;
  age: number;
  sensoryPreferences: {
    avatarType?: "bear" | "robot" | "star";
    colorPreference?: "cool" | "warm" | "peach";
  };
}

export default function SelectProfilePage() {
  const router = useRouter();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [pinRequired, setPinRequired] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    const token = localStorage.getItem("teacher_token");
    
    // Default development fallback
    const fallbackChildren = [
      {
        id: "sample-child-id-123",
        name: "Aung Aung",
        age: 7,
        sensoryPreferences: { avatarType: "bear" as const, colorPreference: "cool" as const }
      }
    ];

    if (!token) {
      setChildren(fallbackChildren);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:4001/api/caregiver/children", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success && data.children.length > 0) {
        setChildren(data.children);
      } else {
        setChildren(fallbackChildren);
      }
    } catch (err) {
      console.error("Fetch children failed, using fallback:", err);
      setChildren(fallbackChildren);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChild = (childId: string) => {
    localStorage.setItem("active_child_id", childId);
    router.push("/child-dashboard");
  };

  const handleExitCheck = (e: React.MouseEvent) => {
    e.preventDefault();
    setPinRequired(true);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === "1234") {
      router.push("/");
    } else {
      setPinError("မှားယွင်းနေပါသည်။ (Default: 1234)");
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "linear-gradient(135deg, #f0f7f4 0%, #e6f0fa 100%)" }}>
        <h2>🔄 အချက်အလက်များ ဆွဲတင်နေသည်...</h2>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #eef5fc 0%, #e3edf7 100%)",
      padding: "2rem",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Outfit', 'Inter', sans-serif"
    }}>
      
      {/* exit button */}
      <div style={{ position: "absolute", top: "2rem", right: "2rem" }}>
        <button 
          onClick={handleExitCheck}
          style={{
            background: "white",
            border: "1px solid rgba(0,0,0,0.1)",
            padding: "0.6rem 1.2rem",
            borderRadius: "15px",
            fontWeight: "bold",
            cursor: "pointer",
            boxShadow: "0 4px 10px rgba(0,0,0,0.03)"
          }}
        >
          🛡️ Exit to Home
        </button>
      </div>

      <div style={{ textAlign: "center", marginBottom: "3rem" }}>
        <h1 style={{ fontWeight: 900, fontSize: "2.5rem", color: "var(--accent-color)" }}>
          မင်္ဂလာပါ သူငယ်ချင်း ✨
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "1.2rem", marginTop: "0.5rem" }}>
          ဆော့ကစားမည့် သူငယ်ချင်း ပုံလေးကို ရွေးချယ်ပေးပါနော်။
        </p>
      </div>

      {/* selection bubbles */}
      <div style={{
        display: "flex",
        gap: "3rem",
        justifyContent: "center",
        flexWrap: "wrap",
        maxWidth: "900px"
      }}>
        {children.map(c => {
          const avatar = c.sensoryPreferences?.avatarType === "bear" ? "🐻" :
                         c.sensoryPreferences?.avatarType === "robot" ? "🤖" : "🌟";
          
          return (
            <div
              key={c.id}
              onClick={() => handleSelectChild(c.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1rem",
                cursor: "pointer",
                transition: "transform 0.3s ease"
              }}
              onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.08)"}
              onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
            >
              <div style={{
                width: "150px",
                height: "150px",
                borderRadius: "50%",
                background: "rgba(255,255,255,0.85)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "4.5rem",
                boxShadow: "0 10px 30px rgba(93, 173, 226, 0.15)",
                border: "4px solid white"
              }}>
                {avatar}
              </div>
              <h3 style={{ margin: 0, fontWeight: 800, color: "var(--text-main)", fontSize: "1.3rem" }}>
                {c.name}
              </h3>
              <span style={{
                background: "rgba(93,173,226,0.1)",
                color: "var(--accent-color)",
                padding: "0.2rem 0.8rem",
                borderRadius: "10px",
                fontSize: "0.85rem",
                fontWeight: "bold"
              }}>
                အသက် - {c.age} နှစ်
              </span>
            </div>
          );
        })}
      </div>

      {/* Caregiver exit PIN Overlay */}
      {pinRequired && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          backdropFilter: "blur(5px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000
        }}>
          <div style={{
            background: "white",
            padding: "2rem 2.5rem",
            borderRadius: "24px",
            width: "350px",
            boxShadow: "0 15px 35px rgba(0,0,0,0.15)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            gap: "1.2rem"
          }}>
            <h3 style={{ margin: 0, fontWeight: 800 }}>🔑 Caregiver Verification</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
              ဆရာမများသာ ဝင်ရောက်နိုင်ရန် PIN နံပါတ် ရိုက်ထည့်ပေးပါရန် (Default: 1234)
            </p>

            {pinError && (
              <div style={{ color: "#c0392b", fontSize: "0.8rem", fontWeight: "bold" }}>{pinError}</div>
            )}

            <form onSubmit={handlePinSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <input
                type="password"
                required
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError("");
                }}
                placeholder="••••"
                style={{
                  padding: "0.75rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(0,0,0,0.1)",
                  fontSize: "1.5rem",
                  textAlign: "center",
                  outline: "none",
                  letterSpacing: "0.5rem"
                }}
              />
              <div style={{ display: "flex", gap: "1rem" }}>
                <button
                  type="button"
                  onClick={() => {
                    setPinRequired(false);
                    setPinInput("");
                    setPinError("");
                  }}
                  style={{
                    flex: 1,
                    padding: "0.6rem",
                    borderRadius: "10px",
                    border: "1px solid rgba(0,0,0,0.1)",
                    background: "none",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: "0.6rem",
                    borderRadius: "10px",
                    border: "none",
                    background: "var(--accent-color)",
                    color: "white",
                    fontWeight: "bold",
                    cursor: "pointer"
                  }}
                >
                  Verify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
