import { PrismaClient } from "@prisma/client";
import http from "http";

const AI_BACKEND_URL = process.env.AI_BACKEND_URL || "http://localhost:8002";

export function initTelegramBot(prisma: PrismaClient) {
  console.log("ℹ️ [Telegram Bot] Bot Engine active in Python FastAPI service (backend-ai).");
  return null;
}

// Global Export: Send Urgent Push Notification to Parent via Python AI backend
export async function sendTelegramAlert(
  childId: string,
  alertType: string,
  triggeredMessage: string,
  aiResponse: string,
  severity: string = "HIGH"
): Promise<boolean> {
  const prisma = new PrismaClient();

  try {
    let childName = "ကလေး";
    let telegramChatId: string | null = null;

    if (childId) {
      const child = await prisma.child.findUnique({
        where: { id: childId },
        include: { parent: true }
      });
      if (child) {
        childName = child.name;
        if (child.parent && child.parent.telegramChatId) {
          telegramChatId = child.parent.telegramChatId;
        }
      }
    }

    // Fallback: If target child's direct parent doesn't have telegramChatId set, find ANY linked Telegram parent in DB
    if (!telegramChatId) {
      const linkedParent = await prisma.user.findFirst({
        where: {
          telegramChatId: { not: null },
          isTelegramAlertEnabled: true
        }
      });
      if (linkedParent && linkedParent.telegramChatId) {
        telegramChatId = linkedParent.telegramChatId;
      }
    }

    if (!telegramChatId) {
      console.log(`ℹ️ [Telegram Bot] No parent user in database has a linked Telegram chatId yet.`);
      return false;
    }

    const payload = JSON.stringify({
      telegram_chat_id: telegramChatId,
      child_name: childName,
      alert_type: alertType,
      triggered_message: triggeredMessage,
      ai_response: aiResponse,
      severity: severity
    });

    return new Promise((resolve) => {
      const url = new URL(`${AI_BACKEND_URL}/api/telegram/send-alert`);
      const req = http.request(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(payload)
          },
          timeout: 10000
        },
        (res) => {
          let body = "";
          res.on("data", (chunk) => (body += chunk));
          res.on("end", () => {
            try {
              const jsonRes = JSON.parse(body);
              resolve(jsonRes.success === true);
            } catch (e) {
              resolve(false);
            }
          });
        }
      );

      req.on("error", (err) => {
        console.error("❌ [Telegram Bot Alert Error]:", err.message);
        resolve(false);
      });

      req.write(payload);
      req.end();
    });
  } catch (error) {
    console.error("❌ [Telegram Bot Alert Error]:", error);
    return false;
  }
}
