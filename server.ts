import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google Gen AI client lazily
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in your environment/Secrets panel.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// API endpoint to generate daily morning briefing and scheduling
app.post("/api/briefing", async (req, res) => {
  try {
    const { events, tasks, userEmail, localTime } = req.body;
    
    const client = getAiClient();
    
    const prompt = `
You are a highly supportive, elite personal productivity coach and assistant. Your job is to generate a comprehensive, empowering daily morning briefing and an optimized schedule that seamlessly integrates today's calendar events with pending tasks.

Context:
- User's Local Time: ${localTime || new Date().toISOString()}
- User: ${userEmail || "productive achiever"}
- Calendar Events for Today:
${JSON.stringify(events || [], null, 2)}
- Google Tasks (Pending):
${JSON.stringify(tasks || [], null, 2)}

Provide your response strictly in the following JSON format. Make sure the JSON is valid and clean.

JSON Format required:
{
  "greeting": "A warm, high-vibes morning greeting incorporating the user's local day/time and greeting them. Keep it uplifting and direct.",
  "coachingBrief": "A short, elegant 2-3 sentence strategic advice or coaching brief for today's load. E.g., if there are many meetings, how to preserve energy; if there are many tasks, how to focus.",
  "metrics": {
    "focusScore": "A rating from 1 to 10 of how intense today is (10 being extremely busy, 1 being light)",
    "primaryFocus": "A 2-4 word theme for the day (e.g. 'Deep Work & Admin Cleanse')"
  },
  "optimizedSchedule": [
    {
      "time": "e.g., 09:00 AM",
      "type": "event | task | buffer | break",
      "title": "Title of event or recommended task to work on",
      "duration": "e.g., 45m or 1h",
      "notes": "Coaching note explaining why this is positioned here or what to focus on."
    }
  ],
  "taskCategorization": {
    "doFirst": ["Titles of 1-2 urgent tasks that should be tackled first when cognitive load is highest"],
    "delegateOrPostpone": ["Titles of tasks that can be postponed or done later"],
    "quickWins": ["Titles of simple tasks that take < 5 mins to clear out momentum"]
  },
  "motivationalQuote": "A highly customized, powerful, and modern motivational quote or short statement specifically tailored to their schedule today."
}

Ensure the schedule you build is Chronological, starting from morning to evening. Make sure to embed actual calendar events as they are scheduled, and insert task sessions into the gaps or alongside them strategically. Write the coaching advice with elegance, professionalism, and high warmth. Do not use generic markdown in fields, just plain text.
`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No briefing was returned from Gemini.");
    }

    const result = JSON.parse(responseText.trim());
    res.json(result);
  } catch (error: any) {
    console.error("Error generating morning briefing:", error);
    res.status(500).json({ error: error.message || "Failed to generate morning briefing" });
  }
});

// Serve static assets / Vite middleware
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
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
