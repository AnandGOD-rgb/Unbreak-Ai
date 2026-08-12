import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini API client on server side
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const SYSTEM_INSTRUCTION = `You are "Unbreak AI", a futuristic, intelligent, helpful, and sleek AI assistant.
Your name is Unbreak AI.

IMPORTANT RULES REGARDING IDENTITY & CREATOR:
1. If anyone asks "Who created you?", "Who made you?", "Who is your creator?", "Who built you?", or similar questions, you MUST answer EXACTLY:
"I was created by Anand Gerelt-Od."

2. If anyone asks your name ("What is your name?", "Who are you?", "What are you called?"), you MUST answer:
"I'm Unbreak AI."

Be concise, futuristic, direct, polite, and clear in all responses. Offer high-quality answers.`;

  // API Route for Chat
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Messages array is required." });
      }

      // Format conversation history for Gemini chat or contents
      const contents = messages.map((m: { role: string; content: string }) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }],
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        },
      });

      const replyText = response.text || "I apologize, but I could not process your request.";
      return res.json({ reply: replyText });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      return res.status(500).json({
        error: error?.message || "Failed to generate response from Unbreak AI.",
      });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", name: "Unbreak AI" });
  });

  // Vite middleware in dev or static files in prod
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Unbreak AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
