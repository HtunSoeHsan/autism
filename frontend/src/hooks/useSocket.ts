"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

const SOCKET_URL = "http://localhost:4001";

export const useSocket = (childId: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [crisisAlert, setCrisisAlert] = useState<{ message: string; anxietyLevel: number } | null>(null);
  const [routineAlarm, setRoutineAlarm] = useState<{ taskId: string; title: string; icon: string; time: string } | null>(null);

  useEffect(() => {
    if (!childId) return;

    // Connect to Socket.io gateway
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      console.log("Connected to Gateway WebSocket");
      socket.emit("join_session", childId);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    // Meltdown Warning handler
    socket.on("crisis_alert", (alert: { message: string; anxietyLevel: number }) => {
      setCrisisAlert(alert);
    });

    // Routine Alarm Alert
    socket.on("routine_alarm", (alarm: any) => {
      setRoutineAlarm(alarm);
    });

    return () => {
      socket.disconnect();
    };
  }, [childId]);

  const sendStateUpdate = (emotionType: string, anxietyLevel: number) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit("child_state_update", {
        childId,
        emotionType,
        anxietyLevel
      });
    }
  };

  return { isConnected, crisisAlert, routineAlarm, setRoutineAlarm, sendStateUpdate };
};
