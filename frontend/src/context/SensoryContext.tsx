"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

type ThemeType = "blue" | "green" | "peach";

interface SensorySettings {
  theme: ThemeType;
  volume: number;
  brightness: number;
  animationSpeed: number;
  meltdownMode: boolean;
}

interface SensoryContextProps extends SensorySettings {
  setTheme: (theme: ThemeType) => void;
  setVolume: (volume: number) => void;
  setBrightness: (brightness: number) => void;
  setAnimationSpeed: (speed: number) => void;
  setMeltdownMode: (active: boolean) => void;
}

const SensoryContext = createContext<SensoryContextProps | undefined>(undefined);

export const SensoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeType>("blue");
  const [volume, setVolume] = useState<number>(50);
  const [brightness, setBrightness] = useState<number>(80);
  const [animationSpeed, setAnimationSpeed] = useState<number>(1.0);
  const [meltdownMode, setMeltdownMode] = useState<boolean>(false);

  useEffect(() => {
    // Apply changes directly to body classlist
    const body = document.body;
    body.className = ""; // clear
    if (meltdownMode) {
      body.classList.add("sensory-meltdown");
    } else {
      body.classList.add(`sensory-${theme}`);
    }

    // Apply brightness filters to document
    body.style.filter = `brightness(${brightness}%)`;
  }, [theme, meltdownMode, brightness]);

  const setTheme = (t: ThemeType) => setThemeState(t);

  return (
    <SensoryContext.Provider
      value={{
        theme,
        volume,
        brightness,
        animationSpeed,
        meltdownMode,
        setTheme,
        setVolume,
        setBrightness,
        setAnimationSpeed,
        setMeltdownMode
      }}
    >
      {children}
    </SensoryContext.Provider>
  );
};

export const useSensory = () => {
  const context = useContext(SensoryContext);
  if (!context) {
    throw new Error("useSensory must be used within a SensoryProvider");
  }
  return context;
};
