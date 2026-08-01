"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Loader2 } from "lucide-react";
import { GLTFLoader, GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

interface AvatarProps {
  activeAnimation: string | null;
  onAnimationComplete?: () => void;
}

function Avatar({ activeAnimation, onAnimationComplete }: AvatarProps) {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF("/models/avatar.glb");

  const animationCache = useRef<Record<string, THREE.AnimationClip>>({});
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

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
      group.current.position.y = -1.0 + Math.sin(elapsed * 2) * 0.03;
      group.current.rotation.y = Math.sin(elapsed * 0.5) * 0.02;
    }
  });

  useEffect(() => {
    if (scene) {
      scene.scale.set(1, 1, 1);
      scene.position.set(0, 0, 0);

      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      const targetHeight = 1.85;
      const currentHeight = size.y;

      if (currentHeight > 0) {
        const scaleFactor = targetHeight / currentHeight;
        scene.scale.setScalar(scaleFactor);
        scene.position.set(
          -center.x * scaleFactor,
          -box.min.y * scaleFactor,
          -center.z * scaleFactor
        );
      }
    }
  }, [scene]);

  const playClip = useCallback((clip: THREE.AnimationClip) => {
    if (!mixerRef.current) return;

    if (activeActionRef.current) {
      activeActionRef.current.fadeOut(0.2);
    }

    const action = mixerRef.current.clipAction(clip);
    action.reset();
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;

    const handleFinished = (e: any) => {
      if (e.action === action) {
        mixerRef.current?.removeEventListener("finished", handleFinished);
        if (onAnimationComplete) {
          onAnimationComplete();
        }
      }
    };

    mixerRef.current.addEventListener("finished", handleFinished);
    action.fadeIn(0.2).play();
    activeActionRef.current = action;
  }, [onAnimationComplete]);

  const loadAndPlay = useCallback((animName: string) => {
    if (animationCache.current[animName]) {
      playClip(animationCache.current[animName]);
      return;
    }

    const loader = new GLTFLoader();
    const animUrl = `/animations/${animName}.glb`;

    loader.load(
      animUrl,
      (gltf: GLTF) => {
        if (gltf.animations && gltf.animations.length > 0) {
          const clip = gltf.animations[0];
          animationCache.current[animName] = clip;
          playClip(clip);
        }
      },
      undefined,
      (error) => {
        console.warn(`Fallback for animation clip "${animName}":`, error);
      }
    );
  }, [playClip]);

  useEffect(() => {
    if (activeAnimation) {
      loadAndPlay(activeAnimation);
    } else if (activeActionRef.current) {
      activeActionRef.current.fadeOut(0.3);
      activeActionRef.current = null;
    }
  }, [activeAnimation, loadAndPlay]);

  return (
    <group ref={group} dispose={null} position={[0, -1, 0]} scale={[0.85, 0.85, 0.85]}>
      <primitive object={scene} />
    </group>
  );
}

useGLTF.preload("/models/avatar.glb");

interface AvatarCanvasProps {
  activeAnimation: string | null;
  onAnimationComplete?: () => void;
}

export default function AvatarCanvas({ activeAnimation, onAnimationComplete }: AvatarCanvasProps) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative h-full w-full bg-slate-950 overflow-hidden rounded-2xl border border-slate-800/80 shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-indigo-950/20 pointer-events-none z-10" />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 z-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="text-xs font-semibold text-slate-400">Loading 3D Avatar Engine...</span>
        </div>
      )}

      <Canvas camera={{ position: [0, -0.1, 2.6], fov: 45 }} shadows className="h-full w-full">
        <color attach="background" args={["#030712"]} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} />
        <directionalLight position={[-5, 5, -5]} intensity={0.5} color="#818cf8" />
        <Avatar activeAnimation={activeAnimation} onAnimationComplete={onAnimationComplete} />
      </Canvas>
    </div>
  );
}
