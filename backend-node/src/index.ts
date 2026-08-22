import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import multer from "multer";
import path from "path";
import fs from "fs";
import { initTelegramBot, sendTelegramAlert } from "./services/telegramBot";

dotenv.config();

const prisma = new PrismaClient();

// Auto-seed default developer child profile to prevent foreign key errors
async function seedDefaultChild() {
  try {
    const defaultEmail = "caregiver@companion.com";
    const user = await prisma.user.upsert({
      where: { email: defaultEmail },
      update: {},
      create: {
        email: defaultEmail,
        passwordHash: "$2b$10$defaultpasswordhashplaceholder",
        phoneNumber: "+95912345678"
      }
    });

    await prisma.child.upsert({
      where: { id: "sample-child-id-123" },
      update: {},
      create: {
        id: "sample-child-id-123",
        parentId: user.id,
        name: "Aung Aung",
        age: 7,
        sensoryPreferences: {
          brightness: 80,
          volume: 50,
          animationSpeed: 1.0,
          themeColor: "pastel-blue"
        }
      }
    });
    console.log("Default development child profile ('sample-child-id-123') ensured in database.");
  } catch (err: any) {
    console.error("Warning: Seeding default child failed:", err.message);
  }
}
seedDefaultChild();
initTelegramBot(prisma);
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Static file serving for GLB assets
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
app.use("/assets", express.static(UPLOADS_DIR));

// Cloudflare R2 Object Storage Credentials
const R2_ACCOUNT_ID = process.env.CLOUDFLARE_R2_ACCOUNT_ID || "";
const R2_ACCESS_KEY_ID = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || "";
const R2_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || "";
const R2_BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME || "autism-media";
const R2_PUBLIC_DOMAIN = process.env.CLOUDFLARE_R2_PUBLIC_URL || "";

// Ensure media uploads directory exists
const MEDIA_UPLOADS_DIR = path.join(UPLOADS_DIR, "media");
if (!fs.existsSync(MEDIA_UPLOADS_DIR)) {
  fs.mkdirSync(MEDIA_UPLOADS_DIR, { recursive: true });
}
app.use("/uploads", express.static(UPLOADS_DIR));

