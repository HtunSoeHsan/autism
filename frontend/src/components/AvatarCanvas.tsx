"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Loader2 } from "lucide-react";
import { GLTFLoader, GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

interface AvatarProps {
  activeAnimation: string | null;
  animationSequence?: string[];
  onAnimationComplete?: () => void;
  onQueueProgress?: (currentIndex: number, total: number, currentAnim: string) => void;
  avatarUrl: string;
  animationBaseUrl: string;
}

function adaptClipToScene(clip: THREE.AnimationClip, scene: THREE.Object3D): THREE.AnimationClip {
  const cloned = clip.clone();

  const sceneNodes = new Map<string, string>();
  scene.traverse((node) => {
    if (node.name) {
      sceneNodes.set(node.name, node.name);
      sceneNodes.set(node.name.toLowerCase(), node.name);
      const bareName = node.name.replace(/^(armature[\/\|:_]?|mixamorig[\/\|:_]?)/i, "").toLowerCase();
      if (bareName) sceneNodes.set(bareName, node.name);
    }
  });

  const adaptedTracks: THREE.KeyframeTrack[] = [];

  cloned.tracks.forEach((track) => {
    const dotIndex = track.name.lastIndexOf(".");
    if (dotIndex === -1) return;

    const propertyName = track.name.substring(dotIndex + 1);
    const rawPath = track.name.substring(0, dotIndex);

    const cleanPath = rawPath.replace(/^(Armature[\/\|:]?|mixamorig:?)/i, "");
    const lowerRaw = rawPath.toLowerCase();
    const lowerClean = cleanPath.toLowerCase();

    const targetName = 
      sceneNodes.get(rawPath) || 
      sceneNodes.get(cleanPath) || 
      sceneNodes.get(lowerRaw) || 
      sceneNodes.get(lowerClean);

    if (!targetName) return;

    if (propertyName === "scale") return;

    const isHips = targetName.toLowerCase().includes("hips");
    if ((propertyName === "position" || propertyName === "translation") && !isHips) {
      return;
    }

    // 3. Lock Avatar 100% strictly centered: Zero out horizontal X and Z root displacement
    if (isHips && (propertyName === "position" || propertyName === "translation")) {
      const posTrack = track.clone() as THREE.VectorKeyframeTrack;
      const values = posTrack.values;
      
      for (let i = 0; i < values.length; i += 3) {
        values[i] = 0;     // Lock X to center (prevent left/right drift)
        values[i + 2] = 0; // Lock Z to center (prevent forward/backward drift)

        // Scale Y down if in centimeters (keeps vertical jumping/bobbing)
        if (Math.abs(values[i + 1]) > 10.0) {
          values[i + 1] *= 0.01;
        }
      }
      posTrack.name = `${targetName}.${propertyName}`;
      adaptedTracks.push(posTrack);
      return;
    }

    track.name = `${targetName}.${propertyName}`;
    adaptedTracks.push(track);
  });

  cloned.tracks = adaptedTracks;
  return cloned;
}

function Avatar({ activeAnimation, animationSequence, onAnimationComplete, onQueueProgress, avatarUrl, animationBaseUrl }: AvatarProps) {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF(avatarUrl);

  const animationCache = useRef<Record<string, THREE.AnimationClip>>({});
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const [sequenceIndex, setSequenceIndex] = useState(0);

  useEffect(() => {
    if (scene) {
      mixerRef.current = new THREE.AnimationMixer(scene);
    }
    return () => {
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
    };
  }, [scene]);

  useFrame((state, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(delta);
    } else if (group.current) {
      const elapsed = state.clock.getElapsedTime();
      group.current.position.y = Math.sin(elapsed * 2) * 0.03;
      group.current.rotation.y = Math.sin(elapsed * 0.5) * 0.02;
    }
  });

  const playClip = useCallback((clip: THREE.AnimationClip, isLooping = true, onFinished?: () => void) => {
    if (!mixerRef.current || !scene) return;

    if (activeActionRef.current) {
      activeActionRef.current.fadeOut(0.3);
    }

    const adaptedClip = adaptClipToScene(clip, scene);
    const action = mixerRef.current.clipAction(adaptedClip);

    action.reset();
    if (isLooping) {
      action.setLoop(THREE.LoopRepeat, Infinity);
    } else {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;

      const durationMs = clip.duration * 1000;
      setTimeout(() => {
        if (onFinished) onFinished();
      }, Math.max(1200, durationMs));
    }

    action.fadeIn(0.2).play();
    activeActionRef.current = action;
  }, [scene]);

  const loadAndPlay = useCallback((animTarget: string, isLooping = true, onFinished?: () => void) => {
    if (animationCache.current[animTarget]) {
      playClip(animationCache.current[animTarget], isLooping, onFinished);
      return;
    }

    let primaryUrl = animTarget;
    if (animTarget.startsWith("/assets/")) {
      primaryUrl = `http://localhost:4001${animTarget}`;
    } else if (!animTarget.startsWith("http://") && !animTarget.startsWith("https://") && !animTarget.startsWith("/")) {
      primaryUrl = `${animationBaseUrl}/${animTarget}.glb`;
    }

    const cleanName = animTarget.split("/").pop()?.replace(".glb", "") || animTarget;
    const fallbackUrl = `/animations/${cleanName}.glb`;

    const loader = new GLTFLoader();
    loader.load(
      primaryUrl,
      (gltf: GLTF) => {
        if (gltf.animations && gltf.animations.length > 0) {
          const clip = gltf.animations[0];
          animationCache.current[animTarget] = clip;
          playClip(clip, isLooping, onFinished);
        }
      },
      undefined,
      () => {
        loader.load(
          fallbackUrl,
          (gltfFallback: GLTF) => {
            if (gltfFallback.animations && gltfFallback.animations.length > 0) {
              const clip = gltfFallback.animations[0];
              animationCache.current[animTarget] = clip;
              playClip(clip, isLooping, onFinished);
            }
          },
          undefined,
          (err2) => {
            console.warn(`Animation clip "${animTarget}" load error:`, err2);
            if (onFinished) onFinished();
          }
        );
      }
    );
  }, [animationBaseUrl, playClip]);

  useEffect(() => {
    if (animationSequence && animationSequence.length > 0) {
      setSequenceIndex(0);
    }
  }, [animationSequence]);

  useEffect(() => {
    if (!scene) return;

    if (animationSequence && animationSequence.length > 0) {
      const targetAnim = animationSequence[sequenceIndex];
      if (targetAnim) {
        if (onQueueProgress) {
          onQueueProgress(sequenceIndex + 1, animationSequence.length, targetAnim);
        }
        loadAndPlay(targetAnim, false, () => {
          if (sequenceIndex + 1 < animationSequence.length) {
            setSequenceIndex(prev => prev + 1);
          } else {
            if (onAnimationComplete) onAnimationComplete();
          }
        });
      }
    } else if (activeAnimation) {
      loadAndPlay(activeAnimation, true);
    } else if (activeActionRef.current && mixerRef.current) {
      mixerRef.current.stopAllAction();
      activeActionRef.current = null;
    }
  }, [scene, activeAnimation, animationSequence, sequenceIndex, loadAndPlay, onAnimationComplete, onQueueProgress]);

  useEffect(() => {
    if (!scene) return;

    // Reset scene transform to defaults
    scene.scale.set(1, 1, 1);
    scene.position.set(0, 0, 0);
    scene.rotation.set(0, 0, 0);

    // 1. Locate Hips and Head bones for bone-anchored precision
    let hipsNode: THREE.Object3D | null = null;
    let headNode: THREE.Object3D | null = null;

    scene.traverse((child) => {
      const lowerName = child.name.toLowerCase();
      if (!hipsNode && lowerName.includes("hips")) {
        hipsNode = child;
      }
      if (!headNode && (lowerName.includes("head") || lowerName.includes("neck"))) {
        headNode = child;
      }
    });

    scene.updateMatrixWorld(true);

    if (hipsNode) {
      const hipsWorld = new THREE.Vector3();
      (hipsNode as THREE.Object3D).getWorldPosition(hipsWorld);

      let spineHeight = 0.85;
      if (headNode) {
        const headWorld = new THREE.Vector3();
        (headNode as THREE.Object3D).getWorldPosition(headWorld);
        const dist = headWorld.y - hipsWorld.y;
        if (dist > 0.1 && dist < 10) {
          spineHeight = dist;
        }
      }

      // Target Spine-to-Head distance is normalized to 0.8 meters
      const targetSpineDist = 0.8;
      const scaleFactor = targetSpineDist / spineHeight;
      scene.scale.setScalar(scaleFactor);

      // Lock Hips Bone EXACTLY to Y = -0.1 (chest & upper body perfectly centered on camera [0, 0, 0])
      scene.position.set(
        -hipsWorld.x * scaleFactor,
        -hipsWorld.y * scaleFactor - 0.1,
        -hipsWorld.z * scaleFactor
      );
    } else {
      // Fallback to Geometry Bounding Box for non-rigged models
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      const targetHeight = 1.75;
      const currentHeight = size.y > 0.1 ? size.y : 1.75;
      const scaleFactor = targetHeight / currentHeight;
      scene.scale.setScalar(scaleFactor);
      scene.position.set(
        -center.x * scaleFactor,
        -center.y * scaleFactor,
        -center.z * scaleFactor
      );
    }
  }, [scene]);

  return (
    <group ref={group} dispose={null} position={[0, 0, 0]} scale={[1, 1, 1]}>
      <primitive object={scene} />
    </group>
  );
}

