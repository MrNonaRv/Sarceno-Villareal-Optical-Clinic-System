import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// IPROG SMS API Proxy Endpoint
app.post("/api/sms/send", async (req, res) => {
  try {
    const { recipient, message, scheduledAt } = req.body;
    
    if (!recipient || !message) {
      return res.status(400).json({ error: "Missing recipient or message parameters." });
    }

    // Normalize PH numbers to the 09XXXXXXXXX format used in IPROG's docs
    let phone = String(recipient).replace(/[^\d]/g, "");
    if (phone.startsWith("63")) phone = "0" + phone.slice(2);
    if (phone.length === 10 && phone.startsWith("9")) phone = "0" + phone;
    if (!/^09\d{9}$/.test(phone)) {
      return res.status(400).json({ error: "Invalid Philippine mobile number." });
    }

    const apiToken = process.env.IPROG_SMS_API_TOKEN;
    // Immediate send: /sms_messages. Scheduled (scheduledAt "YYYY-MM-DD hh:mmAM"): /message-reminders
    const endpoint = scheduledAt
      ? "https://www.iprogsms.com/api/v1/message-reminders"
      : "https://www.iprogsms.com/api/v1/sms_messages";

    if (!apiToken) {
      console.warn("SMS not sent: IPROG_SMS_API_TOKEN is not configured.");
      return res.status(500).json({ error: "SMS service is not configured (missing token)." });
    }

    const payload: Record<string, string> = {
      api_token: apiToken,
      phone_number: phone,
      message: message
    };
    if (scheduledAt) payload.scheduled_at = scheduledAt;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error("SMS API Error:", responseData);
      return res.status(response.status).json({ error: "Failed to send SMS", details: responseData });
    }

    return res.status(200).json({ success: true, data: responseData });
  } catch (error: any) {
    console.error("Internal SMS Error:", error);
    return res.status(500).json({ error: "Internal server error", message: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Support history API fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