// Multer storage config
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(UPLOADS_DIR, "avatars")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});
const animationStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(UPLOADS_DIR, "animations")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".glb";
    cb(null, `anim_${Date.now()}${ext}`);
  }
});
const mediaStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, MEDIA_UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `media_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const uploadAvatar = multer({ storage: avatarStorage });
const uploadAnimation = multer({ storage: animationStorage });
const uploadMedia = multer({ storage: mediaStorage });

// REST APIs
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", service: "autism-companion-gateway" });
});

// Create caregiver user and child profile placeholder
app.post("/api/setup", async (req, res) => {
  const { email, passwordHash, childName, childAge } = req.body;
  try {
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        phoneNumber: "+95912345678"
      }
    });

    const child = await prisma.child.create({
      data: {
        parentId: user.id,
        name: childName,
        age: parseInt(childAge) || 7,
        sensoryPreferences: {
          brightness: 80,
          volume: 50,
          animationSpeed: 1.0,
          themeColor: "pastel-blue"
        }
      }
    });

    res.json({ success: true, user, child });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get caregiver dashboard data (EmotionLogs & ActivityLogs)
app.get("/api/caregiver/dashboard/:childId", async (req, res) => {
  const { childId } = req.params;
  try {
    const emotionLogs = await prisma.emotionLog.findMany({
      where: { childId },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    const activityLogs = await prisma.activityLog.findMany({
      where: { childId },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    res.json({ emotionLogs, activityLogs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Save direct logs
app.post("/api/logs/emotion", async (req, res) => {
  const { childId, emotionType, anxietyLevel, pitchToneRef } = req.body;
  try {
    const log = await prisma.emotionLog.create({
      data: {
        childId,
        emotionType,
        anxietyLevel: parseFloat(anxietyLevel) || 0.0,
        pitchToneRef
      }
    });
    res.json({ success: true, log });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/logs/activity", async (req, res) => {
  const { childId, activityType, completionRate, duration } = req.body;
  try {
    const log = await prisma.activityLog.create({
      data: {
        childId,
        activityType,
        completionRate: parseFloat(completionRate) || 1.0,
        duration: parseInt(duration) || 0
      }
    });
    res.json({ success: true, log });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analyze recorded speech using FastAPI AI engine and store logs
app.post("/api/analyze-speech", async (req, res) => {
  const { childId, audioBase64, transcription } = req.body;
  if (!childId || !audioBase64) {
    return res.status(400).json({ success: false, error: "Missing childId or audioBase64" });
  }

  try {
    // 1. Forward request to FastAPI AI service
    const aiResponse = await fetch("http://localhost:8002/analyze-audio-emotion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        audio_base64: audioBase64,
        transcription: transcription || ""
      })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI service failure: ${errText}`);
    }

    const aiResult = (await aiResponse.json()) as {
      transcription?: string;
      emotion: string;
      anxiety_level: number;
      pitch_hz: number;
      intensity_db: number;
      explanation: string;
    };

    // 2. Save emotion analysis in the database
    const log = await prisma.emotionLog.create({
      data: {
        childId,
        emotionType: aiResult.emotion,
        anxietyLevel: aiResult.anxiety_level,
        pitchToneRef: {
          pitch: aiResult.pitch_hz,
          intensity: aiResult.intensity_db,
          explanation: aiResult.explanation,
          transcription: aiResult.transcription || ""
        }
      }
    });

    // 3. Sync update to Caregiver Portal
    io.to(childId).emit("caregiver_dashboard_update", {
      childId,
      emotionType: aiResult.emotion,
      anxietyLevel: aiResult.anxiety_level,
      timestamp: new Date()
    });

    // 4. Crisis check and alert triggering
    if (aiResult.anxiety_level >= 0.75) {
      io.to(childId).emit("crisis_alert", {
        childId,
        anxietyLevel: aiResult.anxiety_level,
        message: `Meltdown Warning! High stress detected: "${aiResult.explanation}"`
      });
    }

    res.json({ success: true, log, aiResult });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/analyze-drawing", async (req, res) => {
  const { imageBase64 } = req.body;
  if (!imageBase64) {
    return res.status(400).json({ success: false, error: "Missing imageBase64" });
  }

  try {
    const aiResponse = await fetch("http://localhost:8002/api/analyze-drawing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: imageBase64 })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI service failure: ${errText}`);
    }

    const aiResult = (await aiResponse.json()) as {
      detected_object: string;
      feedback: string;
    };

    res.json({ success: true, aiResult });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/classify-intent", async (req, res) => {
  const { text } = req.body;
  try {
    const aiResponse = await fetch("http://localhost:8002/api/classify-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text || "" })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI intent service failure: ${errText}`);
    }

    const data = await aiResponse.json();
    res.json({ success: true, ...(data && typeof data === 'object' ? data : { data }) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/tts", async (req, res) => {
  const { text } = req.body;
  try {
    const aiResponse = await fetch("http://localhost:8002/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text || "" })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI TTS service failure: ${errText}`);
    }

    const data = await aiResponse.json();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- CHAT HISTORY PERSISTENCE ENDPOINTS ---
app.get("/api/children/:childId/chat-history", async (req, res) => {
  try {
    const { childId } = req.params;
    const messages = await prisma.chatMessage.findMany({
      where: { childId },
      orderBy: { createdAt: "asc" },
      take: 50
    });
    res.json({ success: true, messages });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/children/:childId/chat-history", async (req, res) => {
  try {
    const { childId } = req.params;
    const { sender, text, emotion, isDangerous, aiResponse, alertType } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: "Text is required" });
    }
    const message = await prisma.chatMessage.create({
      data: {
        childId,
        sender: sender || "child",
        text: text.trim(),
        emotion: emotion || null
      }
    });

    // If marked as dangerous during chat, automatically trigger urgent alert & Telegram push notification
    if (isDangerous && sender === "child") {
      try {
        const alert = await prisma.caregiverAlert.create({
          data: {
            childId,
            alertType: alertType || "DANGEROUS_CONTENT",
            anxietyScore: 0.95,
            severity: "CRITICAL",
            triggeredMessage: text.trim(),
            aiResponse: aiResponse || null,
            isTelegramNotified: false
          }
        });
        const notified = await sendTelegramAlert(childId, alertType || "DANGEROUS_CONTENT", text.trim(), aiResponse || "", "CRITICAL");
        if (notified) {
          await prisma.caregiverAlert.update({ where: { id: alert.id }, data: { isTelegramNotified: true } });
        }
      } catch (err) {
        console.error("Auto Telegram alert error:", err);
      }
    }

    res.json({ success: true, message });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- TELEGRAM PAIRING & CRISIS ALERT ENDPOINTS ---
app.post("/api/parents/telegram-pairing-code", async (req, res) => {
  try {
    const { parentId } = req.body;
    let user = null;

    if (parentId) {
      user = await prisma.user.findUnique({ where: { id: parentId } });
    }
    if (!user) {
      user = await prisma.user.findFirst();
    }
    if (!user) {
      return res.status(404).json({ success: false, error: "Parent user not found" });
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const pairingCode = `AUT-${randomNum}`;
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: {
        telegramPairCode: pairingCode,
        telegramPairExpiry: expiry
      }
    });

    const botUsername = process.env.TELEGRAM_BOT_USERNAME || "AutismCaregiverAssistantBot";
    const deepLink = `https://t.me/${botUsername}?start=pair_${pairingCode}`;

    res.json({
      success: true,
      pairingCode,
      botUsername,
      deepLink,
      expiresInMinutes: 10
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/parents/telegram-link-by-code", async (req, res) => {
  try {
    const { code, chatId } = req.body;
    if (!code || !chatId) {
      return res.status(400).json({ success: false, error: "code and chatId required" });
    }

    const formattedCode = code.toUpperCase().trim();
    const parentUser = await prisma.user.findFirst({
      where: {
        telegramPairCode: formattedCode,
        telegramPairExpiry: { gt: new Date() }
      },
      include: { children: true }
    });

    if (!parentUser) {
      return res.json({ success: false, error: "EXPIRED_OR_INVALID_CODE" });
    }

    await prisma.user.update({
      where: { id: parentUser.id },
      data: {
        telegramChatId: chatId.toString(),
        telegramPairCode: null,
        telegramPairExpiry: null,
        isTelegramAlertEnabled: true
      }
    });

    const childNames = parentUser.children.map(c => c.name).join(", ") || "သင့်ကလေး";
    res.json({ success: true, childNames });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/parents/telegram-parent-context", async (req, res) => {
  try {
    const { chatId } = req.body;
    if (!chatId) {
      return res.status(400).json({ success: false, error: "chatId required" });
    }

    const parentUser = await prisma.user.findUnique({
      where: { telegramChatId: chatId.toString() },
      include: { children: true }
    });

    if (!parentUser) {
      return res.json({ success: false, isLinked: false });
    }

    let targetChildren = parentUser.children;
    if (!targetChildren || targetChildren.length === 0) {
      targetChildren = await prisma.child.findMany();
    } else {
      const allChildren = await prisma.child.findMany();
      for (const c of allChildren) {
        if (!targetChildren.some(existing => existing.id === c.id)) {
          targetChildren.push(c);
        }
      }
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const childrenData = [];
    for (const child of targetChildren) {
      const activities = await prisma.activityLog.findMany({
        where: { childId: child.id, createdAt: { gte: todayStart } },
        take: 10
      });
      const emotions = await prisma.emotionLog.findMany({
        where: { childId: child.id, createdAt: { gte: todayStart } },
        take: 10
      });
      const chatMessages = await prisma.chatMessage.findMany({
        where: { childId: child.id, createdAt: { gte: todayStart } },
        take: 15,
        orderBy: { createdAt: "desc" }
      });
      const alerts = await prisma.caregiverAlert.findMany({
        where: { childId: child.id, createdAt: { gte: todayStart } },
        take: 5
      });

      childrenData.push({
        child_id: child.id,
        child_name: child.name,
        activities,
        emotions,
        chat_messages: chatMessages,
        alerts
      });
    }

    res.json({ success: true, isLinked: true, children: childrenData });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/parents/telegram-status", async (req, res) => {
  try {
    const { parentId } = req.query;
    let user = null;
    if (parentId && typeof parentId === "string") {
      user = await prisma.user.findUnique({ where: { id: parentId } });
    }
    if (!user) {
      user = await prisma.user.findFirst();
    }
    if (!user) {
      return res.json({ success: true, isLinked: false });
    }

    res.json({
      success: true,
      isLinked: !!user.telegramChatId,
      telegramChatId: user.telegramChatId ? `${user.telegramChatId.substring(0, 4)}****` : null,
      isAlertEnabled: user.isTelegramAlertEnabled
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/alerts/crisis-trigger", async (req, res) => {
  try {
    const { childId, alertType, triggeredMessage, aiResponse, severity } = req.body;
    if (!childId || !triggeredMessage) {
      return res.status(400).json({ success: false, error: "childId and triggeredMessage required" });
    }

    const alert = await prisma.caregiverAlert.create({
      data: {
        childId,
        alertType: alertType || "DANGEROUS_CONTENT",
        anxietyScore: 0.95,
        severity: severity || "CRITICAL",
        triggeredMessage,
        aiResponse: aiResponse || null,
        isTelegramNotified: false
      }
    });

    const isNotified = await sendTelegramAlert(
      childId,
      alertType || "DANGEROUS_CONTENT",
      triggeredMessage,
      aiResponse || "",
      severity || "CRITICAL"
    );

    if (isNotified) {
      await prisma.caregiverAlert.update({
        where: { id: alert.id },
        data: { isTelegramNotified: true }
      });
    }

    res.json({ success: true, alert, isNotified });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- TEACHER AUTHENTICATION HELPERS ---
const JWT_SECRET = process.env.JWT_SECRET || "default_super_secret_key_123456";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [salt, hash] = storedHash.split(":");
    const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
    return hash === checkHash;
  } catch (e) {
    return false;
  }
}

function generateToken(userId: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}

function verifyToken(token: string): string | null {
  try {
    const [header, payload, signature] = token.split(".");
    const expectedSignature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${payload}`).digest("base64url");
    if (signature !== expectedSignature) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (data.exp < Date.now()) return null;
    return data.userId;
  } catch (err) {
    return null;
  }
}

// Authentication Middleware
function authenticate(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized access token required" });
  }
  const token = authHeader.split(" ")[1];
  const userId = verifyToken(token);
  if (!userId) return res.status(401).json({ error: "Invalid or expired token" });
  req.userId = userId;
  next();
}

// --- AUTH API ENDPOINTS ---
app.post("/api/auth/register", async (req, res) => {
  const { email, password, phoneNumber } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Missing email or password" });
  try {
    const cleanEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) return res.status(400).json({ error: `Email "${cleanEmail}" ဖြင့် အကောင့်ပြုလုပ်ထားပြီး ဖြစ်ပါသည်။ ကျေးဇူးပြု၍ Login ဝင်ပါ` });

    const passwordHash = hashPassword(password);
    const user = await prisma.user.create({
      data: { email: cleanEmail, passwordHash, phoneNumber }
    });
    const token = generateToken(user.id);
    res.json({ success: true, token, user: { id: user.id, email: user.email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Missing email or password" });
  try {
    const cleanEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = generateToken(user.id);
    res.json({ success: true, token, user: { id: user.id, email: user.email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/auth/me", authenticate, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ success: true, user: { id: user.id, email: user.email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Real-time Username Uniqueness Checker API
app.get("/api/caregiver/check-username", async (req, res) => {
  const { username, excludeChildId } = req.query;
  if (!username || typeof username !== "string") {
    return res.status(400).json({ available: false, error: "Missing username parameter" });
  }
  try {
    const cleanUsername = username.trim().toLowerCase();
    const existing = await prisma.child.findFirst({
      where: {
        username: { equals: cleanUsername, mode: "insensitive" },
        ...(excludeChildId ? { id: { not: String(excludeChildId) } } : {})
      }
    });

    if (existing) {
      return res.json({ available: false, message: `Username "${cleanUsername}" ထပ်နေပါသည်။ အခြား username ရွေးချယ်ပါ` });
    }
    res.json({ available: true, message: `Username "${cleanUsername}" အသုံးပြုနိုင်ပါသည်` });
  } catch (err: any) {
    res.status(500).json({ available: false, error: err.message });
  }
});

// --- CHILD PROFILES MANAGEMENT APIs ---
app.get("/api/caregiver/children", authenticate, async (req: any, res) => {
  try {
    const children = await prisma.child.findMany({
      where: { parentId: req.userId }
    });
    res.json({ success: true, children });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/caregiver/child", authenticate, async (req: any, res) => {
  const {
    name, username, password, age, sensoryPreferences,
    autismLevel, communicationLevel, triggers, calmingStrategies,
    likes, dislikes, medications, allergies, therapyTypes,
    emergencyContact, notes
  } = req.body;
  if (!name || !age) return res.status(400).json({ error: "Missing child name or age" });
  try {
    let passwordHash: string | undefined;
    let cleanUsername: string | null = null;

    if (username && username.trim()) {
      cleanUsername = username.trim().toLowerCase();
      // Case-insensitive username uniqueness check across all children
      const existing = await prisma.child.findFirst({
        where: {
          username: { equals: cleanUsername, mode: "insensitive" }
        }
      });
      if (existing) {
        return res.status(400).json({
          error: `Username "${cleanUsername}" ကို အခြားကလေးအကောင့်တစ်ခုတွင် သုံးထားပြီး ဖြစ်ပါသည်။ ကျေးဇူးပြု၍ အခြား username ရွေးပါ`
        });
      }
      if (password) {
        passwordHash = hashPassword(password);
      }
    }

    const child = await prisma.child.create({
      data: {
        parentId: req.userId,
        name,
        username: cleanUsername,
        passwordHash: passwordHash || null,
        age: parseInt(age) || 7,
        sensoryPreferences: sensoryPreferences || {
          soundSensitivity: "medium",
          colorPreference: "cool",
          avatarType: "bear",
          interests: []
        },
        autismLevel: autismLevel ? parseInt(autismLevel) : null,
        communicationLevel: communicationLevel || null,
        triggers: Array.isArray(triggers) ? triggers : [],
        calmingStrategies: Array.isArray(calmingStrategies) ? calmingStrategies : [],
        likes: Array.isArray(likes) ? likes : [],
        dislikes: Array.isArray(dislikes) ? dislikes : [],
        medications: Array.isArray(medications) ? medications : [],
        allergies: Array.isArray(allergies) ? allergies : [],
        therapyTypes: Array.isArray(therapyTypes) ? therapyTypes : [],
        emergencyContact: emergencyContact || null,
        notes: notes || null
      }
    });
    res.json({ success: true, child });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update child profile with Username Uniqueness Validation
app.put("/api/caregiver/child/:id", authenticate, async (req: any, res) => {
  const { id } = req.params;
  const {
    name, username, password, age, sensoryPreferences,
    autismLevel, communicationLevel, triggers, calmingStrategies,
    likes, dislikes, medications, allergies, therapyTypes,
    emergencyContact, notes, allowedGames, dailyTimeLimit, bedtimeLock
  } = req.body;
  try {
    const existing = await prisma.child.findUnique({ where: { id } });
    if (!existing || existing.parentId !== req.userId) {
      return res.status(404).json({ error: "Child not found or unauthorized" });
    }

    let cleanUsername: string | undefined = undefined;
    let passwordHash: string | undefined = undefined;

    if (username !== undefined && username.trim()) {
      cleanUsername = username.trim().toLowerCase();
      // Check username uniqueness excluding current child
      const duplicateUsername = await prisma.child.findFirst({
        where: {
          username: { equals: cleanUsername, mode: "insensitive" },
          id: { not: id }
        }
      });
      if (duplicateUsername) {
        return res.status(400).json({
          error: `Username "${cleanUsername}" ကို အခြားကလေးအကောင့်တစ်ခုတွင် သုံးထားပြီး ဖြစ်ပါသည်။ ကျေးဇူးပြု၍ အခြား username ရွေးပါ`
        });
      }
    }

    if (password && password !== "••••••••") {
      passwordHash = hashPassword(password);
    }

    const child = await prisma.child.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(cleanUsername !== undefined && { username: cleanUsername }),
        ...(passwordHash !== undefined && { passwordHash }),
        ...(age && { age: parseInt(age) }),
        ...(sensoryPreferences && { sensoryPreferences }),
        ...(autismLevel !== undefined && { autismLevel: autismLevel ? parseInt(autismLevel) : null }),
        ...(communicationLevel !== undefined && { communicationLevel }),
        ...(Array.isArray(triggers) && { triggers }),
        ...(Array.isArray(calmingStrategies) && { calmingStrategies }),
        ...(Array.isArray(likes) && { likes }),
        ...(Array.isArray(dislikes) && { dislikes }),
        ...(Array.isArray(medications) && { medications }),
        ...(Array.isArray(allergies) && { allergies }),
        ...(Array.isArray(therapyTypes) && { therapyTypes }),
        ...(emergencyContact !== undefined && { emergencyContact }),
        ...(notes !== undefined && { notes }),
        ...(Array.isArray(allowedGames) && { allowedGames }),
        ...(dailyTimeLimit !== undefined && { dailyTimeLimit: dailyTimeLimit ? parseInt(dailyTimeLimit) : null }),
        ...(bedtimeLock !== undefined && { bedtimeLock: Boolean(bedtimeLock) })
      }
    });
    res.json({ success: true, child });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- REAL CAREGIVER MEDIA ITEM API ENDPOINTS (CLOUDFLARE R2 INTEGRATION) ---
app.get("/api/caregiver/r2-config", authenticate, async (_req: any, res) => {
  res.json({
    success: true,
    isR2Configured: Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY),
    bucketName: R2_BUCKET_NAME,
    publicDomain: R2_PUBLIC_DOMAIN || `https://${R2_ACCOUNT_ID || "demo"}.r2.cloudflarestorage.com`,
    provider: "Cloudflare R2 Object Storage"
  });
});

app.get("/api/caregiver/media", authenticate, async (req: any, res) => {
  try {
    const items = await prisma.mediaItem.findMany({
      orderBy: { createdAt: "desc" }
    });

    // Attach assigned child name dynamically
    const children = await prisma.child.findMany({ where: { parentId: req.userId } });
    const formattedItems = items.map((item) => {
      let assignedChildName = "အားလုံး";
      if (item.isPersonalized && item.assignedChildId) {
        const matchedChild = children.find(c => c.id === item.assignedChildId);
        assignedChildName = matchedChild ? `${matchedChild.name} ချည်း` : "သီးသန့်";
      }
      return {
        ...item,
        assignedChildName,
        sensoryTag: Array.isArray(item.sensoryTags) && item.sensoryTags.length > 0 ? (item.sensoryTags as string[])[0] : "—"
      };
    });

    res.json({ success: true, media: formattedItems });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Upload media file to Cloudflare R2 Storage Bucket
app.post("/api/caregiver/media/upload", authenticate, uploadMedia.single("file"), async (req: any, res) => {
  try {
    const { title, sensoryTag, isPersonalized, assignedChildId, modality: inputModality } = req.body;
    let mediaUrl = "";
    let r2StorageKey = "";

    if (req.file) {
      const filename = req.file.filename;
      r2StorageKey = `media/${filename}`;

      // Build Cloudflare R2 storage URL or local HTTP CDN fallback URL
      if (R2_PUBLIC_DOMAIN) {
        mediaUrl = `${R2_PUBLIC_DOMAIN.replace(/\/$/, '')}/${r2StorageKey}`;
      } else if (R2_ACCOUNT_ID) {
        mediaUrl = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}/${r2StorageKey}`;
      } else {
        mediaUrl = `http://localhost:4001/uploads/media/${filename}`;
      }
    } else if (req.body.mediaUrl) {
      mediaUrl = req.body.mediaUrl;
    }

    // Determine modality type from uploaded mimetype or input modality
    let modality = inputModality || "custom";
    if (req.file) {
      const mime = req.file.mimetype.toLowerCase();
      if (mime.includes("audio")) modality = "audio";
      else if (mime.includes("video")) modality = "video";
      else if (mime.includes("image")) modality = "image";
    }

    const isPers = isPersonalized === "true" || isPersonalized === true;

    const newItem = await prisma.mediaItem.create({
      data: {
        title: title || (req.file ? req.file.originalname : "Media Item"),
        modality,
        mediaUrl,
        r2StorageKey: r2StorageKey || null,
        sensoryTags: [sensoryTag || "တိတ်ဆိတ်"],
        isPersonalized: isPers,
        assignedChildId: isPers ? assignedChildId : null,
        isEnabled: true
      }
    });

    res.json({
      success: true,
      item: newItem,
      storageType: (R2_ACCOUNT_ID && R2_ACCESS_KEY_ID) ? "Cloudflare R2 Bucket" : "Local Storage",
      r2Bucket: R2_BUCKET_NAME
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/caregiver/media", authenticate, async (req: any, res) => {
  const { title, sensoryTag, isPersonalized, assignedChildId, modality, mediaUrl } = req.body;
  try {
    const newItem = await prisma.mediaItem.create({
      data: {
        title,
        modality: modality || "custom",
        mediaUrl: mediaUrl || null,
        sensoryTags: [sensoryTag || "—"],
        isPersonalized: Boolean(isPersonalized),
        assignedChildId: isPersonalized ? assignedChildId : null,
        isEnabled: true
      }
    });
    res.json({ success: true, item: newItem });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch("/api/caregiver/media/:id/toggle", authenticate, async (req: any, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.mediaItem.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Media item not found" });

    const updated = await prisma.mediaItem.update({
      where: { id },
      data: { isEnabled: !existing.isEnabled }
    });
    res.json({ success: true, item: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete("/api/caregiver/media/:id", authenticate, async (req: any, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.mediaItem.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Media item not found" });

    // Clean up local uploaded file if present
    if (existing.mediaUrl && existing.mediaUrl.includes("/uploads/media/")) {
      const filename = existing.mediaUrl.split("/uploads/media/")[1];
      if (filename) {
        const filePath = path.join(MEDIA_UPLOADS_DIR, filename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    await prisma.mediaItem.delete({ where: { id } });
    res.json({ success: true, message: "Media item deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET Child Controls & Caregiver Assigned Media for Child View
app.get("/api/child/controls/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const child = await prisma.child.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        age: true,
        autismLevel: true,
        communicationLevel: true,
        allowedGames: true,
        dailyTimeLimit: true,
        bedtimeLock: true,
        calmingStrategies: true,
        triggers: true
      }
    });

    if (!child) {
      return res.status(404).json({ error: "Child profile not found" });
    }

    res.json({ success: true, controls: child });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET Assigned Enabled Calming Media Items for Child View
app.get("/api/child/:id/media", async (req, res) => {
  const { id } = req.params;
  try {
    const media = await prisma.mediaItem.findMany({
      where: {
        isEnabled: true,
        OR: [
          { isPersonalized: false },
          { assignedChildId: id }
        ]
      },
      orderBy: { createdAt: "desc" }
    });
    res.json({ success: true, media });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- CHILD USERNAME & PASSWORD LOGIN API ---
app.post("/api/child/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Missing username or password" });
  }

  try {
    const child = await prisma.child.findUnique({ where: { username } });
    if (!child || !child.passwordHash || !verifyPassword(password, child.passwordHash)) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = generateToken(child.id);
    res.json({
      success: true,
      token,
      child: {
        id: child.id,
        name: child.name,
        age: child.age,
        autismLevel: child.autismLevel,
        communicationLevel: child.communicationLevel,
        triggers: child.triggers,
        calmingStrategies: child.calmingStrategies,
        likes: child.likes,
        dislikes: child.dislikes,
        allowedGames: child.allowedGames,
        dailyTimeLimit: child.dailyTimeLimit,
        bedtimeLock: child.bedtimeLock,
        sensoryPreferences: child.sensoryPreferences
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- ROUTINES MANAGEMENT APIs ---
app.get("/api/routines/:childId", async (req, res) => {
  const { childId } = req.params;
  try {
    const routines = await prisma.routine.findMany({
      where: { childId },
      include: { tasks: { orderBy: { orderIndex: "asc" } } }
    });

    // Self-healing daily task reset: if task updated on a previous day, reset completion
    const todayStr = new Date().toDateString();
    for (const r of routines) {
      for (const t of r.tasks) {
        if (t.isCompleted && new Date(t.updatedAt).toDateString() !== todayStr) {
          await prisma.routineTask.update({
            where: { id: t.id },
            data: { isCompleted: false }
          });
          t.isCompleted = false; // reflect reset in output
        }
      }
    }

    res.json({ success: true, routines });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/routines", authenticate, async (req: any, res) => {
  const { childId, title, icon } = req.body;
  if (!childId || !title) return res.status(400).json({ error: "Missing childId or title" });
  try {
    const child = await prisma.child.findUnique({ where: { id: childId } });
    if (!child || child.parentId !== req.userId) {
      return res.status(403).json({ error: "Access denied" });
    }
    const routine = await prisma.routine.create({
      data: { childId, title, icon: icon || "☀️" }
    });
    res.json({ success: true, routine });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/routines/task", authenticate, async (req: any, res) => {
  const { routineId, title, time, icon, orderIndex } = req.body;
  if (!routineId || !title || !time || !icon) {
    return res.status(400).json({ error: "Missing task details" });
  }
  try {
    const task = await prisma.routineTask.create({
      data: {
        routineId,
        title,
        time,
        icon,
        orderIndex: parseInt(orderIndex) || 0
      }
    });
    res.json({ success: true, task });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/routines/task/complete", async (req, res) => {
  const { taskId } = req.body;
  if (!taskId) return res.status(400).json({ error: "Missing taskId" });
  try {
    const task = await prisma.routineTask.update({
      where: { id: taskId },
      data: { isCompleted: true }
    });
    await prisma.routineHistory.create({
      data: { taskId }
    });

    const routine = await prisma.routine.findUnique({ where: { id: task.routineId } });
    if (routine) {
      await prisma.activityLog.create({
        data: {
          childId: routine.childId,
          activityType: `Completed routine: ${task.title}`,
          completionRate: 1.0,
          duration: 5
        }
      });
      // Notify parent dashboard that an activity was logged
      io.to(routine.childId).emit("caregiver_dashboard_update", {
        childId: routine.childId,
        emotionType: "Happy",
        anxietyLevel: 0.1,
        timestamp: new Date()
      });
    }

    res.json({ success: true, task });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- RECOMMENDATION ENGINE FOR YOUTUBE, SPOTIFY & NEWS API ---
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || "";
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || "";
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || "";
const NEWS_API_KEY = process.env.NEWS_API_KEY || "";



async function getSpotifyToken() {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) return null;
  try {
    const creds = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Authorization": `Basic ${creds}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials"
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    return data.access_token;
  } catch (err) {
    console.error("Spotify Auth Token failed:", err);
    return null;
  }
}

async function searchSpotify(query: string, token: string) {
  try {
    const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=playlist&limit=3`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) return [];
    const data: any = await res.json();
    return (data.playlists?.items || []).map((item: any) => ({
      id: item.id,
      title: item.name,
      image: item.images?.[0]?.url || "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=300&h=300&q=80",
      url: item.external_urls?.spotify
    }));
  } catch (err) {
    console.error("Spotify Search failed:", err);
    return [];
  }
}

async function searchYouTube(query: string) {
  if (!YOUTUBE_API_KEY) return [];
  try {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=3&key=${YOUTUBE_API_KEY}`);
    if (!res.ok) return [];
    const data: any = await res.json();
    return (data.items || []).map((item: any) => ({
      id: item.id?.videoId,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.medium?.url || "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&w=400&h=225&q=80",
      url: `https://www.youtube.com/watch?v=${item.id?.videoId}`
    }));
  } catch (err) {
    console.error("YouTube Search failed:", err);
    return [];
  }
}

async function searchNews(query: string) {
  if (!NEWS_API_KEY) return [];
  try {
    const res = await fetch(`https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&pageSize=3&apiKey=${NEWS_API_KEY}`, {
      headers: { "User-Agent": "AutismCompanionApp" }
    });
    if (!res.ok) return [];
    const data: any = await res.json();
    return (data.articles || []).map((item: any) => ({
      title: item.title,
      description: item.description,
      url: item.url,
      source: item.source?.name || "News Resource"
    }));
  } catch (err) {
    console.error("News Search failed:", err);
    return [];
  }
}

app.get("/api/recommendations", async (req, res) => {
  const childId = req.query.childId as string;
  const emotion = (req.query.emotion as string || "happy").toLowerCase();

  try {
    let motivators: string[] = [];
    if (childId) {
      const child = await prisma.child.findUnique({ where: { id: childId } });
      if (child && child.sensoryPreferences) {
        const prefs = child.sensoryPreferences as any;
        if (prefs.interests) motivators = prefs.interests;
      }
    }

    const motivatorStr = motivators.length > 0 ? motivators[0] : "";
    const isCrisis = ["anxious", "angry", "sad", "fear"].includes(emotion);

    // Formulate queries
    let ytQuery = isCrisis ? "kids calming breathing exercise guides" : "kids fun learning cartoon";
    let spotifyQuery = isCrisis ? "relaxing kids ambient music piano" : "upbeat happy disney kids instrumental";
    let newsQuery = isCrisis ? "autism sensory calming tips parenting" : "sensory activities positive parenting";

    if (motivatorStr && !isCrisis) {
      ytQuery = `${motivatorStr} for kids learning`;
      newsQuery = `autism sensory play ${motivatorStr}`;
    }

    // Call APIs
    let ytResult: any[] = [];
    let spotifyResult: any[] = [];
    let newsResult: any[] = [];

    // Spotify token & search
    const spotifyToken = await getSpotifyToken();
    if (spotifyToken) {
      spotifyResult = await searchSpotify(spotifyQuery, spotifyToken);
    }
    // YouTube search
    ytResult = await searchYouTube(ytQuery);
    // News search
    newsResult = await searchNews(newsQuery);



    res.json({
      success: true,
      emotion,
      queries: { ytQuery, spotifyQuery, newsQuery },
      recommendations: {
        videos: ytResult,
        music: spotifyResult,
        articles: newsResult
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- BACKGROUND ROUTINE ALARM CHECK SCHEDULER ---
function formatCurrentTime12H(): string {
  const d = new Date();
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const minStr = minutes < 10 ? '0' + minutes : minutes;
  const hrStr = hours < 10 ? '0' + hours : hours;
  return `${hrStr}:${minStr} ${ampm}`;
}

setInterval(async () => {
  try {
    const now12H = formatCurrentTime12H();
    const matchingTasks = await prisma.routineTask.findMany({
      where: {
        time: now12H,
        isCompleted: false
      },
      include: {
        routine: true
      }
    });

    for (const task of matchingTasks) {
      console.log(`Alarm triggered for task "${task.title}" at ${task.time}`);
      io.to(task.routine.childId).emit("routine_alarm", {
        taskId: task.id,
        title: task.title,
        icon: task.icon,
        time: task.time
      });
    }
  } catch (err) {
    console.error("Alarm check scheduler failed:", err);
  }
}, 60000);

// Socket.io Real-time Operations
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join a unique channel for the child profile
  socket.on("join_session", (childId: string) => {
    socket.join(childId);
    console.log(`Socket ${socket.id} joined session room: ${childId}`);
  });

  // Listener for live stress/emotion updates from child's browser
  socket.on("child_state_update", (data: { childId: string; emotionType: string; anxietyLevel: number }) => {
    // Broadcast status to the caregiver portal listening to the same room
    io.to(data.childId).emit("caregiver_dashboard_update", {
      childId: data.childId,
      emotionType: data.emotionType,
      anxietyLevel: data.anxietyLevel,
      timestamp: new Date()
    });

    // Meltdown Prevention: Send immediate alarm notification if anxiety level exceeds 0.75
    if (data.anxietyLevel >= 0.75) {
      io.to(data.childId).emit("crisis_alert", {
        childId: data.childId,
        anxietyLevel: data.anxietyLevel,
        message: "Meltdown Warning! High stress detected. Initiating soothing procedures."
      });
    }
  });

  // Listener for direct Gemini Native Audio streaming from child's browser mic
  socket.on("live_audio_stream", async (data: { childId: string; audioBase64: string }) => {
    try {
      const aiResponse = await fetch("http://localhost:8002/analyze-audio-emotion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio_base64: data.audioBase64, transcription: "" })
      });
      if (aiResponse.ok) {
        const aiResult = (await aiResponse.json()) as {
          transcription?: string;
          emotion: string;
          anxiety_level: number;
          pitch_hz: number;
          intensity_db: number;
          explanation: string;
        };
        socket.emit("voice_response", aiResult);
        io.to(data.childId).emit("caregiver_dashboard_update", {
          childId: data.childId,
          emotionType: aiResult.emotion,
          anxietyLevel: aiResult.anxiety_level,
          timestamp: new Date()
        });
      }
    } catch (err: any) {
      console.error("Live audio stream socket error:", err.message);
    }
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

// ============================================================
// ADMIN: AVATAR MANAGEMENT
// ============================================================

// Upload a new avatar GLB (+ optional thumbnail)
app.post("/api/admin/avatars", uploadAvatar.fields([
  { name: "model", maxCount: 1 },
  { name: "thumbnail", maxCount: 1 }
]), async (req, res) => {
  try {
    const files = req.files as Record<string, Express.Multer.File[]>;
    if (!files.model?.[0]) {
      res.status(400).json({ error: "model GLB file is required" });
      return;
    }
    const modelFile = files.model[0];
    const thumbFile = files.thumbnail?.[0];
    const { name, rigType } = req.body;

    const avatar = await prisma.avatar.create({
      data: {
        name: name || modelFile.originalname,
        modelUrl: `/assets/avatars/${modelFile.filename}`,
        thumbnailUrl: thumbFile ? `/assets/avatars/${thumbFile.filename}` : null,
        rigType: rigType || "mixamo",
      }
    });
    res.json({ success: true, avatar });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List all avatars
app.get("/api/admin/avatars", async (req, res) => {
  try {
    const avatars = await prisma.avatar.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json(avatars);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete an avatar
app.delete("/api/admin/avatars/:id", async (req, res) => {
  try {
    const avatar = await prisma.avatar.findUnique({ where: { id: req.params.id } });
    if (!avatar) { res.status(404).json({ error: "Avatar not found" }); return; }

    // Delete physical files
    const modelPath = path.join(UPLOADS_DIR, avatar.modelUrl.replace("/assets/", ""));
    if (fs.existsSync(modelPath)) fs.unlinkSync(modelPath);
    if (avatar.thumbnailUrl) {
      const thumbPath = path.join(UPLOADS_DIR, avatar.thumbnailUrl.replace("/assets/", ""));
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await prisma.avatar.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle avatar active/inactive
app.patch("/api/admin/avatars/:id/toggle", async (req, res) => {
  try {
    const avatar = await prisma.avatar.findUnique({ where: { id: req.params.id } });
    if (!avatar) { res.status(404).json({ error: "Not found" }); return; }
    const updated = await prisma.avatar.update({
      where: { id: req.params.id },
      data: { isActive: !avatar.isActive }
    });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// ADMIN: ANIMATION MANAGEMENT
// ============================================================

// Upload a new animation GLB
app.post("/api/admin/animations", uploadAnimation.single("glb"), async (req, res) => {
  try {
    if (!req.file) { res.status(400).json({ error: "GLB file is required" }); return; }
    const { name, emotion, rigType, intensity, isDefault, tags } = req.body;
    if (!name || !emotion) { res.status(400).json({ error: "name and emotion are required" }); return; }

    const parsedTags = Array.isArray(tags)
      ? tags
      : (typeof tags === "string" ? tags.split(",").map(t => t.trim()).filter(Boolean) : []);
    const parsedIsDefault = isDefault === true || isDefault === "true";
    const parsedIntensity = intensity || "Medium";

    if (parsedIsDefault) {
      await prisma.animation.updateMany({
        where: { emotion },
        data: { isDefault: false }
      });
    }

    const animation = await prisma.animation.upsert({
      where: { name },
      update: {
        emotion,
        intensity: parsedIntensity,
        isDefault: parsedIsDefault,
        tags: parsedTags,
        glbUrl: `/assets/animations/${req.file.filename}`,
        rigType: rigType || "mixamo",
        isActive: true
      },
      create: {
        name,
        emotion,
        intensity: parsedIntensity,
        isDefault: parsedIsDefault,
        tags: parsedTags,
        glbUrl: `/assets/animations/${req.file.filename}`,
        rigType: rigType || "mixamo",
      }
    });
    res.json({ success: true, animation });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List all animations
app.get("/api/admin/animations", async (req, res) => {
  try {
    const animations = await prisma.animation.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json(animations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update animation details (name, emotion, intensity, isDefault, tags)
app.patch("/api/admin/animations/:id", async (req, res) => {
  try {
    const { name, emotion, intensity, isDefault, tags } = req.body;
    const anim = await prisma.animation.findUnique({ where: { id: req.params.id } });
    if (!anim) { res.status(404).json({ error: "Animation not found" }); return; }

    const targetEmotion = emotion || anim.emotion;
    const parsedIsDefault = isDefault !== undefined ? (isDefault === true || isDefault === "true") : undefined;

    if (parsedIsDefault) {
      await prisma.animation.updateMany({
        where: { emotion: targetEmotion },
        data: { isDefault: false }
      });
    }

    const parsedTags = tags !== undefined
      ? (Array.isArray(tags) ? tags : (typeof tags === "string" ? tags.split(",").map((t: string) => t.trim()).filter(Boolean) : []))
      : undefined;

    const updated = await prisma.animation.update({
      where: { id: req.params.id },
      data: {
        ...(name ? { name: name.trim().replace(/\s+/g, "_").toLowerCase() } : {}),
        ...(emotion ? { emotion } : {}),
        ...(intensity ? { intensity } : {}),
        ...(parsedIsDefault !== undefined ? { isDefault: parsedIsDefault } : {}),
        ...(parsedTags !== undefined ? { tags: parsedTags } : {})
      }
    });
    res.json({ success: true, animation: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete an animation
app.delete("/api/admin/animations/:id", async (req, res) => {
  try {
    const anim = await prisma.animation.findUnique({ where: { id: req.params.id } });
    if (!anim) { res.status(404).json({ error: "Animation not found" }); return; }

    const filePath = path.join(UPLOADS_DIR, anim.glbUrl.replace("/assets/", ""));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await prisma.animation.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// ADMIN: AI MODEL CONFIGURATION PROXY
// ============================================================
app.get("/api/admin/model-config", async (req, res) => {
  try {
    const aiRes = await fetch("http://localhost:8002/api/admin/model-config");
    const data = await aiRes.json();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "FastAPI connection failed" });
  }
});

app.post("/api/admin/model-config", async (req, res) => {
  try {
    const aiRes = await fetch("http://localhost:8002/api/admin/model-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    const data = await aiRes.json();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "FastAPI connection failed" });
  }
});

// Get active avatars for child selection screen
app.get("/api/avatars", async (req, res) => {
  try {
    let avatars = await prisma.avatar.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, thumbnailUrl: true, modelUrl: true, rigType: true }
    });

    if (avatars.length === 0) {
      await prisma.avatar.createMany({
        data: [
          { name: "Harmony Boy", modelUrl: "/models/avatar.glb", isActive: true },
          { name: "Harmony Girl (Michelle)", modelUrl: "/models/michelle.glb", isActive: true },
          { name: "Cute Robot Companion", modelUrl: "/models/robot.glb", isActive: true },
          { name: "Anime Character", modelUrl: "/models/rp_posed_00178_29.glb", isActive: true },
          { name: "HSH Hero Avatar", modelUrl: "/animations/hsh.glb", isActive: true },
        ]
      });

      avatars = await prisma.avatar.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, thumbnailUrl: true, modelUrl: true, rigType: true }
      });
    }

    res.json(avatars);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Child selects their avatar
app.patch("/api/children/:id/avatar", async (req, res) => {
  try {
    const { avatarId } = req.body;
    const child = await prisma.child.update({
      where: { id: req.params.id },
      data: { selectedAvatarId: avatarId },
      include: { selectedAvatar: true }
    });
    res.json({ success: true, child });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get public list of all children (for profile selector)
app.get("/api/children", async (req, res) => {
  try {
    const children = await prisma.child.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json({ success: true, children });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get child's selected avatar
app.get("/api/children/:id/avatar", async (req, res) => {
  try {
    const child = await prisma.child.findUnique({
      where: { id: req.params.id },
      include: { selectedAvatar: true }
    });
    if (!child) { res.status(404).json({ error: "Child not found" }); return; }
    res.json({ avatar: child.selectedAvatar });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get animations list (for frontend to know available animations)
app.get("/api/animations", async (req, res) => {
  try {
    let animations = await prisma.animation.findMany({
      where: { isActive: true },
      select: { id: true, name: true, emotion: true, intensity: true, isDefault: true, tags: true, glbUrl: true }
    });

    if (animations.length === 0) {
      await prisma.animation.createMany({
        data: [
          { name: "idle", emotion: "Neutral", glbUrl: "/animations/standingidle.glb", isDefault: true, isActive: true },
          { name: "sillydancing", emotion: "Happy", glbUrl: "/animations/sillydancing.glb", isDefault: false, isActive: true },
          { name: "salute", emotion: "Respect", glbUrl: "/models/salute.glb", isDefault: false, isActive: true },
          { name: "taunt", emotion: "Excited", glbUrl: "/animations/taunt.glb", isDefault: false, isActive: true },
        ]
      });

      animations = await prisma.animation.findMany({
        where: { isActive: true },
        select: { id: true, name: true, emotion: true, intensity: true, isDefault: true, tags: true, glbUrl: true }
      });
    }

    res.json(animations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Express and Socket.io gateway running on port ${PORT}`);
});
