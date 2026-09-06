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
    const { recipient, message } = req.body;
    
    if (!recipient || !message) {
      return res.status(400).json({ error: "Missing recipient or message parameters." });
    }

    const apiToken = process.env.IPROG_SMS_API_TOKEN;
    const endpoint = process.env.IPROG_SMS_ENDPOINT || "https://www.iprogsms.com/api/v1/sms/send";
    const senderId = process.env.IPROG_SMS_SENDER_ID || "";

    if (!apiToken) {
      console.warn("SMS not sent: IPROG_SMS_API_TOKEN is not configured.");
      return res.status(500).json({ error: "SMS service is not configured (missing token)." });
    }

    // Try a few common JSON formats for Philippine SMS APIs if exact docs aren't clear,
    // usually it's token, sender_id, recipient, message.
    const payload = {
      api_token: apiToken,
      phone_number: recipient,
      message: message
    };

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
