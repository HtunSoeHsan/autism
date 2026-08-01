"use client";

import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { 
  Smile, Mic, Edit3, Calendar, Settings, Send, 
  Check, Volume2, Square, Droplet, Trash2, MicOff, Camera, Video, Sparkles
} from "lucide-react";

// Dynamically load 3D Avatar Canvas (No SSR)
const AvatarCanvas = dynamic(() => import("../../components/AvatarCanvas"), {
  ssr: false,
});

interface TaskItem {
  id: string;
  title: string;
  isCompleted: boolean;
}

const AudioWaveVisualizer = ({ isListening }: { isListening: boolean }) => {
  if (!isListening) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 h-12 my-2">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
        <div
          key={bar}
          className="w-1.5 bg-blue-500 rounded-full animate-bounce"
          style={{
            height: `${Math.floor(Math.random() * 28) + 12}px`,
            animationDelay: `${bar * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
};

export default function ChildDashboardPage() {
  const [activeNav, setActiveNav] = useState<"companion" | "voice" | "drawing" | "routine">("companion");
  const [inputText, setInputText] = useState("");
  const [activeAnimation, setActiveAnimation] = useState<string | null>(null);
  const [volume, setVolume] = useState(70);

  // Voice Recognition states
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("ပြောရန် မိုက်ခရိုဖုန်းကို နှိပ်ပါ");
  const recognitionRef = useRef<any>(null);

  // Local MediaPipe Air Finger Tracking & Camera states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevPointRef = useRef<{ x: number; y: number } | null>(null);

  const [webcamActive, setWebcamActive] = useState(false);
  const [fingerPos, setFingerPos] = useState<{ x: number; y: number; isPenDown: boolean } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState("#3b82f6");
  const [drawingStatus, setDrawingStatus] = useState("");

  // Meltdown De-escalation Mode state
  const [isMeltdown, setIsMeltdown] = useState(false);
  const [breathingText, setBreathingText] = useState("ပူပေါင်းအတူ ရှူသွင်း...");

  const [emotionState, setEmotionState] = useState<{ label: string; icon: string }>({
    label: "ပျော်ရွှင်နေသည်",
    icon: "😊"
  });

  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: "t1", title: "သွားတိုက်ခြင်း", isCompleted: true },
    { id: "t2", title: "မနက်စာစားခြင်း", isCompleted: false },
    { id: "t3", title: "အိတ်ထုတ်ခြင်း", isCompleted: false },
  ]);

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

        rec.onerror = () => {
          setIsListening(false);
          setVoiceStatus("အသံမကြားရပါ။ နောက်တစ်ကြိမ် ပြန်နှိပ်ပါ");
        };

        rec.onend = () => {
          setIsListening(false);
          setVoiceStatus("ပြောရန် မိုက်ခရိုဖုန်းကို နှိပ်ပါ");
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  // Sync canvas width/height to bounding client rect for 100% exact pointer alignment
  useEffect(() => {
    if (activeNav === "drawing" && canvasRef.current) {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    }
  }, [activeNav]);

  // 100% Offline Local MediaPipe Hands Setup with Smart Pen-Up / Pen-Down Gestures
  useEffect(() => {
    let stream: MediaStream | null = null;
    let frameId: number | null = null;
    let handsInstance: any = null;

    if (activeNav === "drawing") {
      const initMediaPipeAirDrawing = async () => {
        // Load local /mediapipe/hands/hands.js script if not present
        if (!(window as any).Hands) {
          await new Promise<void>((resolve) => {
            const script = document.createElement("script");
            script.src = "/mediapipe/hands/hands.js";
            script.onload = () => resolve();
            document.body.appendChild(script);
          });
        }

        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setWebcamActive(true);
          }

          if ((window as any).Hands) {
            handsInstance = new (window as any).Hands({
              locateFile: (file: string) => `/mediapipe/hands/${file}`,
            });

            handsInstance.setOptions({
              maxNumHands: 1,
              modelComplexity: 1,
              minDetectionConfidence: 0.5,
              minTrackingConfidence: 0.5,
            });

            handsInstance.onResults((results: any) => {
              if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
                const landmarks = results.multiHandLandmarks[0];
                const indexTip = landmarks[8];   // Index Tip
                const indexPip = landmarks[6];   // Index PIP
                const middleTip = landmarks[12]; // Middle Tip
                const middlePip = landmarks[10]; // Middle PIP
                const thumbTip = landmarks[4];   // Thumb Tip

                const canvas = canvasRef.current;
                if (!canvas) return;

                // Mirrored X coordinates
                const x = (1 - indexTip.x) * canvas.width;
                const y = indexTip.y * canvas.height;

                // SMART PEN GESTURE DETECTION:
                // 1) Pointing Index Finger alone (Index Extended & Middle Curled) OR
                // 2) Index & Thumb Pinch (distance < 0.08)
                const isIndexExtended = indexTip.y < indexPip.y;
                const isMiddleCurled = middleTip.y > middlePip.y;
                const pinchDist = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);

                const isPenDown = (isIndexExtended && isMiddleCurled) || pinchDist < 0.08;

                setFingerPos({ x, y, isPenDown });

                const ctx = canvas.getContext("2d");
                if (ctx) {
                  if (isPenDown) {
                    if (prevPointRef.current) {
                      ctx.strokeStyle = penColor;
                      ctx.lineWidth = 8;
                      ctx.lineCap = "round";
                      ctx.lineJoin = "round";
                      ctx.beginPath();
                      ctx.moveTo(prevPointRef.current.x, prevPointRef.current.y);
                      ctx.lineTo(x, y);
                      ctx.stroke();
                    }
                    prevPointRef.current = { x, y };
                  } else {
                    // PEN UP: Lift pen, pause drawing, move cursor freely!
                    prevPointRef.current = null;
                  }
                }
              } else {
                setFingerPos(null);
                prevPointRef.current = null;
              }
            });

            const processVideoFrame = async () => {
              if (videoRef.current && videoRef.current.readyState >= 2 && handsInstance) {
                try {
                  await handsInstance.send({ image: videoRef.current });
                } catch (e) {
                  // ignore frame drop
                }
              }
              frameId = requestAnimationFrame(processVideoFrame);
            };

            processVideoFrame();
          }
        } catch (err) {
          console.warn("Local MediaPipe Air Tracking initialization error:", err);
          setWebcamActive(false);
        }
      };

      initMediaPipeAirDrawing();
    } else {
      setWebcamActive(false);
    }

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      if (handsInstance) {
        try { handsInstance.close(); } catch (e) {}
      }
    };
  }, [activeNav, penColor]);

  const toggleVoiceListen = () => {
    if (!recognitionRef.current) {
      alert("မိုက်ခရိုဖုန်းစနစ်ကို ဤ Browser တွင် မပံ့ပိုးသေးပါ။ စာရိုက်၍ စမ်းသပ်နိုင်ပါသည်။");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Speech recognition restart:", err);
      }
    }
  };

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, isCompleted: !t.isCompleted } : t));
  };

  // Helper to get exact canvas scaled coordinates for mouse/touch
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ("touches" in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ("clientX" in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Exact scale factor matching internal canvas resolution vs displayed size
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  // Mouse & Touch Drawing Handlers (100% Exact Pointer Alignment)
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    prevPointRef.current = null;
    setDrawingStatus("");
  };

  // AI Vision Analysis of Air Drawing Frame with High-Contrast Offscreen Canvas Composite
  const analyzeAirDrawing = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDrawingStatus("🔍 ရေးဆွဲထားသော စာလုံးကို AI စစ်ဆေးနေပါသည်...");

    try {
      const offscreenCanvas = document.createElement("canvas");
      offscreenCanvas.width = canvas.width;
      offscreenCanvas.height = canvas.height;
      const offCtx = offscreenCanvas.getContext("2d");

      if (offCtx) {
        offCtx.fillStyle = "#040d21";
        offCtx.fillRect(0, 0, offscreenCanvas.width, offscreenCanvas.height);
        offCtx.drawImage(canvas, 0, 0);
      }

      const base64Image = offscreenCanvas.toDataURL("image/png");
      const res = await fetch("http://localhost:8005/api/analyze-drawing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: base64Image })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Server error");
      }

      const data = await res.json();

      if (data.feedback) {
        setDrawingStatus(`✨ AI: "${data.feedback}"`);
        setActiveAnimation("happy_dance");
      } else {
        setDrawingStatus("✨ စာလုံးကို အောင်မြင်စွာ မှတ်မိပါသည်!");
        setActiveAnimation("happy_dance");
      }
    } catch (err: any) {
      console.error("AI Air Drawing Analysis Error:", err);
      setDrawingStatus(`❌ Error: ${err.message || "စစ်ဆေး၍ မရပါ"}`);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    const userText = inputText.trim();
    setInputText("");

    if (userText.includes("သေ") || userText.includes("စိတ်တို") || userText.includes("မကြိုက်ဘူး")) {
      setIsMeltdown(true);
      setActiveAnimation("breathing");
      return;
    }

    try {
      const res = await fetch("http://localhost:8005/api/classify-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText })
      });
      const data = await res.json();
      
      if (data.type === "SPECIAL_ACTION" && data.animation_clip) {
        setActiveAnimation(data.animation_clip);
      }
    } catch (err) {
      console.warn("FastAPI intent classification error:", err);
      if (userText.includes("ပျော်") || userText.includes("dance")) {
        setActiveAnimation("happy_dance");
      } else if (userText.includes("အသက်ရှူ") || userText.includes("breathe")) {
        setIsMeltdown(true);
        setActiveAnimation("breathing");
      }
    }
  };

  return (
    <div className="h-screen w-screen bg-[#181818] text-slate-100 flex overflow-hidden font-sans select-none relative">
      
      {/* 1. LEFT VERTICAL ICON SIDEBAR */}
      <aside className={`w-20 bg-[#121212] border-r border-[#262626] flex flex-col items-center justify-between py-6 z-20 transition-all duration-700 ${
        isMeltdown ? "opacity-25 pointer-events-none filter blur-[1px]" : "opacity-100"
      }`}>
        <div className="flex flex-col items-center gap-6 w-full">
          {/* Avatar Icon */}
          <button 
            onClick={() => setActiveNav("companion")}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              activeNav === "companion" ? "bg-[#0957d0] text-white shadow-lg scale-105" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Smile className="h-6 w-6" />
          </button>

          {/* Voice Chat Button */}
          <button 
            onClick={() => setActiveNav("voice")}
            className={`flex flex-col items-center gap-1 text-[11px] font-medium transition ${
              activeNav === "voice" ? "text-blue-400 font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className={`p-2.5 rounded-2xl ${activeNav === "voice" ? "bg-blue-950/80 border border-blue-600/50" : ""}`}>
              <Mic className="h-5 w-5" />
            </div>
            <span>စကားပြော</span>
          </button>

          {/* Air Drawing Button */}
          <button 
            onClick={() => setActiveNav("drawing")}
            className={`flex flex-col items-center gap-1 text-[11px] font-medium transition ${
              activeNav === "drawing" ? "text-blue-400 font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className={`p-2.5 rounded-2xl ${activeNav === "drawing" ? "bg-blue-950/80 border border-blue-600/50" : ""}`}>
              <Edit3 className="h-5 w-5" />
            </div>
            <span>ပုံဆွဲ</span>
          </button>

          {/* Routine Task Button */}
          <button 
            onClick={() => setActiveNav("routine")}
            className={`flex flex-col items-center gap-1 text-[11px] font-medium transition ${
              activeNav === "routine" ? "text-blue-400 font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className={`p-2.5 rounded-2xl ${activeNav === "routine" ? "bg-blue-950/80 border border-blue-600/50" : ""}`}>
              <Calendar className="h-5 w-5" />
            </div>
            <span>အလုပ်</span>
          </button>
        </div>

        {/* Bottom Settings Icon */}
        <button 
          onClick={() => setIsMeltdown(!isMeltdown)}
          title="Toggle Meltdown De-escalation Mode"
          className="text-slate-500 hover:text-slate-300 p-2 rounded-xl transition"
        >
          <Settings className="h-5 w-5" />
        </button>
      </aside>

      {/* 2. CENTER MAIN WORKSPACE */}
      <main className="flex-1 bg-[#1e1e1e] flex flex-col p-6 overflow-hidden relative">
        
        {/* NORMAL MODE CENTER VIEW */}
        {!isMeltdown && (
          <>
            {/* Top Header Bar */}
            <header className="flex items-center justify-between mb-4">
              <h1 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                {activeNav === "voice" && "🎤 Voice Chat Mode (မြန်မာစကားပြော)"}
                {activeNav === "drawing" && (
                  <>
                    <Sparkles className="h-5 w-5 text-[#5094ec]" />
                    <span>AI Air Drawing (လက်ညှိုး ၁ ချောင်းထောင်၍ စာဆွဲပါ။ လက်ဝါးဖြန့်ပါက စာလုံးခြားပါမည်)</span>
                  </>
                )}
                {activeNav === "routine" && "📅 Routine Schedule (နေ့စဉ် အလေ့အကျင့်များ)"}
                {activeNav === "companion" && "Hnin ရဲ့ Companion"}
              </h1>
              
              {/* Emotion Pill Badge */}
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#262626] border border-[#333333] text-xs font-semibold text-slate-300">
                <span>{emotionState.icon}</span>
                <span>{emotionState.label}</span>
              </div>
            </header>

            {/* 3D Viewport Card Container */}
            <div className="flex-1 bg-[#03132e] border border-[#0d2752] rounded-3xl overflow-hidden relative shadow-2xl flex items-center justify-center">
              
              {/* 3D Avatar */}
              <AvatarCanvas 
                activeAnimation={activeAnimation}
                onAnimationComplete={() => setActiveAnimation(null)}
              />

              {/* OVERLAY MODE 1: VOICE CHAT OVERLAY */}
              {activeNav === "voice" && (
                <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm z-20 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                  <div className="bg-[#181818] border border-[#2e2e2e] rounded-3xl p-8 max-w-sm w-full flex flex-col items-center gap-4 shadow-2xl">
                    <button 
                      onClick={toggleVoiceListen}
                      className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isListening 
                          ? "bg-red-500 text-white animate-pulse shadow-lg scale-110" 
                          : "bg-[#0957d0] text-white hover:bg-blue-600 shadow-md"
                      }`}
                    >
                      {isListening ? <Mic className="h-10 w-10" /> : <MicOff className="h-10 w-10" />}
                    </button>

                    <AudioWaveVisualizer isListening={isListening} />

                    <p className="text-sm font-semibold text-slate-300">
                      {voiceStatus}
                    </p>

                    {inputText && (
                      <div className="p-3 bg-[#222222] border border-[#333333] rounded-xl text-xs text-blue-300 font-mono w-full">
                        "{inputText}"
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* OVERLAY MODE 2: LOCAL MEDIAPIPE HANDS AIR FINGER-TRACKING OVERLAY */}
              {activeNav === "drawing" && (
                <div className="absolute inset-0 bg-slate-950/40 z-20 flex flex-col items-center justify-between p-4 pointer-events-auto">
                  
                  {/* Mirrored Webcam Feed for Realtime Hand Detection */}
                  <video 
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-30 z-0 rounded-2xl pointer-events-none"
                  />

                  {/* Air Drawing Canvas */}
                  <canvas 
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-full border-2 border-dashed border-blue-400/60 rounded-2xl cursor-crosshair z-10 bg-transparent"
                  />

                  {/* Realtime Finger Cursor Indicator (Blue when Drawing, Green when Hovering) */}
                  {fingerPos && (
                    <div 
                      className={`absolute w-8 h-8 rounded-full border-2 pointer-events-none z-20 transform -translate-x-1/2 -translate-y-1/2 transition-all duration-75 ${
                        fingerPos.isPenDown 
                          ? "border-white bg-blue-500/90 shadow-[0_0_25px_#3b82f6] animate-ping" 
                          : "border-emerald-400 bg-emerald-500/40 shadow-[0_0_15px_#10b981]"
                      }`}
                      style={{ left: `${fingerPos.x}px`, top: `${fingerPos.y}px` }}
                    />
                  )}

                  {/* Control Bar */}
                  <div className="absolute bottom-6 flex items-center gap-3 bg-[#181818]/90 border border-[#2e2e2e] backdrop-blur-md px-5 py-2.5 rounded-full shadow-2xl z-30">
                    <span className="text-xs font-semibold text-slate-400">အရောင်:</span>
                    {["#3b82f6", "#10b981", "#ec4899", "#f59e0b", "#ffffff"].map(c => (
                      <button 
                        key={c}
                        onClick={() => setPenColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition ${penColor === c ? "scale-125 border-white" : "border-transparent"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}

                    <div className="w-px h-5 bg-slate-700 mx-1" />

                    <button 
                      onClick={clearCanvas}
                      className="p-2 text-slate-400 hover:text-red-400 transition"
                      title="Clear Canvas"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                    <button 
                      onClick={analyzeAirDrawing}
                      className="px-4 py-1.5 bg-[#0957d0] hover:bg-blue-600 text-white rounded-full text-xs font-bold shadow transition flex items-center gap-1.5"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>AI စာလုံးစစ်မည်</span>
                    </button>
                  </div>

                  {drawingStatus && (
                    <div className="absolute top-6 bg-[#181818]/90 border border-[#2e2e2e] px-4 py-2 rounded-full text-xs font-medium text-emerald-400 z-30 shadow max-w-md text-center">
                      {drawingStatus}
                    </div>
                  )}
                </div>
              )}

              {/* OVERLAY MODE 3: ROUTINE SCHEDULE OVERLAY */}
              {activeNav === "routine" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center p-6 animate-fade-in">
                  <div className="bg-[#181818] border border-[#2e2e2e] rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h2 className="text-sm font-bold text-slate-200">နေ့စဉ် အလေ့အကျင့် ဇယား</h2>
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-900">
                        1/3 ပြီးစီး (33%)
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {tasks.map(t => (
                        <div key={t.id} onClick={() => toggleTask(t.id)} className="p-3 bg-[#222222] border border-[#333333] rounded-xl flex items-center justify-between cursor-pointer hover:border-slate-700">
                          <span className={`text-xs font-semibold ${t.isCompleted ? "line-through text-emerald-400" : "text-slate-200"}`}>
                            {t.title}
                          </span>
                          {t.isCompleted ? <Check className="h-4 w-4 text-emerald-400" /> : <Square className="h-4 w-4 text-slate-500" />}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Text Input Box */}
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1 bg-[#262626] border border-[#333333] rounded-xl px-4 py-2.5 flex items-center">
                <input 
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="ဒီမှာ ရိုက်ထည့်ပါ... ဥပမာ 'ပျော်တယ်'"
                  className="w-full bg-transparent text-sm text-slate-200 placeholder-slate-500 focus:outline-none"
                />
              </div>

              <button 
                onClick={handleSend}
                className="p-3 bg-[#262626] hover:bg-[#333333] border border-[#333333] text-slate-200 rounded-xl transition shadow"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </>
        )}

        {/* MELTDOWN TAKEOVER VIEW */}
        {isMeltdown && (
          <div className="flex-1 bg-[#041a3d] border border-[#0c2f66] rounded-3xl p-8 flex flex-col justify-between items-center relative shadow-2xl animate-fade-in transition-all duration-700">
            <div className="w-full flex justify-end">
              <span className="text-sm font-medium text-[#85a5d1] tracking-wide">
                ငြိမ်ငြိမ်လေး ခေတ္တခဏ နေကြမယ်
              </span>
            </div>

            <div className="flex flex-col items-center gap-8 my-auto">
              <div className="relative w-56 h-56 rounded-full bg-[#0b2144] border-2 border-[#183f7a] flex items-center justify-center shadow-2xl animate-pulse">
                <div className="w-40 h-40 rounded-full bg-[#19273a] flex items-center justify-center border border-[#273a54]">
                  <div className="w-24 h-24 rounded-full bg-[#1e1e1e] flex items-center justify-center shadow-inner border border-[#333333]">
                    <Droplet className="h-10 w-10 text-[#5094ec] fill-[#5094ec]/20" />
                  </div>
                </div>
              </div>

              <p className="text-base font-semibold text-slate-200 tracking-wide">
                {breathingText}
              </p>
            </div>

            <div className="flex items-center gap-4 mb-2">
              <button 
                onClick={() => setBreathingText(prev => prev.includes("ရှူသွင်း") ? "ဖြည်းဖြည်း သက်ပြင်းချ..." : "ပူပေါင်းအတူ ရှူသွင်း...")}
                className="bg-[#1c1c1c] hover:bg-[#282828] border border-[#383838] text-slate-200 text-sm font-semibold px-6 py-2.5 rounded-xl shadow transition"
              >
                ဆက်လုပ်မယ်
              </button>

              <button 
                onClick={() => setIsMeltdown(false)}
                className="bg-[#1c1c1c] hover:bg-[#282828] border border-[#383838] text-slate-200 text-sm font-semibold px-6 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
              >
                <Check className="h-4 w-4 text-slate-300" />
                <span>ပြီးပြီ</span>
              </button>
            </div>
          </div>
        )}

      </main>

      {/* 3. RIGHT SIDEBAR PANEL */}
      <aside className={`w-80 bg-[#161616] border-l border-[#262626] p-6 flex flex-col justify-between overflow-y-auto transition-all duration-700 ${
        isMeltdown ? "opacity-25 pointer-events-none filter blur-[1px]" : "opacity-100"
      }`}>
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-300 tracking-wide">ယနေ့ အလုပ်များ</h2>

          <div className="space-y-3">
            {tasks.map(task => (
              <div 
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`p-3.5 rounded-xl border flex items-center gap-3 cursor-pointer transition ${
                  task.isCompleted 
                    ? "bg-[#1c281e] border-[#29422c] text-emerald-400" 
                    : "bg-[#222222] border-[#2e2e2e] text-slate-300 hover:border-slate-700"
                }`}
              >
                {task.isCompleted ? (
                  <Check className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                ) : (
                  <Square className="h-5 w-5 text-slate-500 flex-shrink-0" />
                )}
                <span className={`text-sm font-medium ${task.isCompleted ? "line-through opacity-80" : ""}`}>
                  {task.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3.5 bg-[#222222] border border-[#2e2e2e] rounded-xl flex items-center gap-3">
          <Volume2 className="h-5 w-5 text-slate-400 flex-shrink-0" />
          <input 
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-blue-500 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
          />
        </div>
      </aside>

    </div>
  );
}