interface AvatarCanvasProps {
  activeAnimation?: string | null;
  animationSequence?: string[];
  onAnimationComplete?: () => void;
  onQueueProgress?: (currentIndex: number, total: number, currentAnim: string) => void;
  avatarUrl?: string;
  animationBaseUrl?: string;
}

const DEFAULT_AVATAR_URL = "/models/avatar.glb";
const DEFAULT_ANIM_BASE = "http://localhost:4001/assets/animations";

export default function AvatarCanvas({
  activeAnimation = null,
  animationSequence,
  onAnimationComplete,
  onQueueProgress,
  avatarUrl = DEFAULT_AVATAR_URL,
  animationBaseUrl = DEFAULT_ANIM_BASE
}: AvatarCanvasProps) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative h-full w-full bg-[#050914] bg-[radial-gradient(circle_at_50%_45%,_#1e1b4e_0%,_#0a1122_55%,_#030610_100%)] overflow-hidden rounded-2xl border border-indigo-900/40 shadow-2xl">
      {/* Studio Radial Spotlight Glow Backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,_rgba(99,102,241,0.25)_0%,_transparent_60%)] pointer-events-none z-0" />

      {/* Soft Ambient Pedestal Shadow/Glow under Avatar */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-64 h-12 bg-indigo-500/20 blur-xl rounded-full pointer-events-none z-0" />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#050914] z-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="text-xs font-semibold text-slate-400">Loading 3D Avatar Engine...</span>
        </div>
      )}

      <Canvas camera={{ position: [0, 0, 2.5], fov: 44 }} gl={{ alpha: true }} shadows className="h-full w-full z-10 relative">
        {/* 1. Ambient & Hemisphere Fill Lighting */}
        <ambientLight intensity={1.9} />
        <hemisphereLight args={["#ffffff", "#1e1b4b", 1.3]} />

        {/* 2. Key Front Studio Light (Directly illuminates face and body) */}
        <directionalLight position={[0, 4, 5]} intensity={2.6} castShadow />

        {/* 3. Soft Warm Side Fill Light */}
        <directionalLight position={[4, 2, 4]} intensity={1.5} color="#fff1e6" />

        {/* 4. Cool Blue Rim Backlight (Separates avatar from dark background) */}
        <directionalLight position={[-4, 4, -4]} intensity={1.4} color="#a5b4fc" />

        <Avatar
          key={avatarUrl}
          activeAnimation={activeAnimation}
          animationSequence={animationSequence}
          onAnimationComplete={onAnimationComplete}
          onQueueProgress={onQueueProgress}
          avatarUrl={avatarUrl}
          animationBaseUrl={animationBaseUrl}
        />

        <OrbitControls 
          enableZoom={true} 
          enablePan={false} 
          minDistance={1.0} 
          maxDistance={4.2} 
          target={[0, 0, 0]} 
          maxPolarAngle={Math.PI / 2 + 0.1}
        />
      </Canvas>
    </div>
  );
}
