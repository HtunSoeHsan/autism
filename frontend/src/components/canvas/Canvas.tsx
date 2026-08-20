"use client";

import React, { useEffect, useRef, useState } from "react";

interface CanvasProps {
  onStrokeUpdate?: (coordinates: { x: number; y: number }[]) => void;
  strokeColor?: string;
  lineWidth?: number;
  canvasElementRef?: React.RefObject<HTMLCanvasElement | null>;
  onAnalyzeDrawing?: () => void;
  isAnalyzingDrawing?: boolean;
  onOpenAvatarModal?: () => void;
}

export const Canvas: React.FC<CanvasProps> = ({
  onStrokeUpdate,
  strokeColor = "#38bdf8",
  lineWidth = 6,
  canvasElementRef,
  onAnalyzeDrawing,
  isAnalyzingDrawing,
  onOpenAvatarModal
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const internalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasElementRef || internalCanvasRef;
  const strokeHistoryRef = useRef<{ x: number; y: number }[]>([]);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const missingFramesRef = useRef<number>(0);
  
  const [loading, setLoading] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPinching, setIsPinching] = useState(false);
  const isPinchingRef = useRef(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Fullscreen event listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement && document.fullscreenElement === wrapperRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // ResizeObserver to handle canvas resizing and preserve contents
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    const resizeCanvas = () => {
      if (canvas.offsetWidth === 0 || canvas.offsetHeight === 0) return;
      if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) {
        // Save contents
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext("2d");
        if (tempCtx && canvas.width > 0 && canvas.height > 0) {
          tempCtx.drawImage(canvas, 0, 0);
        }
        
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        
        // Restore contents
        const ctx = canvas.getContext("2d");
        if (ctx && tempCanvas.width > 0 && tempCanvas.height > 0) {
          ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
        }
      }
    };

    // Initial resize
    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(canvas);

    return () => {
      resizeObserver.disconnect();
    };
  }, [canvasRef]);

  // Exponential smoothing factor (lower = smoother but higher lag)
  const alpha = 0.35;

  // Refs for props to avoid re-triggering the main initialization effect
  const onStrokeUpdateRef = useRef(onStrokeUpdate);
  const strokeColorRef = useRef(strokeColor);
  const lineWidthRef = useRef(lineWidth);

  useEffect(() => {
    onStrokeUpdateRef.current = onStrokeUpdate;
  }, [onStrokeUpdate]);

  useEffect(() => {
    strokeColorRef.current = strokeColor;
  }, [strokeColor]);

  useEffect(() => {
    lineWidthRef.current = lineWidth;
  }, [lineWidth]);

  const drawLine = (ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) => {
    ctx.strokeStyle = strokeColorRef.current;
    ctx.lineWidth = lineWidthRef.current;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  const drawPoint = (ctx: CanvasRenderingContext2D, point: { x: number; y: number }) => {
    ctx.fillStyle = strokeColorRef.current;
    ctx.beginPath();
    ctx.arc(point.x, point.y, lineWidthRef.current / 2, 0, 2 * Math.PI);
    ctx.fill();
  };

  useEffect(() => {
    // 1. Load MediaPipe Hand tracking scripts from CDN
    let active = true;
    let camera: any = null;
    let hands: any = null;

    const loadScripts = async () => {
      try {
        const loadScript = (src: string) => {
          return new Promise<void>((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) {
              resolve();
              return;
            }
            const script = document.createElement("script");
            script.src = src;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load ${src}`));
            document.head.appendChild(script);
          });
        };

        await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js");
        await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js");

        if (active) {
          initializeMediaPipe();
        }
      } catch (err) {
        if (active) {
          console.error("Failed to load MediaPipe from CDN, enabling standard canvas drawing", err);
          setFallbackMode(true);
          setLoading(false);
        }
      }
    };

    const initializeMediaPipe = () => {
      const HandsLib = (window as any).Hands;
      const CameraLib = (window as any).Camera;

      if (!HandsLib || !CameraLib || !videoRef.current || !canvasRef.current) {
        setFallbackMode(true);
        setLoading(false);
        return;
      }

      hands = new HandsLib({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      hands.onResults(onHandResults);

      camera = new CameraLib(videoRef.current, {
        onFrame: async () => {
          if (active && videoRef.current && hands) {
            try {
              await hands.send({ image: videoRef.current });
            } catch (sendErr) {
              console.warn("MediaPipe hands.send error:", sendErr);
            }
          }
        },
        width: 640,
        height: 360
      });

      camera.start()
        .then(() => {
          if (active) {
            setCameraActive(true);
            setLoading(false);
          } else {
            if (camera) camera.stop();
            if (hands) hands.close();
          }
        })
        .catch((err: any) => {
          if (active) {
            console.warn("Camera access denied, switching to touch/mouse drawing", err);
            setFallbackMode(true);
            setLoading(false);
          }
        });
    };

    const onHandResults = (results: any) => {
      if (!active || !canvasRef.current || !videoRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        missingFramesRef.current = 0;
        const landmarks = results.multiHandLandmarks[0];
        const indexTip = landmarks[8];
        const indexMcp = landmarks[5];
        const middleTip = landmarks[12];
        const middleMcp = landmarks[9];
        const ringTip = landmarks[16];
        const ringMcp = landmarks[13];
        const pinkyTip = landmarks[20];
        const pinkyMcp = landmarks[17];
        const thumbTip = landmarks[4];

        // 1. Open Palm Gesture (လက်ဝါးဖြန့်ပြပါက စုတ်ချက်ရပ်ပါမည် - Pen Up / Pause Stroke)
        const isOpenPalm = 
          indexTip.y < indexMcp.y &&
          middleTip.y < middleMcp.y &&
          ringTip.y < ringMcp.y &&
          pinkyTip.y < pinkyMcp.y;

        if (isOpenPalm) {
          lastPointRef.current = null;
          if (isPinchingRef.current) {
            isPinchingRef.current = false;
            setIsPinching(false);
          }
          return;
        }

        // 2. Index Finger Pointing or Pinch Drawing (လက်ညှိုး ၁ ချောင်းထောင်၍ စာဆွဲပါ)
        const isIndexPointed = indexTip.y < indexMcp.y;
        const distance = Math.sqrt(
          Math.pow(indexTip.x - thumbTip.x, 2) +
          Math.pow(indexTip.y - thumbTip.y, 2)
        );

        // Hysteresis: Enter draw < 0.15 or Index Pointed, Exit draw > 0.22 & Not Pointed
        let currentPinchState = isPinchingRef.current;
        if (!currentPinchState && (distance < 0.15 || isIndexPointed)) {
          currentPinchState = true;
        } else if (currentPinchState && distance > 0.22 && !isIndexPointed) {
          currentPinchState = false;
        }

        if (currentPinchState !== isPinchingRef.current) {
          isPinchingRef.current = currentPinchState;
          setIsPinching(currentPinchState);
        }

        const rawX = (1 - indexTip.x) * canvas.width;
        const rawY = indexTip.y * canvas.height;

        const smoothAlpha = 0.45;
        let smoothX = rawX;
        let smoothY = rawY;
        if (lastPointRef.current) {
          smoothX = lastPointRef.current.x + smoothAlpha * (rawX - lastPointRef.current.x);
          smoothY = lastPointRef.current.y + smoothAlpha * (rawY - lastPointRef.current.y);
        }

        const point = { x: smoothX, y: smoothY };

        if (currentPinchState) {
          if (lastPointRef.current) {
            drawLine(ctx, lastPointRef.current, point);
          } else {
            drawPoint(ctx, point);
          }
          
          strokeHistoryRef.current.push(point);
          if (strokeHistoryRef.current.length > 50) {
            strokeHistoryRef.current.shift();
          }

          if (onStrokeUpdateRef.current) {
            onStrokeUpdateRef.current(strokeHistoryRef.current);
          }

          lastPointRef.current = point;
        } else {
          lastPointRef.current = null;
        }
      } else {
        missingFramesRef.current += 1;
        if (missingFramesRef.current > 5) {
          lastPointRef.current = null;
          if (isPinchingRef.current) {
            isPinchingRef.current = false;
            setIsPinching(false);
          }
        }
      }
    };

    loadScripts();

    return () => {
      active = false;
      if (camera) {
        try { camera.stop(); } catch (e) {}
      }
      if (hands) {
        try { hands.close(); } catch (e) {}
      }
    };
  }, []);

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      strokeHistoryRef.current = [];
      lastPointRef.current = null;
    }
  };

  // Fallback drawing handlers (mouse & touch) - ALWAYS ENABLED FOR SCREEN TOUCH / MOUSE DRAWING
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setIsDrawing(true);
    lastPointRef.current = { x, y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current || !lastPointRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    drawLine(ctx, lastPointRef.current, { x, y });

    const point = { x, y };
    strokeHistoryRef.current.push(point);
    if (onStrokeUpdateRef.current) {
      onStrokeUpdateRef.current(strokeHistoryRef.current);
    }
    lastPointRef.current = point;
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    lastPointRef.current = null;
  };

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen().catch((err) => {
        console.error("Error attempting to enable fullscreen:", err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div 
      ref={wrapperRef} 
      className={`canvas-wrapper ${isFullscreen ? "fullscreen" : ""}`}
      style={{
        position: "relative",
        width: "100%",
        height: isFullscreen ? "100vh" : "auto",
        aspectRatio: isFullscreen ? "auto" : "16/9",
        borderRadius: isFullscreen ? "0" : "24px",
        overflow: "hidden",
        boxShadow: isFullscreen ? "none" : "0 12px 40px rgba(0,0,0,0.08)",
        background: "#0d1117"
      }}
    >
      {/* 1. Webcam feed */}
      <video 
        ref={videoRef} 
        className="webcam-feed" 
        autoPlay 
        playsInline 
        muted 
        style={{ 
          display: fallbackMode ? "none" : "block",
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: "scaleX(-1)",
          opacity: 0.25,
          zIndex: 1
        }}
      />

      {/* 2. Interactive Canvas */}
      <canvas 
        ref={canvasRef as any} 
        className="canvas-element"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 2,
          cursor: "crosshair"
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={(e) => {
          if (!canvasRef.current) return;
          const touch = e.touches[0];
          const rect = canvasRef.current.getBoundingClientRect();
          setIsDrawing(true);
          lastPointRef.current = { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
        }}
        onTouchMove={(e) => {
          if (!isDrawing || !canvasRef.current || !lastPointRef.current) return;
          const ctx = canvasRef.current.getContext("2d");
          if (!ctx) return;
          const touch = e.touches[0];
          const rect = canvasRef.current.getBoundingClientRect();
          const x = touch.clientX - rect.left;
          const y = touch.clientY - rect.top;

          drawLine(ctx, lastPointRef.current, { x, y });

          const point = { x, y };
          strokeHistoryRef.current.push(point);
          if (onStrokeUpdateRef.current) onStrokeUpdateRef.current(strokeHistoryRef.current);
          lastPointRef.current = point;
        }}
        onTouchEnd={handleMouseUp}
      />

      {/* 3. Top HUD Controls Overlay */}
      <div style={{
        position: "absolute",
        top: "1.5rem",
        left: "1.5rem",
        right: "1.5rem",
        zIndex: 10,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        pointerEvents: "none"
      }}>
        {/* Left: Burmese Instruction Title Pill */}
        <div style={{
          background: "rgba(15, 23, 42, 0.85)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          borderRadius: "50px",
          padding: "0.5rem 1.2rem",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
          pointerEvents: "auto"
        }}>
          <span style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#38bdf8" }}>
            ✨ AI Air Drawing (လက်ညှိုး ၁ ချောင်းထောင်၍ စာဆွဲပါ။ လက်ဝါးဖြန့်ပြပါက စုတ်ချက်ရပ်ပါမည်)
          </span>
        </div>

        {/* Right: Quick Action Buttons (🧹 ဖျက်ရှင်းမည်) */}
        <div style={{
          display: "flex",
          gap: "0.5rem",
          pointerEvents: "auto"
        }}>
          <button 
            onClick={clearCanvas} 
            style={{ 
              background: "rgba(30, 41, 59, 0.85)",
              color: "#fde047",
              border: "1px solid rgba(253, 224, 71, 0.3)",
              padding: "0.5rem 1rem", 
              fontSize: "0.8rem",
              borderRadius: "50px",
              cursor: "pointer",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              transition: "transform 0.2s"
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.05)"}
            onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
          >
            🧹 ဖျက်ရှင်းမည်
          </button>
        </div>
      </div>

      {/* 4. Bottom Floating Toolbar over Canvas (Color Picker & AI Vision Button) */}
      <div style={{
        position: "absolute",
        bottom: "1.2rem",
        left: "1.5rem",
        right: "1.5rem",
        zIndex: 20,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        pointerEvents: "none"
      }}>
        {/* Left: Color Selection Pills */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          background: "rgba(15, 23, 42, 0.85)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.15)",
          padding: "0.4rem 0.8rem",
          borderRadius: "50px",
          pointerEvents: "auto",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)"
        }}>
          <span style={{ fontSize: "0.75rem", fontWeight: "bold", color: "#94a3b8", marginRight: "0.2rem" }}>
            အရောင်:
          </span>
          {[
            { color: "#38bdf8", name: "Blue" },
            { color: "#34d399", name: "Green" },
            { color: "#fbbf24", name: "Yellow" },
            { color: "#ffffff", name: "White" }
          ].map((c) => (
            <button
              key={c.color}
              onClick={() => {
                strokeColorRef.current = c.color;
              }}
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "50%",
                background: c.color,
                border: strokeColorRef.current === c.color ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.3)",
                cursor: "pointer",
                transition: "transform 0.2s"
              }}
              onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.2)"}
              onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
              title={c.name}
            />
          ))}

          {/* Quick Clear Icon */}
          <button
            onClick={clearCanvas}
            style={{
              background: "rgba(239, 68, 68, 0.2)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fca5a5",
              borderRadius: "50%",
              width: "26px",
              height: "26px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              marginLeft: "0.4rem"
            }}
            title="Clear Canvas 🗑️"
          >
            🗑️
          </button>
        </div>

        {/* Right: AI Vision Analysis Button */}
        {onAnalyzeDrawing && (
          <button
            onClick={onAnalyzeDrawing}
            disabled={isAnalyzingDrawing}
            style={{
              background: isAnalyzingDrawing ? "#475569" : "linear-gradient(135deg, #2563eb, #7c3aed)",
              color: "white",
              padding: "0.6rem 1.5rem",
              fontSize: "0.85rem",
              fontWeight: "bold",
              borderRadius: "50px",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              boxShadow: "0 8px 25px rgba(37, 99, 235, 0.4)",
              cursor: isAnalyzingDrawing ? "not-allowed" : "pointer",
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              pointerEvents: "auto"
            }}
            onMouseOver={(e) => { if(!isAnalyzingDrawing) e.currentTarget.style.transform = "scale(1.05)"; }}
            onMouseOut={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
          >
            <span>{isAnalyzingDrawing ? "🔄" : "📷"}</span>
            {isAnalyzingDrawing ? "ဆန်းစစ်နေသည်..." : "AI စာဆန်းစစ်မည်"}
          </button>
        )}
      </div>
    </div>
  );
};
