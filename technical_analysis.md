# Technical Feasibility & Architecture Design: Autism Virtual Companion

This document provides a technical assessment and proposed architecture for the AI-Based Virtual Companion for Autism Support.

---

## 1. Technical Feasibility Analysis

### A. Dual-Modal Input (Voice & Hand Gestures)
* **MediaPipe Hands (Air Drawing):** 
  * Running MediaPipe on the backend by streaming video frames will cause severe latency and high bandwidth consumption.
  * **Solution:** Run MediaPipe Hands directly in the browser/client-side using TensorFlow.js or the MediaPipe Web assembly package. Send only the 2D coordinate values $(x, y)$ of the Index Finger Tip (Landmark 8) to the canvas drawing logic.
  * **Stroke Smoothing:** Implement a smoothing algorithm (e.g., Exponential Moving Average or double exponential smoothing) in frontend JS to filter hand tremors.
* **Myanmar Speech-to-Text (STT):**
  * OpenAI Whisper has good multilingual capabilities, including Myanmar (my). However, hosting it locally for edge processing requires optimization.
  * **Solution:** For edge devices/offline use, use a quantized version of Whisper (e.g., `whisper.cpp` or ONNX runtime with Whisper Tiny). For online execution, leverage Whisper API or a self-hosted Whisper container with GPU acceleration to minimize speech-to-text response latency.

### B. Multi-Modal Emotion & Stress Tracking
* **Audio Pitch & Tone:** 
  * Extract acoustic features such as Mel-Frequency Cepstral Coefficients (MFCCs), Pitch (F0), and intensity.
  * **Solution:** Implement a lightweight audio processor in the FastAPI backend using `librosa` or `opensmile`. The audio can be captured via Web Audio API on the frontend, encoded, and sent through WebSockets/Socket.io to avoid HTTP overhead.
* **Gesture Analytics:**
  * Stress can be measured by calculating the speed, acceleration, and jitter of hand drawing strokes. If the coordinate changes show erratic movements or high-frequency tremors, the stress index increases.

---

## 2. High-Level Architecture Design

```mermaid
graph TD
    Client[Next.js / React Native Client]
    NodeJS[Node.js Gateway / Socket.io]
    FastAPI[FastAPI ML Inference Service]
    DB[(PostgreSQL)]

    Client <-->|Socket.io: Real-time Data / Audio Stream| NodeJS
    Client <-->|REST API: Auth & Profiles| NodeJS
    NodeJS <-->|Prisma ORM| DB
    NodeJS <-->|gRPC / HTTP REST| FastAPI
    Client <-->|Local Inference: MediaPipe / Whisper.cpp| Client
```

* **Node.js Gateway:** Handles WebSocket connections (Socket.io), REST endpoints, authentication, user/child profile metadata, and Prisma integration.
* **FastAPI Service:** Dedicated to heavy CPU/GPU tasks (audio feature extraction, sentiment analysis, recommendation rules, ML inference).
* **Client-side processing:** MediaPipe gesture tracking is done on-device to ensure high frame rates ($30+$ FPS) and zero network overhead.

---

## 3. Database Schema Proposal (Prisma)

Below is the proposed Prisma Schema design for the key tables:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  phoneNumber  String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  children     Child[]
}

model Child {
  id                 String         @id @default(uuid())
  parentId           String
  parent             User           @relation(fields: [parentId], references: [id], onDelete: Cascade)
  name               String
  age                Int
  sensoryPreferences Json           // Store { brightness, volume, animationSpeed, themeColor }
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt
  emotionLogs        EmotionLog[]
  activityLogs       ActivityLog[]
}

model EmotionLog {
  id           String   @id @default(uuid())
  childId      String
  child        Child    @relation(fields: [childId], references: [id], onDelete: Cascade)
  emotionType  String   // e.g., "Happy", "Sad", "Angry", "Anxious"
  anxietyLevel Float    // Normalized scale (0.0 to 1.0)
  pitchToneRef Json?    // Optional debug audio features { pitch, intensity }
  createdAt    DateTime @default(now())
}

model ActivityLog {
  id             String   @id @default(uuid())
  childId        String
  child          Child    @relation(fields: [childId], references: [id], onDelete: Cascade)
  activityType   String   // e.g., "AirDrawing", "Storytelling", "BreathingExercise"
  completionRate Float    // percentage (e.g. 0.85)
  duration       Int      // duration in seconds
  createdAt      DateTime @default(now())
}
```

---

## 4. Key Implementation Steps

1. **Phase 1: Project Initialization**
   * Structure directory: `/frontend` (Next.js) and `/backend-node` (Express/Prisma) and `/backend-ai` (FastAPI).
2. **Phase 2: Local Gesture Tracking (POC)**
   * Build the Air Drawing canvas with MediaPipe Hands integration on the frontend.
3. **Phase 3: Database & Auth Setup**
   * Deploy PostgreSQL, run Prisma migrations, and set up caregiver/child relation endpoints.
4. **Phase 4: Real-time Communication & Audio Stream**
   * Configure Socket.io server to stream speech audio chunks to the AI service.
5. **Phase 5: Sensory & Recommendation Engine**
   * Integrate rule-based UI updates (calming pastel theme transition) on the frontend.
