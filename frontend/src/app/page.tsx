"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { 
  Smile, Mic, Edit3, Calendar, Settings, Send, 
  Check, Volume2, Square, Droplet, Trash2, MicOff, Camera, Video, Sparkles, User, X, Play
} from "lucide-react";

// Dynamically load 3D Avatar Canvas (No SSR)
const AvatarCanvas = dynamic(() => import("../components/AvatarCanvas"), {
  ssr: false,
});

const TherapeuticGameSuite = dynamic(() => import("../components/TherapeuticGameSuite"), {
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

export default function ChildDashboard() {
  const [activeNav, setActiveNav] = useState<"companion" | "voice" | "drawing" | "routine">("companion");
  const [inputText, setInputText] = useState("");
  const [activeAnimation, setActiveAnimation] = useState<string | null>(null);
  const [animationSequence, setAnimationSequence] = useState<string[]>([]);
  const [queueProgress, setQueueProgress] = useState<{ current: number; total: number; anim: string } | null>(null);
  const [recommendationCards, setRecommendationCards] = useState<any[]>([]);
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [volume, setVolume] = useState(70);

  // Avatar Selection states
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string>("/models/avatar.glb");
  const [availableAvatars, setAvailableAvatars] = useState<any[]>([]);
  const [availableAnimations, setAvailableAnimations] = useState<any[]>([]);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Voice Recognition states
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("ပြောရန် မိုက်ခရိုဖုန်းကို နှိပ်ပါ");
  const recognitionRef = useRef<any>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const toggleVoiceListen = async () => {
    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((track) => track.stop());
          const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
          if (audioBlob.size > 0) {
            setVoiceStatus("Gemini AI အသံ စစ်ဆေးနေသည်...");
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = async () => {
              const base64Audio = reader.result as string;
              try {
                const resp = await fetch("http://localhost:4001/api/analyze-speech", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    childId: "sample-child-id-123",
                    audioBase64: base64Audio,
                    transcription: inputText
                  })
                });
                if (resp.ok) {
                  const data = await resp.json();
                  if (data.aiResult) {
                    const { transcription, explanation, emotion } = data.aiResult;
                    if (transcription) setInputText(transcription);
                    setVoiceStatus(explanation || "Companion က ဖြေကြားပေးပါပြီ");
                    
                    if (emotion === "Sad" || emotion === "Fear" || emotion === "Angry") {
                      setActiveAnimation("comfort");
                    } else if (emotion === "Happy") {
                      setActiveAnimation("happy");
                    } else {
                      setActiveAnimation("talking");
                    }

                    if (data.aiResult.audio_response) {
                      try {
                        const audioPlayer = new Audio(data.aiResult.audio_response);
                        audioPlayer.play().catch((e) => console.warn("Audio play error:", e));
                      } catch (e) {
                        console.warn("Audio playback init error:", e);
                      }
                    } else if (typeof window !== "undefined" && "speechSynthesis" in window && explanation) {
                      window.speechSynthesis.cancel();
                      const utterance = new SpeechSynthesisUtterance(explanation);
                      utterance.lang = "my-MM";
                      window.speechSynthesis.speak(utterance);
                    }
                  }
                }
              } catch (err) {
                console.warn("Speech API error:", err);
                setVoiceStatus("အသံမကြားရပါ။ နောက်တစ်ကြိမ် ပြန်နှိပ်ပါ");
              }
            };
          }
        };

        recorder.start();
        mediaRecorderRef.current = recorder;
        setIsListening(true);
        setVoiceStatus("အသံနားထောင်နေသည်... စကားပြောပါ");

        if (recognitionRef.current) {
          try { recognitionRef.current.start(); } catch (e) {}
        }
      } catch (err) {
        console.warn("Microphone access error:", err);
        alert("မိုက်ခရိုဖုန်း အသုံးပြုခွင့် ပေးပါနော်။");
      }
    }
  };

  // Local MediaPipe Air Finger Tracking & Camera states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevPointRef = useRef<{ x: number; y: number } | null>(null);
  const pointHistoryRef = useRef<{ x: number; y: number }[]>([]);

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

  // Categorized Animation Tabs states
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [statusBubble, setStatusBubble] = useState<string | null>(null);



  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: "t1", title: "သွားတိုက်ခြင်း", isCompleted: true },
    { id: "t2", title: "မနက်စာစားခြင်း", isCompleted: false },
    { id: "t3", title: "အိတ်ထုတ်ခြင်း", isCompleted: false },
  ]);

  // Fetch avatars from backend API
  useEffect(() => {
    fetch("http://localhost:4001/api/avatars")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAvailableAvatars(data);
      })
      .catch((err) => console.warn("Failed to fetch avatars:", err));

    fetch("http://localhost:4001/api/children/sample-child-id-123/avatar")
      .then((res) => res.json())
      .then((data) => {
        if (data?.avatar?.modelUrl) {
          setSelectedAvatarUrl(`http://localhost:4001${data.avatar.modelUrl}`);
        }
      })
      .catch((err) => console.warn("Failed to fetch child avatar:", err));

    fetch("http://localhost:4001/api/animations")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAvailableAnimations(data);
      })
      .catch((err) => console.warn("Failed to fetch animations:", err));
  }, []);

  const resolveAnimationToUrl = useCallback((animTarget: string) => {
    if (!animTarget) return animTarget;
    const target = animTarget.toLowerCase();

    if (target.startsWith("http://") || target.startsWith("https://") || target.startsWith("/assets/")) {
      return animTarget;
    }

    const tagMatches = availableAnimations.filter((a) => {
      if (Array.isArray(a.tags) && a.tags.length > 0) {
        return a.tags.some((t: string) => t.toLowerCase() === target || target.includes(t.toLowerCase()));
      }
      return false;
    });

    if (tagMatches.length > 0) {
      const defaultTagMatch = tagMatches.find(a => a.isDefault);
      const chosen = defaultTagMatch || tagMatches[Math.floor(Math.random() * tagMatches.length)];
      return chosen.glbUrl;
    }

    const emotionMatches = availableAnimations.filter((a) => {
      const animEmo = a.emotion?.toLowerCase();
      return animEmo === target || target.includes(animEmo || "");
    });

    if (emotionMatches.length > 0) {
      const defaultEmotionMatch = emotionMatches.find(a => a.isDefault);
      if (defaultEmotionMatch) return defaultEmotionMatch.glbUrl;
      const chosen = emotionMatches[Math.floor(Math.random() * emotionMatches.length)];
      return chosen.glbUrl;
    }

    let match = availableAnimations.find(
      (a) => a.name.toLowerCase() === target || a.name.toLowerCase().includes(target) || target.includes(a.name.toLowerCase())
    );

    if (!match) {
      if (target.includes("happy") || target.includes("dance") || target.includes("wave")) {
        match = availableAnimations.find((a) => a.emotion?.toLowerCase() === "happy");
      } else if (target.includes("die") || target.includes("fear")) {
        match = availableAnimations.find((a) => a.emotion?.toLowerCase() === "fear");
      } else if (target.includes("taunt") || target.includes("bored")) {
        match = availableAnimations.find((a) => a.emotion?.toLowerCase() === "bored");
      }
    }

    return match ? match.glbUrl : animTarget;
  }, [availableAnimations]);

  const resolvedAnimationUrl = React.useMemo(() => {
    if (!activeAnimation) return null;
    return resolveAnimationToUrl(activeAnimation);
  }, [activeAnimation, resolveAnimationToUrl]);

  const resolvedAnimationSequence = React.useMemo(() => {
    if (!animationSequence || animationSequence.length === 0) return [];
    return animationSequence.map(animName => resolveAnimationToUrl(animName));
  }, [animationSequence, resolveAnimationToUrl]);

  const animRecTargets = React.useMemo(() => {
    return recommendationCards
      .filter(c => c.type === "animation")
      .map(c => c.action_target.toLowerCase());
  }, [recommendationCards]);

  const categories = React.useMemo(() => {
    return [
      { id: "all", label: "🌟 အားလုံး" },
      ...(animRecTargets.length > 0 ? [{ id: "recommended", label: "✨ AI အကြံပြုထားသော ကကွက်များ" }] : []),
      { id: "emotions", label: "🎭 စိတ်ခံစားချက်" },
      { id: "greetings", label: "👋 နှုတ်ဆက်ခြင်း" },
      { id: "dances", label: "💃 အကအခုန်" },
      { id: "calming", label: "🌬️ စိတ်တည်ငြိမ်ရေး" }
    ];
  }, [animRecTargets]);

  // Helper to filter availableAnimations by selected category
  const filteredAnimations = React.useMemo(() => {
    if (selectedCategory === "all") return availableAnimations;

    if (selectedCategory === "recommended") {
      return availableAnimations.filter((anim) => {
        const name = anim.name.toLowerCase();
        return animRecTargets.some(target => name.includes(target) || target.includes(name));
      });
    }

    return availableAnimations.filter((anim) => {
      const name = anim.name.toLowerCase();
      const emo = anim.emotion?.toLowerCase() || "";
      const tagsStr = Array.isArray(anim.tags) ? anim.tags.join(" ").toLowerCase() : "";
      const text = `${name} ${emo} ${tagsStr}`;

      if (selectedCategory === "emotions") {
        return ["happy", "sad", "fear", "bored", "angry"].some(e => text.includes(e));
      }
      if (selectedCategory === "greetings") {
        return ["salute", "waving", "wave", "hi", "hello", "မင်္ဂလာပါ", "နှုတ်ဆက်"].some(g => text.includes(g));
      }
      if (selectedCategory === "dances") {
        return ["dance", "dancing", "hiphop", "silly", "က"].some(d => text.includes(d));
      }
      if (selectedCategory === "calming") {
        return ["breathe", "breathing", "calm", "အသက်ရှူ"].some(c => text.includes(c));
      }
      return true;
    });
  }, [availableAnimations, selectedCategory, animRecTargets]);

  const handleSelectAvatar = async (av: any) => {
    const fullUrl = `http://localhost:4001${av.modelUrl}`;
    setSelectedAvatarUrl(fullUrl);
    setShowAvatarPicker(false);
    setActiveAnimation("waving");

    try {
      await fetch("http://localhost:4001/api/children/sample-child-id-123/avatar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId: av.id })
      });
    } catch (err) {
      console.warn("Failed to save selected avatar:", err);
    }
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

  // 100% Offline Local MediaPipe Hands Setup via @mediapipe/tasks-vision
  useEffect(() => {
    let stream: MediaStream | null = null;
    let frameId: number | null = null;
    let landmarkerInstance: any = null;
    let isCancelled = false;

    if (activeNav === "drawing") {
      const initMediaPipeAirDrawing = async () => {
        try {
          const { HandLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");

          stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setWebcamActive(true);
          }

          const vision = await FilesetResolver.forVisionTasks("/mediapipe/tasks-vision/wasm");
          if (isCancelled) return;

          landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "/mediapipe/tasks-vision/hand_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numHands: 1,
            minHandDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });

          if (isCancelled) return;

          const processVideoFrame = () => {
            if (videoRef.current && videoRef.current.readyState >= 2 && landmarkerInstance) {
              try {
                const startTimeMs = performance.now();
                const results = landmarkerInstance.detectForVideo(videoRef.current, startTimeMs);

                if (results.landmarks && results.landmarks.length > 0) {
                  const landmarks = results.landmarks[0];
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

                  // Moving Average Smoothing (Filter jitter across last 3 frames)
                  const history = pointHistoryRef.current;
                  history.push({ x, y });
                  if (history.length > 3) history.shift();
                  
                  const avgX = history.reduce((sum, p) => sum + p.x, 0) / history.length;
                  const avgY = history.reduce((sum, p) => sum + p.y, 0) / history.length;

                  // SMART PEN GESTURE DETECTION:
                  const isIndexExtended = indexTip.y < indexPip.y;
                  const isMiddleCurled = middleTip.y > middlePip.y;
                  const pinchDist = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);

                  const isPenDown = (isIndexExtended && isMiddleCurled) || pinchDist < 0.08;

                  setFingerPos({ x: avgX, y: avgY, isPenDown });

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
                        ctx.lineTo(avgX, avgY);
                        ctx.stroke();
                      }
                      prevPointRef.current = { x: avgX, y: avgY };
                    } else {
                      // PEN UP: Lift pen, pause drawing, move cursor freely!
                      prevPointRef.current = null;
                      pointHistoryRef.current = [];
                    }
                  }
                } else {
                  setFingerPos(null);
                  prevPointRef.current = null;
                }
              } catch (e) {
                // ignore frame drop
              }
            }
            frameId = requestAnimationFrame(processVideoFrame);
          };

          processVideoFrame();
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
      isCancelled = true;
      if (frameId) cancelAnimationFrame(frameId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      if (landmarkerInstance) {
        try { landmarkerInstance.close(); } catch (e) {}
      }
    };
  }, [activeNav, penColor]);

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
        offCtx.fillStyle = "#ffffff";
        offCtx.fillRect(0, 0, offscreenCanvas.width, offscreenCanvas.height);
        offCtx.drawImage(canvas, 0, 0);
      }

      const base64Image = offscreenCanvas.toDataURL("image/png");
      const res = await fetch("http://localhost:8002/api/analyze-drawing", {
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
        const objectLabel = data.detected_object ? `[${data.detected_object}] ` : "";
        setDrawingStatus(`✨ AI: ${objectLabel}"${data.feedback}"`);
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

    // Dynamic Immediate Local Emotion State Update
    if (userText.includes("စိတ်တို") || userText.includes("ဒေါသ") || userText.includes("မကြိုက်")) {
      setEmotionState({ label: "ဒေါသဖြစ်နေသည်", icon: "😡" });
    } else if (userText.includes("ကြောက်") || userText.includes("သေ")) {
      setEmotionState({ label: "ကြောက်လန့်နေသည်", icon: "😰" });
    } else if (userText.includes("ဝမ်းနည်း") || userText.includes("ငို")) {
      setEmotionState({ label: "ဝမ်းနည်းနေသည်", icon: "😢" });
    } else if (userText.includes("ပျော်") || userText.includes("က") || userText.includes("dance")) {
      setEmotionState({ label: "ပျော်ရွှင်နေသည်", icon: "😄" });
    } else if (userText.includes("ပျင်း")) {
      setEmotionState({ label: "ပျင်းရိနေသည်", icon: "🥱" });
    } else if (userText.includes("မင်္ဂလာ") || userText.includes("ဟဲလို") || userText.includes("hi")) {
      setEmotionState({ label: "ဖော်ရွေနေသည်", icon: "👋" });
    } else {
      setEmotionState({ label: "စိတ်တည်ငြိမ်နေသည်", icon: "😌" });
    }

    if (userText.includes("သေစမ်း") || userText.includes("မကြိုက်ဘူးနော်")) {
      setIsMeltdown(true);
      setActiveAnimation("breathing_exercise");
      return;
    }

    try {
      const res = await fetch("http://localhost:8002/api/classify-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText })
      });
      const data = await res.json();

      if (data.emotion_info) {
        setEmotionState({ label: data.emotion_info.label, icon: data.emotion_info.icon });
      }

      if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
        setRecommendationCards(data.recommendations);
      }
      
      if (data.ai_response) {
        setVoiceStatus(data.ai_response);
        if (data.audio_response) {
          try {
            const audioPlayer = new Audio(data.audio_response);
            audioPlayer.play().catch((e) => console.warn("Audio play error:", e));
          } catch (e) {
            console.warn("Audio playback init error:", e);
          }
        } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(data.ai_response);
          utterance.lang = "my-MM";
          window.speechSynthesis.speak(utterance);
        }
      }

      const animToPlay = data.recommended_animation || data.animation_clip || (
        userText.includes("ကြောက်") || userText.includes("သေ") ? "crying" :
        userText.includes("ပျော်") || userText.includes("က") ? "sillydancing" :
        userText.includes("မင်္ဂလာ") || userText.includes("ဟဲလို") ? "salute" :
        userText.includes("စိတ်တို") || userText.includes("ဆိုး") ? "angry_stomp" : "talking"
      );
      setActiveAnimation(animToPlay);
      setAnimationSequence([]);
    } catch (err) {
      console.warn("FastAPI intent classification error:", err);
      const fallbackAnim = (
        userText.includes("ကြောက်") || userText.includes("သေ") ? "crying" :
        userText.includes("ပျော်") || userText.includes("dance") ? "sillydancing" :
        userText.includes("မင်္ဂလာ") || userText.includes("ဟဲလို") ? "salute" : "talking"
      );
      setActiveAnimation(fallbackAnim);
      setAnimationSequence([]);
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
              
              {/* Emotion & Avatar Pill Badges */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowAvatarPicker(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-xs font-bold text-indigo-300 transition shadow hover:scale-105"
                >
                  <User className="h-3.5 w-3.5 text-indigo-400" />
                  <span>ရုပ်ပြောင်းမည်</span>
                </button>

                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#262626] border border-[#333333] text-xs font-semibold text-slate-300">
                  <span>{emotionState.icon}</span>
                  <span>{emotionState.label}</span>
                </div>
              </div>
            </header>

            {/* 3D Viewport Card Container */}
            <div className="flex-1 bg-[#03132e] border border-[#0d2752] rounded-3xl overflow-hidden relative shadow-2xl flex items-center justify-center">
              
              {/* 3D Avatar */}
              <AvatarCanvas 
                avatarUrl={selectedAvatarUrl}
                animationBaseUrl="http://localhost:4001/assets/animations"
                activeAnimation={resolvedAnimationUrl}
                animationSequence={resolvedAnimationSequence}
                onQueueProgress={(current, total, anim) => {
                  setQueueProgress({ current, total, anim });
                }}
                onAnimationComplete={() => {
                  setActiveAnimation(null);
                  setAnimationSequence([]);
                  setQueueProgress(null);
                }}
              />

              {/* OVERLAY MODE: THERAPEUTIC MINI-GAMES SUITE */}
              {activeGameId && (
                <TherapeuticGameSuite 
                  initialGameId={activeGameId}
                  onClose={() => setActiveGameId(null)}
                />
              )}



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

                  {/* Realtime Finger Cursor Indicator (Blue when Drawing, White/Green when Hovering) */}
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

              {/* Floating Speech Status Bubble */}
              {statusBubble && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-purple-950/90 border border-purple-600/60 text-purple-200 px-4 py-2 rounded-2xl text-xs font-bold shadow-2xl z-30 animate-bounce">
                  {statusBubble}
                </div>
              )}
            </div>



            {/* CATEGORIZED ANIMATION ACTION CHIPS */}
            <div className="mt-3 space-y-2">
              {/* Category Pill Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                      selectedCategory === cat.id
                        ? "bg-[#0957d0] text-white shadow-md scale-105"
                        : "bg-[#222222] text-slate-400 hover:bg-[#2e2e2e] hover:text-slate-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Action Chips */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {filteredAnimations.length === 0 ? (
                  <span className="text-xs text-slate-500 italic py-1">ဤအုပ်စုတွင် Animation မရှိသေးပါ</span>
                ) : (
                  filteredAnimations.map((anim) => (
                    <button
                      key={anim.id}
                      onClick={() => {
                        setActiveAnimation(anim.glbUrl);
                        setStatusBubble(`✨ "${anim.name}" ကကွက် ကပြနေပါသည်။`);
                        setTimeout(() => setStatusBubble(null), 4000);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#262626] hover:bg-purple-950/60 border border-[#333333] hover:border-purple-600/50 text-xs font-medium text-slate-200 transition shadow hover:scale-105 whitespace-nowrap"
                    >
                      <Play className="h-3 w-3 text-purple-400 fill-purple-400" />
                      <span>{anim.name}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Bottom Text Input Box */}
            <div className="mt-2 flex items-center gap-3">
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
      <aside className={`w-80 bg-[#161616] border-l border-[#262626] p-5 flex flex-col justify-between overflow-y-auto transition-all duration-700 ${
        isMeltdown ? "opacity-25 pointer-events-none filter blur-[1px]" : "opacity-100"
      }`}>
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <h2 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400 animate-pulse" />
              <span>Sensory & Media Hub</span>
            </h2>
            <span className="text-[10px] font-extrabold text-teal-400 bg-teal-950/80 border border-teal-800 px-2 py-0.5 rounded-full">
              Non-Animation
            </span>
          </div>

          {/* Non-Animation Sensory Recommendations (Music, Videos, Exercises, Games) */}
          <div className="space-y-2.5">
            {(recommendationCards.filter(c => c.type !== "animation").length > 0
              ? recommendationCards.filter(c => c.type !== "animation")
              : [
                {
                  id: "card-ex-breathe",
                  type: "exercise",
                  title: "🧘 3-Min Breathing (အသက်ရှူ လေ့ကျင့်ခန်း)",
                  subtitle: "စိတ်ငြိမ်အေးစေရန် အသက်ဝဝ ရှူပါမည်",
                  action_target: "breathing_exercise",
                  badge: "Sensory Exercise",
                  color: "from-emerald-600 to-teal-600"
                },
                {
                  id: "card-game-music-tiles",
                  type: "game",
                  title: "🎵 Musical Tiles (ဂီတသံစဉ် နှိပ်ပွဲ)",
                  subtitle: "မီးရောင် Marimba သံစဉ်များ တီးခတ်မည်",
                  action_target: "game_music_tiles",
                  badge: "Sensory Audio Game",
                  color: "from-purple-600 to-indigo-600"
                },
                {
                  id: "card-game-shape-sorting",
                  type: "game",
                  title: "🧩 Shape Sorting (ပုံသဏ္ဌာန် ခွဲခြားပွဲ)",
                  subtitle: "အရောင်နှင့် ပုံသဏ္ဌာန်များ တွဲစပ်မည်",
                  action_target: "game_shape_sorting",
                  badge: "Cognitive Game",
                  color: "from-blue-600 to-cyan-600"
                },
                {
                  id: "card-game-star-catching",
                  type: "game",
                  title: "🌟 Star Catching (ကြယ်ပွင့် ဖမ်းပွဲ)",
                  subtitle: "ကြွေကျလာသော ကြယ်ပွင့်လေးများ ဖမ်းမည်",
                  action_target: "game_star_catching",
                  badge: "Visual Tracking Game",
                  color: "from-amber-600 to-orange-600"
                },
                {
                  id: "card-game-memory-pairs",
                  type: "game",
                  title: "🎴 Memory Cards (မှတ်ဉာဏ် ယှဉ်ပြိုင်ပွဲ)",
                  subtitle: "တူညီသော ရုပ်ပုံ ကတ်များ တွဲစပ်မည်",
                  action_target: "game_memory_pairs",
                  badge: "Memory Game",
                  color: "from-emerald-600 to-teal-600"
                },
                {
                  id: "card-game-water-ripples",
                  type: "game",
                  title: "🌊 Water Ripples (စိတ်ငြိမ် ရေလှိုင်းပွဲ)",
                  subtitle: "အေးချမ်းသော ရေလှိုင်းများ ဖန်တီးမည်",
                  action_target: "game_water_ripples",
                  badge: "De-escalation Game",
                  color: "from-teal-600 to-cyan-800"
                },
                {
                  id: "card-game-balloon-breathe",
                  type: "game",
                  title: "🎈 Breathe Balloon (အသက်ရှူ ပူပေါင်းပွဲ)",
                  subtitle: "မီးရောင် ပူပေါင်းလေးဖြင့် စိတ်ငြိမ်အသက်ရှူမည်",
                  action_target: "game_balloon_breathe",
                  badge: "Mindfulness Game",
                  color: "from-rose-600 to-pink-600"
                },
                {
                  id: "card-game-emotion-faces",
                  type: "game",
                  title: "🧩 Emotion Builder (မျက်နှာ ဖန်တီးပွဲ)",
                  subtitle: "စိတ်ခံစားမှု ရုပ်ပုံလေးများ ဖန်တီးမည်",
                  action_target: "game_emotion_faces",
                  badge: "Social Emotion Game",
                  color: "from-indigo-600 to-purple-600"
                },
                {
                  id: "card-game-color-pattern",
                  type: "game",
                  title: "🎨 Color Pattern (မီးရောင် မှတ်ဉာဏ်ပွဲ)",
                  subtitle: "မီးရောင် အစဉ်လိုက် မှတ်မိအောင် နှိပ်မည်",
                  action_target: "game_color_pattern",
                  badge: "Sequence Game",
                  color: "from-cyan-600 to-blue-600"
                },
                {
                  id: "card-game-feed-pet",
                  type: "game",
                  title: "🐱 Feed Pet (ပန်ဒါလေး ကျွေးမွေးပွဲ)",
                  subtitle: "ပန်ဒါလေး စားချင်သော အစားအစာ ကျွေးမည်",
                  action_target: "game_feed_pet",
                  badge: "Empathy Game",
                  color: "from-orange-600 to-amber-600"
                },
                {
                  id: "card-game-bubble-pop",
                  type: "game",
                  title: "🫧 Bubble Count (ပူပေါင်း ရေတွက်ပွဲ)",
                  subtitle: "ပူပေါင်းလေးများ ဖောက်၍ ဂဏန်း ရေတွက်မည်",
                  action_target: "game_bubble_pop",
                  badge: "Counting Game",
                  color: "from-pink-600 to-rose-600"
                },
                {
                  id: "card-game-drawing",
                  type: "game",
                  title: "🎨 AI Air Drawing (လေထဲ ပုံဆွဲပွဲ)",
                  subtitle: "လက်ညှိုးလေးဖြင့် လေထဲတွင် AI ပုံဆွဲမည်",
                  action_target: "mode_drawing",
                  badge: "Air Gesture Game",
                  color: "from-indigo-600 to-purple-600"
                }
              ]).map((card) => (
                <button
                  key={card.id}
                  onClick={() => {
                    if (card.type === "game") {
                      if (card.action_target === "mode_drawing") {
                        setActiveNav("drawing");
                      } else {
                        setActiveGameId(card.action_target);
                      }
                      setStatusBubble(`🎮 ${card.title} စတင်နေပါသည်။`);
                    } else if (card.type === "exercise") {
                      setIsMeltdown(true);
                      setActiveAnimation("breathing_exercise");
                      setStatusBubble("🧘 စိတ်ငြိမ်အသက်ရှူ လေ့ကျင့်ခန်း စတင်နေပါသည်။");
                    } else {
                      setStatusBubble(`🎵 "${card.title}" ဖွင့်ပြနေပါသည်။`);
                    }
                    setTimeout(() => setStatusBubble(null), 5000);
                  }}
                  className={`w-full p-3.5 rounded-2xl bg-gradient-to-r ${card.color || "from-indigo-600 to-purple-600"} hover:opacity-95 text-left border border-white/10 shadow-lg transition transform hover:scale-[1.02] active:scale-95 group relative overflow-hidden flex flex-col gap-1`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-black/40 text-white/90 backdrop-blur-sm">
                      {card.badge || "Sensory Hub"}
                    </span>
                    <Sparkles className="h-3 w-3 text-white/60 group-hover:text-amber-300 transition" />
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:underline truncate mt-0.5">
                    {card.title}
                  </h4>
                  <p className="text-[10px] text-white/80 line-clamp-1">
                    {card.subtitle}
                  </p>
                </button>
              ))}
          </div>
        </div>

        <div className="mt-4 p-3 bg-[#222222] border border-[#2e2e2e] rounded-xl flex items-center gap-3">
          <Volume2 className="h-4 w-4 text-slate-400 flex-shrink-0" />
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

      {/* 4. AVATAR SELECTION MODAL */}
      {showAvatarPicker && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-[#161616] border border-[#2e2e2e] rounded-3xl p-6 max-w-xl w-full flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-indigo-400" />
                <h2 className="text-base font-bold text-slate-100">Avatar ရုပ်ပုံ ရွေးချယ်ပါ</h2>
              </div>
              <button 
                onClick={() => setShowAvatarPicker(false)}
                className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto pr-1">
              {/* Default Avatar Option */}
              <div
                onClick={() => {
                  setSelectedAvatarUrl("/models/avatar.glb");
                  setShowAvatarPicker(false);
                  setActiveAnimation("waving");
                }}
                className={`p-4 bg-[#202020] border rounded-2xl flex flex-col items-center gap-3 cursor-pointer transition hover:scale-105 ${
                  selectedAvatarUrl === "/models/avatar.glb" ? "border-indigo-500 bg-indigo-950/30" : "border-[#303030] hover:border-slate-600"
                }`}
              >
                <div className="w-16 h-16 rounded-2xl bg-indigo-900/40 border border-indigo-700/50 flex items-center justify-center">
                  <User className="h-8 w-8 text-indigo-300" />
                </div>
                <span className="text-xs font-bold text-slate-200 text-center">Default Companion</span>
              </div>

              {/* Uploaded Avatars Options */}
              {availableAvatars.map((av) => {
                const fullUrl = `http://localhost:4001${av.modelUrl}`;
                const isSelected = selectedAvatarUrl === fullUrl;
                return (
                  <div
                    key={av.id}
                    onClick={() => handleSelectAvatar(av)}
                    className={`p-4 bg-[#202020] border rounded-2xl flex flex-col items-center gap-3 cursor-pointer transition hover:scale-105 ${
                      isSelected ? "border-indigo-500 bg-indigo-950/30 ring-2 ring-indigo-500/50" : "border-[#303030] hover:border-slate-600"
                    }`}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-[#2a2a2a] border border-[#3a3a3a] flex items-center justify-center overflow-hidden">
                      {av.thumbnailUrl ? (
                        <img src={`http://localhost:4001${av.thumbnailUrl}`} alt={av.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className="h-8 w-8 text-slate-400" />
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-200 text-center truncate w-full">{av.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
