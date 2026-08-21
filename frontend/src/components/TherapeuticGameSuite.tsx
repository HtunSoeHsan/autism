"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Sparkles, Trophy, Music, Grid, Star, Layers, Droplet, RefreshCw, Heart, Eye, Volume2, Smile, Gift, Camera } from "lucide-react";
import { Canvas } from "./canvas/Canvas";

interface TherapeuticGameSuiteProps {
  initialGameId?: string | null;
  allowedGames?: string[];
  onClose: () => void;
  onOpenAvatarModal?: () => void;
}

export default function TherapeuticGameSuite({
  initialGameId = "game_music_tiles",
  allowedGames,
  onClose,
  onOpenAvatarModal,
}: TherapeuticGameSuiteProps) {
  const isGameAllowed = (key: string) => {
    if (!allowedGames) return true;
    return allowedGames.includes(key);
  };
  const [activeGame, setActiveGame] = useState<string>(initialGameId || "game_music_tiles");
  const [totalStars, setTotalStars] = useState<number>(18);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [isAnalyzingDrawing, setIsAnalyzingDrawing] = useState(false);
  const [aiResultData, setAiResultData] = useState<{ detected: string; feedback: string } | null>(null);
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);

  const handleAnalyzeDrawing = async () => {
    if (!canvasElementRef.current) return;
    const imageBase64 = canvasElementRef.current.toDataURL("image/png");
    setIsAnalyzingDrawing(true);
    try {
      const res = await fetch("http://localhost:4001/api/analyze-drawing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64 })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.aiResult) {
          const detected = data.aiResult.detected_object || "ပုံရိပ်";
          const feedback = data.aiResult.feedback || "အရမ်းကောင်းလှပါတယ်!";
          setAiResultData({ detected, feedback });
          triggerReward(`🔮 AI ဆန်းစစ်ချက်: "${detected}"`);

          if (typeof window !== "undefined" && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const utt = new SpeechSynthesisUtterance(`ဆန်းစစ်ချက်မှာ ${detected} ဖြစ်ပါသည်`);
            utt.lang = "my-MM";
            window.speechSynthesis.speak(utt);
          }
        } else {
          triggerReward("🔮 AI မှ ပုံကို ကြည့်ရှုဆန်းစစ်လိုက်ပါသည်။ 1 Star ရရှိပါသည်!");
        }
      } else {
        triggerReward("🔮 ပုံဆွဲခြင်းကို AI မှ ကြည့်ရှုပြီးပါပြီ! 1 Star ရရှိပါသည်!");
      }
    } catch (err) {
      console.warn("Error analyzing drawing:", err);
      triggerReward("🔮 ပုံဆွဲခြင်းကို AI မှ ကြည့်ရှုပြီးပါပြီ! 1 Star ရရှိပါသည်!");
    } finally {
      setIsAnalyzingDrawing(false);
    }
  };

  // Web Audio Synth Helper
  const playAudioTone = (freq: number, type: OscillatorType = "sine", duration = 0.4) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio synthesis error:", e);
    }
  };

  const triggerReward = (msg: string) => {
    setTotalStars((prev) => prev + 1);
    setFeedbackMsg(msg);
    playAudioTone(523.25, "triangle", 0.3); // C5 cheerful tone
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  return (
    <div className="absolute inset-0 bg-[#070d19] border border-indigo-900/60 rounded-3xl overflow-hidden shadow-2xl flex flex-col z-30 animate-fade-in">
      {/* GAME SUITE HEADER BAR */}
      <div className="bg-[#0b1426]/90 border-b border-indigo-900/40 px-5 py-3 flex items-center justify-between z-20 backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pr-4">
          <span className="text-xs font-extrabold text-indigo-300 uppercase tracking-wider mr-2 hidden sm:inline flex-shrink-0">
            Therapeutic Hub
          </span>

          {isGameAllowed("music_tiles") && (
            <button
              onClick={() => setActiveGame("game_music_tiles")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_music_tiles"
                  ? "bg-purple-600 text-white shadow-lg scale-105"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>🎵 Musical Tiles</span>
            </button>
          )}

          {isGameAllowed("memory_match") && (
            <>
              <button
                onClick={() => setActiveGame("game_shape_sorting")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_shape_sorting"
                    ? "bg-blue-600 text-white shadow-lg scale-105"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
              >
                <Grid className="h-3.5 w-3.5" />
                <span>🧩 Shape Sorting</span>
              </button>

              <button
                onClick={() => setActiveGame("game_memory_pairs")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_memory_pairs" || activeGame === "game_memory_match"
                    ? "bg-emerald-600 text-white shadow-lg scale-105"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>🎴 Memory Cards</span>
              </button>

              <button
                onClick={() => setActiveGame("game_star_catching")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_star_catching"
                    ? "bg-amber-600 text-white shadow-lg scale-105"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
              >
                <Star className="h-3.5 w-3.5" />
                <span>🌟 Star Catching</span>
              </button>
            </>
          )}

          {isGameAllowed("breathing") && (
            <>
              <button
                onClick={() => setActiveGame("game_balloon_breathe")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_balloon_breathe" || activeGame === "game_breathing"
                    ? "bg-rose-600 text-white shadow-lg scale-105"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
              >
                <Heart className="h-3.5 w-3.5" />
                <span>🎈 Breathe Balloon</span>
              </button>

              <button
                onClick={() => setActiveGame("game_water_ripples")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_water_ripples"
                    ? "bg-teal-600 text-white shadow-lg scale-105"
                    : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                  }`}
              >
                <Droplet className="h-3.5 w-3.5" />
                <span>🌊 Water Ripples</span>
              </button>
            </>
          )}

          {isGameAllowed("air_drawing") && (
            <button
              onClick={() => setActiveGame("game_air_drawing")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_air_drawing" || activeGame === "air_drawing"
                  ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg scale-105"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>🎨 Air Drawing Pad</span>
            </button>
          )}

          {isGameAllowed("air_drumming") && (
            <button
              onClick={() => setActiveGame("game_air_drumming")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${activeGame === "game_air_drumming"
                  ? "bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-lg scale-105"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
                }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>🥁 Air Drumming Stage</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-1.5 bg-amber-950/60 border border-amber-600/50 px-3 py-1 rounded-full text-xs font-bold text-amber-300">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>{totalStars} ⭐</span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-red-900/80 text-slate-300 hover:text-white transition shadow"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      {feedbackMsg && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 px-5 py-2 rounded-full font-bold text-xs shadow-2xl z-40 animate-bounce flex items-center gap-2 border border-amber-300">
          <Sparkles className="h-4 w-4 fill-slate-950" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* LARGE PROMINENT AI DETECTED RESULT OVERLAY BANNER */}
      {aiResultData && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[90%] bg-gradient-to-r from-purple-950/95 via-indigo-900/95 to-slate-900/95 border-2 border-amber-400 p-6 rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col items-center text-center animate-bounce-in">
          <div className="flex items-center justify-between w-full pb-2 border-b border-indigo-700/50">
            <span className="text-xs font-black text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> 🔮 AI Vision Detection Result
            </span>
            <button
              onClick={() => setAiResultData(null)}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="my-4">
            <h2 className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300 drop-shadow">
              "{aiResultData.detected}"
            </h2>
            <p className="text-sm text-slate-200 font-medium mt-2 leading-relaxed">
              {aiResultData.feedback}
            </p>
          </div>

          <button
            onClick={() => setAiResultData(null)}
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-400 hover:to-pink-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-95 cursor-pointer"
          >
            ✨ ကျေးဇူးတင်ပါတယ် (ပိတ်မည်)
          </button>
        </div>
      )}

      {/* GAME VIEWPORT CANVAS AREA */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center p-4">
        {(activeGame === "game_air_drawing" || activeGame === "air_drawing") && (
          <div className="w-full h-full relative rounded-2xl overflow-hidden border border-cyan-900/60 bg-slate-950 flex flex-col items-center justify-center">
            <Canvas
              canvasElementRef={canvasElementRef}
              onAnalyzeDrawing={handleAnalyzeDrawing}
              isAnalyzingDrawing={isAnalyzingDrawing}
              onOpenAvatarModal={onOpenAvatarModal}
              strokeColor="#38bdf8"
              lineWidth={6}
            />
          </div>
        )}
        {activeGame === "game_music_tiles" && (
          <GameMusicalTiles playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_shape_sorting" && (
          <GameShapeSorting playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_star_catching" && (
          <GameStarCatching playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_memory_pairs" && (
          <GameMemoryCards playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_water_ripples" && (
          <GameWaterRipples playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {(activeGame === "game_balloon_breathe" || activeGame === "game_breathing" || activeGame === "breathing") && (
          <GameBreatheBalloon playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_emotion_faces" && (
          <GameEmotionFaces playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_color_pattern" && (
          <GameColorPattern playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_feed_pet" && (
          <GameFeedPet playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_bubble_pop" && (
          <GameBubblePop playTone={playAudioTone} triggerReward={triggerReward} />
        )}
        {activeGame === "game_air_drumming" && (
          <GameAirDrumming playTone={playAudioTone} triggerReward={triggerReward} />
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   1. 🎵 GAME 1: SENSORY MUSICAL TILES (Xylophone Pentatonic Scale)
   ========================================================================= */
const TILES = [
  { id: "c4", note: "Do", freq: 261.63, color: "from-red-500 to-rose-600", label: "C4" },
  { id: "d4", note: "Re", freq: 293.66, color: "from-orange-500 to-amber-600", label: "D4" },
  { id: "e4", note: "Mi", freq: 329.63, color: "from-yellow-400 to-amber-500", label: "E4" },
  { id: "g4", note: "Sol", freq: 392.0, color: "from-emerald-500 to-teal-600", label: "G4" },
  { id: "a4", note: "La", freq: 440.0, color: "from-cyan-500 to-blue-600", label: "A4" },
  { id: "c5", note: "Do'", freq: 523.25, color: "from-indigo-500 to-purple-600", label: "C5" },
  { id: "d5", note: "Re'", freq: 587.33, color: "from-purple-500 to-pink-600", label: "D5" },
  { id: "e5", note: "Mi'", freq: 659.25, color: "from-pink-500 to-rose-600", label: "E5" },
];

function GameMusicalTiles({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number, type?: OscillatorType, duration?: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [activeTileId, setActiveTileId] = useState<string | null>(null);
  const [noteCount, setNoteCount] = useState<number>(0);
  const [mode, setMode] = useState<"touch" | "air">("touch");
  const [cameraStatus, setCameraStatus] = useState<string>("ကင်မရာ ဖွင့်ရန် ပြင်ဆင်နေပါသည်...");
  const [fingerDetectedCount, setFingerDetectedCount] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tileRefs = useRef<Record<string, HTMLDivElement | HTMLButtonElement | null>>({});
  const lastTileHitTimeRef = useRef<Record<string, number>>({});

  const handleTilePress = (tile: (typeof TILES)[0]) => {
    setActiveTileId(tile.id);
    playTone(tile.freq, "sine", 0.6);

    setNoteCount((prev) => {
      const nextCount = prev + 1;
      if (nextCount > 0 && nextCount % 7 === 0) {
        triggerReward("🌟 သံစဉ်ကောင်းမွန်ပါသည်! 1 Star ရရှိပါသည်။");
      }
      return nextCount;
    });

    setTimeout(() => setActiveTileId(null), 300);
  };

  // MediaPipe Hand Detection for Air Play Mode
  useEffect(() => {
    if (mode !== "air") return;

    let stream: MediaStream | null = null;
    let frameId: number | null = null;
    let landmarkerInstance: any = null;
    let isCancelled = false;

    const initAirTiles = async () => {
      try {
        setCameraStatus("ကင်မရာနှင့် MediaPipe ချိန်ညှိနေပါသည်...");
        const { HandLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");

        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        const vision = await FilesetResolver.forVisionTasks("/mediapipe/tasks-vision/wasm");
        if (isCancelled) return;

        landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "/mediapipe/tasks-vision/hand_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.3,
          minHandPresenceConfidence: 0.3,
          minTrackingConfidence: 0.3,
        });

        if (isCancelled) return;
        setCameraStatus("🟢 လေထဲတွင် လက်ညှိုးဖြင့် ခလုတ်များကို တို့တီးပါ (Air Playing Active)");

        const processVideo = () => {
          if (videoRef.current && videoRef.current.readyState >= 2 && landmarkerInstance) {
            try {
              const startTimeMs = performance.now();
              const results = landmarkerInstance.detectForVideo(videoRef.current, startTimeMs);

              const canvas = canvasRef.current;
              if (canvas && canvas.parentElement) {
                if (canvas.width !== canvas.parentElement.clientWidth || canvas.height !== canvas.parentElement.clientHeight) {
                  canvas.width = canvas.parentElement.clientWidth;
                  canvas.height = canvas.parentElement.clientHeight;
                }

                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.clearRect(0, 0, canvas.width, canvas.height);

                  if (results.landmarks && results.landmarks.length > 0) {
                    setFingerDetectedCount(results.landmarks.length);

                    results.landmarks.forEach((landmarks: any[], handIdx: number) => {
                      // Index finger tip (8), Thumb tip (4)
                      const fingerTips = [
                        { point: landmarks[8], color: handIdx === 0 ? "#06b6d4" : "#f59e0b", label: "Index" },
                        { point: landmarks[4], color: handIdx === 0 ? "#ec4899" : "#10b981", label: "Thumb" },
                      ];

                      fingerTips.forEach(({ point, color }) => {
                        if (!point) return;

                        // Mirrored X coordinate for intuitive mirror motion
                        const x = (1 - point.x) * canvas.width;
                        const y = point.y * canvas.height;
                        const now = Date.now();

                        // Precise, compact fingertip cursor
                        ctx.beginPath();
                        ctx.arc(x, y, 7, 0, Math.PI * 2);
                        ctx.fillStyle = color;
                        ctx.shadowColor = color;
                        ctx.shadowBlur = 12;
                        ctx.fill();

                        // Compact outer ring indicator
                        ctx.beginPath();
                        ctx.arc(x, y, 14, 0, Math.PI * 2);
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        // Crisp center white pin-point
                        ctx.beginPath();
                        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
                        ctx.fillStyle = "#ffffff";
                        ctx.fill();

                        // Tile collision checking (divide canvas into 8 equal tile columns)
                        const tileWidth = canvas.width / TILES.length;
                        const tileIndex = Math.floor(x / tileWidth);

                        if (tileIndex >= 0 && tileIndex < TILES.length) {
                          const targetTile = TILES[tileIndex];
                          const lastHit = lastTileHitTimeRef.current[targetTile.id] || 0;

                          // Trigger tile if hit/hovered and cooldown > 350ms
                          if (now - lastHit > 350) {
                            lastTileHitTimeRef.current[targetTile.id] = now;
                            handleTilePress(targetTile);

                            // Compact hit splash effect
                            ctx.beginPath();
                            ctx.arc(x, y, 24, 0, Math.PI * 2);
                            ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
                            ctx.fill();
                          }
                        }
                      });
                    });
                  } else {
                    setFingerDetectedCount(0);
                    setCameraStatus("🟡 ကင်မရာရှေ့တွင် လက်ပြပါ (Show your hands to camera)");
                  }
                }
              }
            } catch (err) {
              console.warn("Air Tiles frame detection error:", err);
            }
          }
          if (!isCancelled) {
            frameId = requestAnimationFrame(processVideo);
          }
        };

        processVideo();
      } catch (err) {
        console.error("Camera/MediaPipe error in Air Tiles:", err);
        setCameraStatus("❌ ကင်မရာ ဖွင့်၍မရပါ။ လက်ဖြင့် နှိပ်၍ တီးခတ်နိုင်ပါသည်");
      }
    };

    initAirTiles();

    return () => {
      isCancelled = true;
      if (frameId) cancelAnimationFrame(frameId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [mode]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-1 gap-3 flex-1">
      {/* Top Header & Mode Switcher */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-white/10 shadow-lg">
        <div className="text-left">
          <h3 className="text-lg font-extrabold text-purple-200 flex items-center gap-2">
            <Music className="h-5 w-5 text-purple-400" />
            <span>🎵 Sensory Musical Marimba</span>
          </h3>
          <p className="text-xs text-slate-400">
            {mode === "air"
              ? "လေထဲတွင် လက်ညှိုးဖြင့် ခလုတ်များကို တို့တီးပါ (Air Playing Mode)"
              : "ဆေးရောင်စုံ ခလုတ်လေးများကို နှိပ်၍ သံစဉ်များ တီးခတ်ပါ"}
          </p>
        </div>

        {/* Mode Switch Buttons */}
        <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setMode("touch")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "touch"
                ? "bg-purple-600 text-white shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span>🖱️ Touch / Click</span>
          </button>
          <button
            onClick={() => setMode("air")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "air"
                ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md animate-pulse"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>📹 Air Play (Camera)</span>
          </button>
        </div>
      </div>

      {/* Main Playing View */}
      {mode === "air" ? (
        <div className="relative w-full flex-1 min-h-[480px] sm:min-h-[560px] rounded-3xl overflow-hidden border-2 border-cyan-500/40 bg-slate-950 shadow-2xl flex flex-col justify-between p-3 sm:p-4">
          {/* Full Screen High-Visibility Mirror Camera Video Feed */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-80"
          />

          {/* Interactive Overlay Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          />

          {/* Status Bar */}
          <div className="relative z-30 flex items-center justify-between bg-black/70 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/10 text-xs font-semibold text-cyan-300">
            <span>{cameraStatus}</span>
            {fingerDetectedCount > 0 && (
              <span className="bg-emerald-500/30 text-emerald-200 px-2.5 py-0.5 rounded-md border border-emerald-500/40">
                ✋ Hands Active ({fingerDetectedCount})
              </span>
            )}
          </div>

          {/* Air Play Interactive Musical Tile Overlay */}
          <div className="relative z-30 grid grid-cols-8 gap-2 sm:gap-3 w-full h-44 sm:h-52 mt-auto backdrop-blur-md bg-black/30 p-2 sm:p-3 rounded-2xl border border-white/10">
            {TILES.map((tile) => (
              <div
                key={tile.id}
                ref={(el) => { tileRefs.current[tile.id] = el; }}
                onClick={() => handleTilePress(tile)}
                className={`rounded-2xl bg-gradient-to-b ${tile.color} p-2 sm:p-3 flex flex-col justify-between items-center shadow-2xl border-2 transition-all transform cursor-pointer ${
                  activeTileId === tile.id
                    ? "brightness-150 scale-105 ring-4 ring-white border-white shadow-cyan-500/50"
                    : "border-white/20 opacity-90 hover:opacity-100"
                }`}
              >
                <span className="text-[10px] sm:text-xs font-bold text-white/90">{tile.label}</span>
                <div className="w-4 h-4 rounded-full bg-white/40 border border-white/60 animate-ping" />
                <span className="text-xs sm:text-sm font-black text-white">{tile.note}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Standard Touch / Mouse View */
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 w-full h-64 sm:h-72 my-auto">
          {TILES.map((tile) => (
            <button
              key={tile.id}
              onClick={() => handleTilePress(tile)}
              className={`rounded-2xl bg-gradient-to-b ${tile.color} p-4 flex flex-col justify-between items-center shadow-xl border border-white/20 transition-all transform active:scale-90 ${
                activeTileId === tile.id
                  ? "brightness-150 scale-105 shadow-2xl ring-4 ring-white"
                  : "hover:scale-95"
              }`}
            >
              <span className="text-xs font-bold text-white/80">{tile.label}</span>
              <div className="w-4 h-4 rounded-full bg-white/40 animate-pulse" />
              <span className="text-sm font-black text-white">{tile.note}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   2. 🧩 GAME 2: SHAPE & COLOR SORTING (Drag and Drop matching)
   ========================================================================= */
const SHAPES = [
  { id: "shape-circle", label: "ဝိုင်းဝိုင်း (Circle)", symbol: "🔴", color: "bg-red-500" },
  { id: "shape-square", label: "လေးထောင့် (Square)", symbol: "🟦", color: "bg-blue-500" },
  { id: "shape-triangle", label: "သုံးထောင့် (Triangle)", symbol: "🔺", color: "bg-amber-500" },
  { id: "shape-star", label: "ကြယ်ပွင့် (Star)", symbol: "⭐", color: "bg-purple-500" },
];

function GameShapeSorting({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [draggedShape, setDraggedShape] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  const handleDrop = (targetId: string) => {
    if (draggedShape === targetId && !matchedIds.includes(targetId)) {
      const nextMatched = [...matchedIds, targetId];
      setMatchedIds(nextMatched);
      playTone(440.0);
      triggerReward("🎉 မှန်ကန်ပါသည်! ပုံသဏ္ဌာန် တွဲစပ်ပြီးပါပြီ။");
    }
  };

  const handleReset = () => {
    setMatchedIds([]);
    setDraggedShape(null);
  };

  return (
    <div className="w-full max-w-xl h-full flex flex-col items-center justify-between py-6">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-blue-200 flex items-center justify-center gap-2">
          <Grid className="h-5 w-5 text-blue-400" />
          <span>🧩 Shape & Color Sorting</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          ပုံသဏ္ဌာန်လေးများကို မိမိတို့၏ သက်ဆိုင်ရာ ကောက်ကြောင်းထဲသို့ ဖိဆွဲထည့်ပါ
        </p>
      </div>

      {/* Target Slots */}
      <div className="grid grid-cols-4 gap-4 w-full">
        {SHAPES.map((shape) => {
          const isDone = matchedIds.includes(shape.id);
          return (
            <div
              key={shape.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(shape.id)}
              onClick={() => handleDrop(shape.id)}
              className={`h-28 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition ${isDone
                  ? "bg-emerald-950/60 border-emerald-500 text-emerald-300"
                  : "bg-slate-900/60 border-slate-700 text-slate-500 hover:border-blue-500"
                }`}
            >
              <span className="text-3xl">{isDone ? shape.symbol : "❓"}</span>
              <span className="text-[10px] font-bold text-center px-1">{shape.label.split(" ")[0]}</span>
            </div>
          );
        })}
      </div>

      {/* Draggable Items */}
      <div className="flex items-center justify-center gap-4 w-full">
        {SHAPES.map((shape) => {
          const isDone = matchedIds.includes(shape.id);
          if (isDone) return null;
          return (
            <button
              key={shape.id}
              draggable
              onDragStart={() => setDraggedShape(shape.id)}
              onClick={() => setDraggedShape(shape.id)}
              className={`p-4 rounded-2xl ${shape.color} shadow-xl text-3xl cursor-grab active:cursor-grabbing hover:scale-110 transition transform ${draggedShape === shape.id ? "ring-4 ring-white scale-110" : ""
                }`}
            >
              {shape.symbol}
            </button>
          );
        })}
      </div>

      {matchedIds.length === SHAPES.length && (
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white font-bold text-xs shadow-lg hover:bg-emerald-500 transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>ပြန်လည် စတင်မည်</span>
        </button>
      )}
    </div>
  );
}

/* =========================================================================
   3. 🌟 GAME 3: STAR CATCHING & CONSTELLATION (Night Sky Canvas)
   ========================================================================= */
interface StarItem {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  caught: boolean;
}

function GameStarCatching({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [caughtCount, setCaughtCount] = useState<number>(0);
  const starsRef = useRef<StarItem[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const width = (canvas.width = canvas.parentElement?.clientWidth || 500);
    const height = (canvas.height = canvas.parentElement?.clientHeight || 350);

    // Initialize 12 twinkling stars
    starsRef.current = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: Math.random() * (width - 40) + 20,
      y: Math.random() * (height - 60) + 20,
      size: Math.random() * 8 + 12,
      speed: Math.random() * 0.8 + 0.3,
      caught: false,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Night sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, "#080e21");
      grad.addColorStop(1, "#030612");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Draw constellation lines between caught stars
      const caughtStars = starsRef.current.filter((s) => s.caught);
      if (caughtStars.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.6)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.moveTo(caughtStars[0].x, caughtStars[0].y);
        for (let i = 1; i < caughtStars.length; i++) {
          ctx.lineTo(caughtStars[i].x, caughtStars[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update & render stars
      starsRef.current.forEach((star) => {
        if (!star.caught) {
          star.y += star.speed;
          if (star.y > height) star.y = -20;
        }

        ctx.fillStyle = star.caught ? "#f59e0b" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = "#fbbf24";
        ctx.shadowBlur = star.caught ? 15 : 8;
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    starsRef.current.forEach((star) => {
      const dist = Math.hypot(star.x - clickX, star.y - clickY);
      if (dist < 30 && !star.caught) {
        star.caught = true;
        setCaughtCount((prev) => {
          const next = prev + 1;
          playTone(600 + next * 50);
          if (next % 4 === 0) {
            triggerReward("🌟 ကြယ်ပွင့်များ ဆက်စပ်ပြီးပါပြီ! 1 Star ရရှိပါသည်။");
          }
          return next;
        });
      }
    });
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-between">
      <div className="text-center z-10">
        <h3 className="text-lg font-extrabold text-amber-200 flex items-center justify-center gap-2">
          <Star className="h-5 w-5 text-amber-400" />
          <span>🌟 Star Catching & Constellation</span>
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          ကြွေကျလာသော ကြယ်ပွင့်လေးများကို နှိပ်၍ ဖမ်းပါ (ဖမ်းမိကြယ်: {caughtCount})
        </p>
      </div>

      <div className="w-full flex-1 max-h-[380px] rounded-2xl overflow-hidden border border-indigo-900/60 relative mt-2">
        <canvas ref={canvasRef} onClick={handleCanvasClick} className="w-full h-full cursor-pointer" />
      </div>
    </div>
  );
}

/* =========================================================================
   4. 🎴 GAME 4: MEMORY CARD PAIR GAME (Animal & Emotion Pairs)
   ========================================================================= */
const DECK = [
  { id: 1, symbol: "🐶", name: "Dog" },
  { id: 2, symbol: "🐱", name: "Cat" },
  { id: 3, symbol: "😊", name: "Happy" },
  { id: 4, symbol: "🐼", name: "Panda" },
];

function GameMemoryCards({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [cards, setCards] = useState<any[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  useEffect(() => {
    const duplicated = [...DECK, ...DECK].map((item, index) => ({
      uniqueId: index,
      ...item,
    }));
    setCards(duplicated.sort(() => Math.random() - 0.5));
  }, []);

  const handleCardClick = (uniqueId: number) => {
    if (flipped.length === 2 || flipped.includes(uniqueId) || matched.includes(uniqueId)) return;

    const newFlipped = [...flipped, uniqueId];
    setFlipped(newFlipped);
    playTone(350);

    if (newFlipped.length === 2) {
      const [first, second] = newFlipped;
      const card1 = cards.find((c) => c.uniqueId === first);
      const card2 = cards.find((c) => c.uniqueId === second);

      if (card1 && card2 && card1.id === card2.id) {
        setMatched((prev) => [...prev, first, second]);
        setFlipped([]);
        playTone(523.25);
        triggerReward("✨ တူညီသော ရုပ်ပုံ ရရှိပါသည်!");
      } else {
        setTimeout(() => setFlipped([]), 1000);
      }
    }
  };

  return (
    <div className="w-full max-w-md h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-emerald-200 flex items-center justify-center gap-2">
          <Layers className="h-5 w-5 text-emerald-400" />
          <span>🎴 Memory Card Pair Game</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          မှောက်ထားသော ကတ်များကို လှန်၍ တူရာ ရုပ်ပုံများ ယှဉ်ပြိုင်ပါ
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3 w-full my-auto">
        {cards.map((card) => {
          const isOpen = flipped.includes(card.uniqueId) || matched.includes(card.uniqueId);
          return (
            <button
              key={card.uniqueId}
              onClick={() => handleCardClick(card.uniqueId)}
              className={`h-24 rounded-2xl flex items-center justify-center text-3xl font-bold shadow-xl border transition transform ${isOpen
                  ? "bg-gradient-to-br from-emerald-600 to-teal-700 border-white text-white rotate-0"
                  : "bg-slate-800 border-slate-700 text-slate-600 hover:bg-slate-700 hover:scale-105"
                }`}
            >
              {isOpen ? card.symbol : "❓"}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
   5. 🌊 GAME 5: WATER RIPPLE & SAND ART (Sensory De-escalation Canvas)
   ========================================================================= */
function GameWaterRipples({
  playTone,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const width = (canvas.width = canvas.parentElement?.clientWidth || 500);
    const height = (canvas.height = canvas.parentElement?.clientHeight || 350);

    let ripples: { x: number; y: number; radius: number; alpha: number }[] = [];

    const addRipple = (x: number, y: number) => {
      ripples.push({ x, y, radius: 5, alpha: 0.9 });
      playTone(200 + Math.random() * 150);
    };

    const render = () => {
      ctx.fillStyle = "rgba(4, 15, 36, 0.3)";
      ctx.fillRect(0, 0, width, height);

      ripples.forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${r.alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();

        r.radius += 2.5;
        r.alpha -= 0.025;

        if (r.alpha <= 0) {
          ripples.splice(idx, 1);
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();

    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (Math.random() > 0.4) addRipple(x, y);
    };

    canvas.addEventListener("mousemove", handlePointerMove);

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("mousemove", handlePointerMove);
    };
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-between">
      <div className="text-center z-10">
        <h3 className="text-lg font-extrabold text-teal-200 flex items-center justify-center gap-2">
          <Droplet className="h-5 w-5 text-teal-400" />
          <span>🌊 Water Ripple & Sand Art</span>
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          စခရင်ပေါ်တွင် လက်ဖြင့် ရွှေ့လျား၍ အေးချမ်းသော ရေလှိုင်းများ ဖန်တီးပါ
        </p>
      </div>

      <div className="w-full flex-1 max-h-[380px] rounded-2xl overflow-hidden border border-teal-900/60 relative mt-2">
        <canvas ref={canvasRef} className="w-full h-full cursor-crosshair" />
      </div>
    </div>
  );
}

/* =========================================================================
   6. 🎈 GAME 6: BREATHE & GLOW BALLOON (De-escalation Expander)
   ========================================================================= */
function GameBreatheBalloon({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [scale, setScale] = useState(1);
  const [isBlowing, setIsBlowing] = useState(false);

  useEffect(() => {
    let timer: any;
    if (isBlowing) {
      timer = setInterval(() => {
        setScale((prev) => {
          if (prev >= 2.4) {
            playTone(600);
            triggerReward("🎈 ပူပေါင်း ကောင်းကင်သို့ ပျံတက်သွားပါပြီ!");
            return 1;
          }
          playTone(250 + prev * 50);
          return prev + 0.1;
        });
      }, 300);
    } else {
      setScale(1);
    }
    return () => clearInterval(timer);
  }, [isBlowing]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-rose-200 flex items-center justify-center gap-2">
          <Heart className="h-5 w-5 text-rose-400" />
          <span>🎈 Breathe & Glow Balloon</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          ဖိထားပါက အသက်ရှူသွင်း၍ ပူပေါင်း ကြီးထွားလာမည် ဖြစ်သည်
        </p>
      </div>

      <div className="my-auto flex items-center justify-center relative w-64 h-64">
        <div
          style={{ transform: `scale(${scale})` }}
          className="w-32 h-32 rounded-full bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-300 shadow-2xl transition-all duration-300 flex items-center justify-center border-2 border-white/40"
        >
          <Sparkles className="h-10 w-10 text-white animate-pulse" />
        </div>
      </div>

      <button
        onMouseDown={() => setIsBlowing(true)}
        onMouseUp={() => setIsBlowing(false)}
        onTouchStart={() => setIsBlowing(true)}
        onTouchEnd={() => setIsBlowing(false)}
        className="px-8 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-bold text-sm shadow-xl active:scale-95 transition"
      >
        {isBlowing ? "ပူပေါင်း ပေါင်းနေသည်... (လွှတ်လိုက်ပါ)" : "ဖိထား၍ အသက်ဝဝ ရှူပါ 🎈"}
      </button>
    </div>
  );
}

/* =========================================================================
   7. 🧩 GAME 7: EMOTION FACE BUILDER (Facial Expression Matcher)
   ========================================================================= */
const FACES = [
  { id: "happy", label: "ပျော်ရွှင် (Happy)", eyes: "👀", mouth: "😄", bg: "from-amber-500 to-orange-600" },
  { id: "calm", label: "စိတ်ငြိမ် (Calm)", eyes: "😌", mouth: "🙂", bg: "from-emerald-500 to-teal-600" },
  { id: "excited", label: "စိတ်လှုပ်ရှား (Excited)", eyes: "🤩", mouth: "😃", bg: "from-purple-500 to-pink-600" },
];

function GameEmotionFaces({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const current = FACES[selectedIdx];

  const handleNext = () => {
    playTone(450);
    setSelectedIdx((prev) => (prev + 1) % FACES.length);
    triggerReward(`✨ "${current.label}" မျက်နှာ ဖန်တီးပြီးပါပြီ!`);
  };

  return (
    <div className="w-full max-w-md h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-indigo-200 flex items-center justify-center gap-2">
          <Smile className="h-5 w-5 text-indigo-400" />
          <span>🧩 Emotion Face Builder</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          စိတ်ခံစားမှု ရုပ်ပုံလေးများကို ဖန်တီး၍ သင်ယူပါ
        </p>
      </div>

      <div className={`w-48 h-48 rounded-full bg-gradient-to-tr ${current.bg} shadow-2xl flex flex-col items-center justify-center gap-2 border-4 border-white/20 my-auto`}>
        <span className="text-5xl">{current.eyes}</span>
        <span className="text-5xl">{current.mouth}</span>
      </div>

      <button
        onClick={handleNext}
        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg transition"
      >
        နောက်တစ်မျိုး ဖန်တီးမည် ({current.label}) ➡️
      </button>
    </div>
  );
}

/* =========================================================================
   8. 🎨 GAME 8: COLOR PATTERN & RHYTHM (Simon-Says Sequence Memory)
   ========================================================================= */
const COLOR_PADS = [
  { id: "red", color: "bg-red-500", activeColor: "bg-red-300 ring-4 ring-white", freq: 261.63 },
  { id: "blue", color: "bg-blue-500", activeColor: "bg-blue-300 ring-4 ring-white", freq: 329.63 },
  { id: "yellow", color: "bg-amber-400", activeColor: "bg-yellow-200 ring-4 ring-white", freq: 392.0 },
  { id: "green", color: "bg-emerald-500", activeColor: "bg-emerald-300 ring-4 ring-white", freq: 523.25 },
];

function GameColorPattern({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [activePad, setActivePad] = useState<string | null>(null);

  const handlePadClick = (pad: (typeof COLOR_PADS)[0]) => {
    setActivePad(pad.id);
    playTone(pad.freq);
    setTimeout(() => setActivePad(null), 300);
    triggerReward("🎨 မီးရောင် အစဉ်လိုက် မှတ်မိပါသည်!");
  };

  return (
    <div className="w-full max-w-sm h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-cyan-200 flex items-center justify-center gap-2">
          <Eye className="h-5 w-5 text-cyan-400" />
          <span>🎨 Color Pattern & Rhythm</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          မီးရောင် စိမ်း၊ နီ၊ ဝါ၊ ပြာ ခလုတ်လေးများကို နှိပ်၍ သံစဉ် တီးခတ်ပါ
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 w-48 h-48 my-auto">
        {COLOR_PADS.map((pad) => (
          <button
            key={pad.id}
            onClick={() => handlePadClick(pad)}
            className={`rounded-3xl shadow-xl transition transform active:scale-90 ${activePad === pad.id ? pad.activeColor : pad.color
              }`}
          />
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   9. 🐱 GAME 9: FEED THE HUNGRY PET (Categorization & Empathy)
   ========================================================================= */
const FOODS = [
  { id: "apple", symbol: "🍎", label: "Apple" },
  { id: "fish", symbol: "🐟", label: "Fish" },
  { id: "bamboo", symbol: "🎋", label: "Bamboo" },
  { id: "milk", symbol: "🥛", label: "Milk" },
];

function GameFeedPet({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [fed, setFed] = useState(false);

  const handleFeed = (food: (typeof FOODS)[0]) => {
    playTone(500);
    setFed(true);
    triggerReward(`💖 ${food.label} ကျွေးမွေးပြီးပါပြီ! ပန်ဒါလေး ဝမ်းသာနေပါသည်။`);
    setTimeout(() => setFed(false), 3000);
  };

  return (
    <div className="w-full max-w-md h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-orange-200 flex items-center justify-center gap-2">
          <Gift className="h-5 w-5 text-orange-400" />
          <span>🐱 Feed the Hungry Pet</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          ပန်ဒါလေး စားချင်သော အစားအစာများကို ကျွေးမွေးပါ
        </p>
      </div>

      <div className="text-7xl my-auto animate-bounce transition">
        {fed ? "😋🐼" : "🐼"}
      </div>

      <div className="grid grid-cols-4 gap-3 w-full">
        {FOODS.map((food) => (
          <button
            key={food.id}
            onClick={() => handleFeed(food)}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-orange-900/60 border border-slate-700 hover:border-orange-500 text-3xl shadow-xl transition transform hover:scale-110 flex flex-col items-center gap-1"
          >
            <span>{food.symbol}</span>
            <span className="text-[10px] font-bold text-slate-300">{food.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   10. 🫧 GAME 10: BUBBLE POP & COUNT (Number Counting & Audio Pop)
   ========================================================================= */
function GameBubblePop({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [popCount, setPopCount] = useState(0);

  const handlePop = () => {
    const next = popCount + 1;
    setPopCount(next);
    playTone(300 + next * 40);
    if (next % 5 === 0) {
      triggerReward(`🫧 ပူပေါင်း ${next} ခု ဖောက်ပြီးပါပြီ! 1 Star ရရှိပါသည်။`);
    }
  };

  return (
    <div className="w-full max-w-md h-full flex flex-col items-center justify-between py-4">
      <div className="text-center">
        <h3 className="text-lg font-extrabold text-pink-200 flex items-center justify-center gap-2">
          <Volume2 className="h-5 w-5 text-pink-400" />
          <span>🫧 Bubble Pop & Count</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          ပူပေါင်းလေးများကို နှိပ်ဖောက်၍ ဂဏန်းများ ရေတွက်ပါ (ဖောက်ပြီး: {popCount})
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 my-auto">
        {[1, 2, 3, 4, 5, 6].map((b) => (
          <button
            key={b}
            onClick={handlePop}
            className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 shadow-xl border-2 border-white/40 flex items-center justify-center text-xl font-black text-white hover:scale-110 active:scale-75 transition transform"
          >
            {popCount + b}
          </button>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   11. 🥁 GAME 11: AIR DRUMMING (Concert Stage Dual-Hand Air Drum Kit)
   ========================================================================= */
function GameAirDrumming({
  playTone,
  triggerReward,
}: {
  playTone: (freq: number) => void;
  triggerReward: (msg: string) => void;
}) {
  const [hitsCount, setHitsCount] = useState(0);
  const [bandPlaying, setBandPlaying] = useState(false);
  const [bandGenre, setBandGenre] = useState<"rock" | "pop" | "lofi" | "acoustic">("rock");
  const [bandBpm, setBandBpm] = useState<number>(100);
  const [bandVolume, setBandVolume] = useState<number>(0.3);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [activePad, setActivePad] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("လေထဲတွင် လက်နှစ်ဖက်ဖြင့် ၆ မျိုးစုံ တီဝိုင်းဗုံတီးပါ");
  const [hitSensitivity, setHitSensitivity] = useState<number>(0.8); // 0.4 = High, 0.8 = Normal, 1.4 = Low

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioBuffersRef = useRef<Record<string, AudioBuffer>>({});
  const prevPointersRef = useRef<Array<{ x: number; y: number }>>([]);
  const hitSensitivityRef = useRef<number>(0.8);

  useEffect(() => {
    hitSensitivityRef.current = hitSensitivity;
  }, [hitSensitivity]);

  // Pre-load real 16-bit 44.1kHz studio WAV audio sample files into RAM
  useEffect(() => {
    const loadWavSamples = async () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;

        const drumTypes = ["kick", "snare", "hihat", "tom", "crash", "ride"];
        for (const type of drumTypes) {
          try {
            const res = await fetch(`/audio/drums/${type}.wav`);
            if (res.ok) {
              const arrayBuf = await res.arrayBuffer();
              const audioBuf = await ctx.decodeAudioData(arrayBuf);
              audioBuffersRef.current[type] = audioBuf;
            }
          } catch (e) {
            // fallback to synth
          }
        }
      } catch (err) {
        console.warn("WAV drum samples preload info:", err);
      }
    };
    loadWavSamples();
  }, []);

  // Play real WAV sample buffer if loaded (<5ms latency), or fallback to synth
  const playDrumSound = (type: "snare" | "hihat" | "tom_high" | "tom_floor" | "crash" | "ride" | "kick") => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const now = ctx.currentTime;

      // Real Studio Audio Buffer Playback (< 5ms)
      const bufferKey = type === "tom_high" || type === "tom_floor" ? "tom" : type;
      if (audioBuffersRef.current[bufferKey]) {
        const src = ctx.createBufferSource();
        src.buffer = audioBuffersRef.current[bufferKey];
        if (type === "tom_high") src.playbackRate.value = 1.35;
        if (type === "tom_floor") src.playbackRate.value = 0.8;
        src.connect(ctx.destination);
        src.start(now);
        return;
      }

      // Synth Fallbacks for full standard kit
      if (type === "kick") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 0.15);
        gain.gain.setValueAtTime(1.0, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "snare") {
        const bufferSize = ctx.sampleRate * 0.2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 1000;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      } else if (type === "hihat") {
        const bufferSize = ctx.sampleRate * 0.08;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 7000;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      } else if (type === "tom_high") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.25);
        gain.gain.setValueAtTime(0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "tom_floor") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 0.35);
        gain.gain.setValueAtTime(0.95, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === "crash") {
        const bufferSize = ctx.sampleRate * 0.8;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 5000;
        filter.Q.value = 1.0;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      } else if (type === "ride") {
        // Sustained metallic "ding-ding" ride cymbal synth
        const freqs = [3500, 5200, 8100];
        freqs.forEach((f) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 1.2);
        });
      }
    } catch (e) {
      console.warn("Drum sound synth error:", e);
    }
  };

  const handlePadHit = (pad: "snare" | "hihat" | "tom_high" | "tom_floor" | "crash" | "ride" | "kick", label: string) => {
    playDrumSound(pad);
    setActivePad(pad);
    setTimeout(() => setActivePad(null), 250);

    setHitsCount((prev) => {
      const next = prev + 1;
      if (next % 10 === 0) {
        triggerReward(`🥁 တီးဝိုင်းရိုက်ချက် ${next} ကြိမ် ပြည့်မြောက်ပါပြီ! 1 Star ရရှိပါသည်။`);
      }
      return next;
    });
  };

  // Real-time Web Audio API Multi-Genre Band Backing Sequencer
  useEffect(() => {
    if (!bandPlaying) return;

    let step = 0;
    const intervalTime = (60 / bandBpm / 2) * 1000; // 8th notes

    const timer = setInterval(() => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const now = ctx.currentTime;
        const vol = bandVolume;

        // Multi-Genre Chord & Bass Patterns (8-beat loops)
        if (bandGenre === "rock") {
          // Rock Power Chord progression (C - G - Am - F)
          const bassFreqs = [130.81, 130.81, 98.0, 98.0, 110.0, 110.0, 87.31, 87.31];
          const chordFreqs = [
            [261.63, 329.63, 392.0], // C
            [196.0, 246.94, 293.66], // G
            [220.0, 261.63, 329.63], // Am
            [174.61, 220.0, 261.63], // F
          ];

          // Play Driving Bass
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = "sawtooth";
          bassOsc.frequency.setValueAtTime(bassFreqs[step % 8], now);
          bassGain.gain.setValueAtTime(vol * 0.4, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.2);

          // Play Rhythm Guitar Chords on beats 0, 2, 4, 6
          if (step % 2 === 0) {
            const chord = chordFreqs[Math.floor(step / 2) % 4];
            chord.forEach((f) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "triangle";
              osc.frequency.setValueAtTime(f, now);
              gain.gain.setValueAtTime(vol * 0.25, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now);
              osc.stop(now + 0.35);
            });
          }
        } else if (bandGenre === "pop") {
          // Funk Pop Upbeat Bass & Synth Stabs
          const bassFreqs = [130.81, 164.81, 196.0, 164.81, 110.0, 146.83, 174.61, 146.83];
          const synthChord = [523.25, 659.25, 783.99]; // C major high stab

          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = "square";
          bassOsc.frequency.setValueAtTime(bassFreqs[step % 8], now);
          bassGain.gain.setValueAtTime(vol * 0.35, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.18);

          if (step % 2 === 1) {
            synthChord.forEach((f) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(f, now);
              gain.gain.setValueAtTime(vol * 0.2, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now);
              osc.stop(now + 0.12);
            });
          }
        } else if (bandGenre === "lofi") {
          // Warm Lo-Fi Jazz 7th Chords (Cmaj7 - Am7 - Dm7 - G7)
          const jazzChords = [
            [261.63, 329.63, 392.0, 493.88], // Cmaj7
            [220.0, 261.63, 329.63, 392.0],  // Am7
            [146.83, 174.61, 220.0, 261.63], // Dm7
            [196.0, 246.94, 293.66, 349.23], // G7
          ];

          if (step % 2 === 0) {
            const chord = jazzChords[Math.floor(step / 2) % 4];
            chord.forEach((f) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(f, now);
              gain.gain.setValueAtTime(vol * 0.22, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now);
              osc.stop(now + 0.5);
            });
          }
        } else if (bandGenre === "acoustic") {
          // Soft Acoustic Guitar Arpeggio
          const arpeggio = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(arpeggio[step % 8], now);
          gain.gain.setValueAtTime(vol * 0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.22);
        }

        setCurrentBeat(step % 8);
        step = (step + 1) % 8;
      } catch (e) {
        console.warn("Band backing track synth error:", e);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [bandPlaying, bandGenre, bandBpm, bandVolume]);

  const lastHitsRef = useRef<number[]>([0, 0]);

  // MediaPipe Dual-Hand Setup via @mediapipe/tasks-vision
  useEffect(() => {
    let stream: MediaStream | null = null;
    let frameId: number | null = null;
    let landmarkerInstance: any = null;
    let isCancelled = false;

    const initAirDrumming = async () => {
      try {
        const { HandLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");

        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        const vision = await FilesetResolver.forVisionTasks("/mediapipe/tasks-vision/wasm");
        if (isCancelled) return;

        landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "/mediapipe/tasks-vision/hand_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.3,
          minHandPresenceConfidence: 0.3,
          minTrackingConfidence: 0.3,
        });

        if (isCancelled) return;

        const processVideo = () => {
          if (videoRef.current && videoRef.current.readyState >= 2 && landmarkerInstance) {
            try {
              const startTimeMs = performance.now();
              const results = landmarkerInstance.detectForVideo(videoRef.current, startTimeMs);

              const canvas = canvasRef.current;
              if (canvas && canvas.parentElement) {
                if (canvas.width !== canvas.parentElement.clientWidth || canvas.height !== canvas.parentElement.clientHeight) {
                  canvas.width = canvas.parentElement.clientWidth;
                  canvas.height = canvas.parentElement.clientHeight;
                }

                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.clearRect(0, 0, canvas.width, canvas.height);

                  if (results.landmarks && results.landmarks.length > 0) {
                    setStatusMsg("🥁 ဗုံတီးနေသည်... လက်နှစ်ဖက်စလုံး အလုပ်လုပ်ပါသည် (Air Hits Active)");

                    results.landmarks.forEach((landmarks: any[], handIdx: number) => {
                      const indexTip = landmarks[8] || landmarks[12] || landmarks[0];
                      if (!indexTip) return;

                      const x = (1 - indexTip.x) * canvas.width;
                      const y = indexTip.y * canvas.height;
                      const nowTime = Date.now();

                      // Draw bright glowing drumstick tip cursor
                      const color = handIdx === 0 ? "#f59e0b" : "#06b6d4";
                      ctx.beginPath();
                      ctx.arc(x, y, 24, 0, Math.PI * 2);
                      ctx.fillStyle = color;
                      ctx.shadowColor = color;
                      ctx.shadowBlur = 30;
                      ctx.fill();

                      // Outer glowing pulse ring
                      ctx.beginPath();
                      ctx.arc(x, y, 36, 0, Math.PI * 2);
                      ctx.strokeStyle = color;
                      ctx.lineWidth = 4;
                      ctx.stroke();

                      // Draw wooden drumstick handle line
                      ctx.beginPath();
                      ctx.moveTo(x, y);
                      ctx.lineTo(x + (handIdx === 0 ? 40 : -40), y + 80);
                      ctx.strokeStyle = "#ffffff";
                      ctx.lineWidth = 5;
                      ctx.stroke();

                      // Downward Hit Detection using dynamic hit sensitivity across 6 drum kit zones
                      const prev = prevPointersRef.current[handIdx];
                      if (prev) {
                        const dy = y - prev.y;
                        const timeElapsed = nowTime - (lastHitsRef.current[handIdx] || 0);

                        if (dy > hitSensitivityRef.current && timeElapsed > 120) {
                          const w = canvas.width;
                          const h = canvas.height;

                          // 6-Piece Standard Drum Kit Hit Zones mapping
                          if (y <= h * 0.45) {
                            // Top Row: Cymbals
                            if (x < w * 0.33) {
                              handlePadHit("hihat", "Hi-Hat Cymbal");
                            } else if (x >= w * 0.33 && x < w * 0.66) {
                              handlePadHit("crash", "Crash Cymbal");
                            } else {
                              handlePadHit("ride", "Ride Cymbal");
                            }
                          } else {
                            // Bottom Row: Drums & Toms
                            if (x < w * 0.33) {
                              handlePadHit("snare", "Snare Drum");
                            } else if (x >= w * 0.33 && x < w * 0.66) {
                              handlePadHit("tom_high", "High Tom");
                            } else {
                              handlePadHit("tom_floor", "Floor Tom");
                            }
                          }
                          lastHitsRef.current[handIdx] = nowTime;
                        }
                      }
                      prevPointersRef.current[handIdx] = { x, y };
                    });
                  } else {
                    setStatusMsg("လေထဲတွင် လက်နှစ်ဖက်ဖြင့် ၆ မျိုးစုံ တီဝိုင်းဗုံတီးပါ (ကင်မရာရှေ့ လက်ပြပါ)");
                  }
                }
              }
            } catch (e) {
              console.warn("HandLandmarker detectForVideo warning:", e);
            }
          }
          frameId = requestAnimationFrame(processVideo);
        };
        processVideo();
      } catch (err) {
        console.warn("Webcam access / MediaPipe tasks-vision error:", err);
      }
    };

    initAirDrumming();

    return () => {
      isCancelled = true;
      if (frameId) cancelAnimationFrame(frameId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (landmarkerInstance) try { landmarkerInstance.close(); } catch (e) { }
    };
  }, []);

  return (
    <div className="w-full max-w-5xl h-full flex flex-col items-center justify-between p-2 relative bg-slate-950/90 rounded-3xl border border-indigo-900/60 overflow-hidden shadow-2xl">
      {/* CONCERT STAGE LIGHTING BACKGROUND */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/60 via-purple-950/40 to-slate-950 pointer-events-none" />
      <div className="absolute -top-10 left-1/4 w-40 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -top-10 right-1/4 w-40 h-60 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />

      {/* STAGE HEADER BAR */}
      <div className="z-10 flex flex-col gap-2 w-full px-4 py-2 border-b border-indigo-900/40 bg-slate-900/70 backdrop-blur-md rounded-2xl">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            <img src="/images/air_drumming_logo.png" alt="Air Drumming Logo" className="w-9 h-9 object-contain drop-shadow-md rounded-lg" />
            <div>
              <h3 className="text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300">
                🥁 Standard 6-Piece Concert Air Drum Kit
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold">{statusMsg}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* SENSITIVITY CONTROLLER */}
            <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-700 px-2 py-1 rounded-xl text-[11px]">
              <span className="text-slate-400 font-bold mr-1">Sensitivity:</span>
              <button
                onClick={() => setHitSensitivity(0.4)}
                className={`px-2 py-0.5 rounded-md font-bold transition ${hitSensitivity === 0.4 ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"}`}
              >
                High
              </button>
              <button
                onClick={() => setHitSensitivity(0.8)}
                className={`px-2 py-0.5 rounded-md font-bold transition ${hitSensitivity === 0.8 ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"}`}
              >
                Normal
              </button>
              <button
                onClick={() => setHitSensitivity(1.4)}
                className={`px-2 py-0.5 rounded-md font-bold transition ${hitSensitivity === 1.4 ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"}`}
              >
                Soft Taps
              </button>
            </div>

            <button
              onPointerDown={() => setBandPlaying(!bandPlaying)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition border shadow cursor-pointer ${bandPlaying
                  ? "bg-gradient-to-r from-purple-600 to-pink-600 border-pink-400 text-white animate-pulse"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>{bandPlaying ? "🎵 Band Music: ON" : "🎶 Play Band Music"}</span>
            </button>

            <div className="bg-indigo-950/80 border border-indigo-700/60 px-3 py-1 rounded-xl text-xs font-black text-cyan-300">
              {hitsCount} Hits 🥁
            </div>
          </div>
        </div>

        {/* MULTI-GENRE BAND BACKING CONTROLLER BAR (WHEN BAND MUSIC IS ACTIVE) */}
        {bandPlaying && (
          <div className="flex items-center justify-between w-full pt-1 border-t border-indigo-900/40 text-[11px]">
            {/* Genre Selectors */}
            <div className="flex items-center gap-1">
              <span className="text-purple-300 font-bold mr-1">Style:</span>
              <button
                onClick={() => setBandGenre("rock")}
                className={`px-2 py-0.5 rounded-lg font-extrabold transition ${bandGenre === "rock" ? "bg-purple-600 text-white border border-purple-400 shadow" : "bg-slate-800 text-slate-400 hover:text-white"}`}
              >
                🎸 Rock
              </button>
              <button
                onClick={() => setBandGenre("pop")}
                className={`px-2 py-0.5 rounded-lg font-extrabold transition ${bandGenre === "pop" ? "bg-pink-600 text-white border border-pink-400 shadow" : "bg-slate-800 text-slate-400 hover:text-white"}`}
              >
                🎷 Pop Funk
              </button>
              <button
                onClick={() => setBandGenre("lofi")}
                className={`px-2 py-0.5 rounded-lg font-extrabold transition ${bandGenre === "lofi" ? "bg-cyan-600 text-white border border-cyan-400 shadow" : "bg-slate-800 text-slate-400 hover:text-white"}`}
              >
                🎹 Lo-Fi Jazz
              </button>
              <button
                onClick={() => setBandGenre("acoustic")}
                className={`px-2 py-0.5 rounded-lg font-extrabold transition ${bandGenre === "acoustic" ? "bg-amber-600 text-white border border-amber-400 shadow" : "bg-slate-800 text-slate-400 hover:text-white"}`}
              >
                🪘 Acoustic
              </button>
            </div>

            {/* Tempo BPM Selectors & Beat Pulse Lights */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="text-slate-400 font-bold">Tempo:</span>
                <button
                  onClick={() => setBandBpm(80)}
                  className={`px-1.5 py-0.5 rounded font-bold ${bandBpm === 80 ? "bg-indigo-600 text-white" : "text-slate-400"}`}
                >
                  80 Slow
                </button>
                <button
                  onClick={() => setBandBpm(100)}
                  className={`px-1.5 py-0.5 rounded font-bold ${bandBpm === 100 ? "bg-indigo-600 text-white" : "text-slate-400"}`}
                >
                  100 Med
                </button>
                <button
                  onClick={() => setBandBpm(120)}
                  className={`px-1.5 py-0.5 rounded font-bold ${bandBpm === 120 ? "bg-indigo-600 text-white" : "text-slate-400"}`}
                >
                  120 Fast
                </button>
              </div>

              {/* BEAT PULSE INDICATOR LIGHTS */}
              <div className="flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded-full border border-purple-900">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => (
                  <div
                    key={b}
                    className={`w-2 h-2 rounded-full transition-all duration-75 ${currentBeat === b ? "bg-pink-400 scale-125 shadow-lg shadow-pink-500" : "bg-slate-800"
                      }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* WEBCAM & AIR DRUM CANVAS STAGE */}
      <div className="w-full flex-1 relative my-2 rounded-2xl overflow-hidden border-2 border-indigo-800/40 bg-black/60 flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-25 pointer-events-none"
        />

        <canvas
          ref={canvasRef}
          width={900}
          height={450}
          className="absolute inset-0 w-full h-full object-cover z-20 pointer-events-none"
        />

        {/* 6 REALISTIC CONCERT DRUM KIT PADS (TOP ROW 3 CYMBALS, BOTTOM ROW 3 DRUMS) */}
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-2.5 p-3 z-30">
          {/* 1. HI-HAT CYMBAL (TOP LEFT) */}
          <button
            onPointerDown={() => handlePadHit("hihat", "Hi-Hat Cymbal")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "hihat"
                ? "bg-amber-500/40 border-amber-300 scale-105 shadow-amber-500/50"
                : "bg-slate-900/60 border-amber-500/40 hover:border-amber-400 hover:bg-amber-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-200 border-4 border-amber-200 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider transform hover:rotate-12 transition">
              🟡 Hi-Hat
            </div>
            <span className="text-[10px] font-bold text-amber-200 mt-1">Top Left Zone</span>
          </button>

          {/* 2. CRASH CYMBAL (TOP CENTER) */}
          <button
            onPointerDown={() => handlePadHit("crash", "Crash Cymbal")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "crash"
                ? "bg-cyan-500/40 border-cyan-300 scale-105 shadow-cyan-500/50"
                : "bg-slate-900/60 border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-600 via-teal-300 to-cyan-100 border-4 border-cyan-200 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider transform hover:-rotate-12 transition">
              💥 Crash
            </div>
            <span className="text-[10px] font-bold text-cyan-200 mt-1">Top Center Zone</span>
          </button>

          {/* 3. RIDE CYMBAL (TOP RIGHT) */}
          <button
            onPointerDown={() => handlePadHit("ride", "Ride Cymbal")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "ride"
                ? "bg-yellow-500/40 border-yellow-300 scale-105 shadow-yellow-500/50"
                : "bg-slate-900/60 border-yellow-500/40 hover:border-yellow-400 hover:bg-yellow-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-yellow-600 via-amber-300 to-amber-100 border-4 border-yellow-200 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider transform hover:rotate-6 transition">
              🔔 Ride
            </div>
            <span className="text-[10px] font-bold text-yellow-200 mt-1">Top Right Zone</span>
          </button>

          {/* 4. SNARE DRUM (BOTTOM LEFT) */}
          <button
            onPointerDown={() => handlePadHit("snare", "Snare Drum")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "snare"
                ? "bg-rose-500/40 border-rose-300 scale-105 shadow-rose-500/50"
                : "bg-slate-900/60 border-rose-500/40 hover:border-rose-400 hover:bg-rose-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-slate-200 via-rose-300 to-slate-100 border-4 border-rose-400 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider">
              🔴 Snare
            </div>
            <span className="text-[10px] font-bold text-rose-200 mt-1">Bottom Left Zone</span>
          </button>

          {/* 5. HIGH TOM (BOTTOM CENTER) */}
          <button
            onPointerDown={() => handlePadHit("tom_high", "High Tom")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "tom_high"
                ? "bg-teal-500/40 border-teal-300 scale-105 shadow-teal-500/50"
                : "bg-slate-900/60 border-teal-500/40 hover:border-teal-400 hover:bg-teal-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-teal-600 via-cyan-400 to-teal-200 border-4 border-teal-200 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider">
              🟡 High Tom
            </div>
            <span className="text-[10px] font-bold text-teal-200 mt-1">Bottom Center Zone</span>
          </button>

          {/* 6. FLOOR TOM (BOTTOM RIGHT) */}
          <button
            onPointerDown={() => handlePadHit("tom_floor", "Floor Tom")}
            className={`relative rounded-2xl border-2 transition-all transform active:scale-95 flex flex-col items-center justify-center p-2 overflow-hidden backdrop-blur-sm shadow-2xl cursor-pointer ${activePad === "tom_floor"
                ? "bg-emerald-500/40 border-emerald-300 scale-105 shadow-emerald-500/50"
                : "bg-slate-900/60 border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/30"
              }`}
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-700 via-teal-400 to-emerald-200 border-4 border-emerald-200 shadow-xl flex items-center justify-center text-slate-950 font-black text-xs uppercase tracking-wider">
              🟢 Floor Tom
            </div>
            <span className="text-[10px] font-bold text-emerald-200 mt-1">Bottom Right Zone</span>
          </button>
        </div>
      </div>

      {/* FOOTKICK & APP BRANDING FOOTER */}
      <div className="z-10 flex items-center justify-between w-full px-4 py-2 bg-slate-900/80 rounded-2xl border border-indigo-900/40">
        <button
          onPointerDown={() => handlePadHit("kick", "Bass Drum")}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white font-extrabold text-xs shadow-lg transition active:scale-95 border border-purple-400 cursor-pointer"
        >
          <span>🔊 Bass Kick Pedal (Click / Tap)</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
          <img src="/images/app_logo.png" alt="Harmony App Logo" className="w-5 h-5 object-contain" />
          <span>Harmony Autism Support Companion</span>
        </div>
      </div>
    </div>
  );
}
