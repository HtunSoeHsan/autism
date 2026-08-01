"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function CaregiverLogin() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const url = isRegister 
      ? "http://localhost:4001/api/auth/register" 
      : "http://localhost:4001/api/auth/login";

    const payload = isRegister 
      ? { email, password, phoneNumber } 
      : { email, password };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("teacher_token", data.token);
        localStorage.setItem("teacher_user", JSON.stringify(data.user));
        router.push("/caregiver-portal");
      } else {
        setError(data.error || "Something went wrong. Please check your credentials.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to connect to the backend server. Please verify it is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      padding: "2rem",
      background: "linear-gradient(135deg, #eef2f7 0%, #dbe9f4 100%)",
      fontFamily: "'Outfit', 'Inter', sans-serif"
    }}>
      <div style={{
        background: "rgba(255, 255, 255, 0.75)",
        backdropFilter: "blur(16px)",
        borderRadius: "28px",
        border: "1px solid rgba(255, 255, 255, 0.6)",
        padding: "3rem 2.5rem",
        boxShadow: "0 12px 40px rgba(31, 38, 135, 0.06)",
        width: "100%",
        maxWidth: "450px",
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem"
      }}>
        <div style={{ textAlign: "center" }}>
          <span style={{ fontSize: "3.5rem" }}>🛡️</span>
          <h1 style={{ fontWeight: 850, fontSize: "1.8rem", color: "var(--accent-color)", margin: "0.5rem 0 0 0" }}>
            Caregiver Portal
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.3rem" }}>
            {isRegister ? "ဆရာ/မ အကောင့်အသစ် ဖန်တီးပါ" : "ဆရာ/မ အကောင့်ဖြင့် ဝင်ရောက်ပါ"}
          </p>
        </div>

        {error && (
          <div style={{
            background: "rgba(231, 76, 60, 0.1)",
            border: "1px solid rgba(231, 76, 60, 0.3)",
            color: "#c0392b",
            padding: "0.75rem 1rem",
            borderRadius: "12px",
            fontSize: "0.85rem",
            fontWeight: "bold",
            textAlign: "center"
          }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "var(--text-main)" }}>Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@school.com"
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "12px",
                border: "1px solid rgba(0,0,0,0.1)",
                background: "rgba(255,255,255,0.8)",
                fontSize: "0.95rem",
                outline: "none"
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "var(--text-main)" }}>Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "12px",
                border: "1px solid rgba(0,0,0,0.1)",
                background: "rgba(255,255,255,0.8)",
                fontSize: "0.95rem",
                outline: "none"
              }}
            />
          </div>

          {isRegister && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "var(--text-main)" }}>Phone Number (Optional)</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+959..."
                style={{
                  padding: "0.75rem 1rem",
                  borderRadius: "12px",
                  border: "1px solid rgba(0,0,0,0.1)",
                  background: "rgba(255,255,255,0.8)",
                  fontSize: "0.95rem",
                  outline: "none"
                }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.85rem",
              borderRadius: "12px",
              border: "none",
              background: "var(--accent-color)",
              color: "white",
              fontWeight: "bold",
              fontSize: "1rem",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 6px 18px rgba(93, 173, 226, 0.25)",
              marginTop: "0.5rem",
              transition: "transform 0.2s ease"
            }}
            onMouseOver={(e) => { if(!loading) e.currentTarget.style.transform = "scale(1.02)"; }}
            onMouseOut={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
          >
            {loading ? "🔄 ခဏစောင့်ပါ..." : (isRegister ? "Register Account" : "Login to Portal")}
          </button>
        </form>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginTop: "0.5rem" }}>
          <button 
            type="button" 
            onClick={() => setIsRegister(!isRegister)} 
            style={{ background: "none", border: "none", color: "var(--accent-color)", cursor: "pointer", fontWeight: "bold" }}
          >
            {isRegister ? "Already have account? Login" : "Create new teacher account"}
          </button>
          <Link href="/" style={{ textDecoration: "none", color: "var(--text-muted)", fontWeight: "bold" }}>
            🏠 Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
