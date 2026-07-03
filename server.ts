import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Detect Gemini usage/rate-limit (quota) errors. The SDK may signal a quota
// hit via a numeric status/code or via the message string, so check all of them.
function isRateLimitError(err: any): boolean {
  const status = err?.status ?? err?.code ?? err?.response?.status;
  if (status === 429) return true;
  const message = String(err?.message ?? "");
  return (
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("Quota exceeded") ||
    message.includes("rate limit")
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Health check API
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Process lyrics using Gemini AI
  app.post("/api/process-lyrics", async (req, res) => {
    try {
      const { lyrics, customPrompt } = req.body;

      if (!lyrics || typeof lyrics !== "string" || !lyrics.trim()) {
        return res.status(400).json({ error: "Lyrics input text is required." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY environment variable is not set. Please set it in Settings > Secrets.",
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const defaultSystemInstruction = `You are a professional song lyrics formatter and Pinyin annotator for presentation slides.
Your objective is to clean and split the input song lyrics line by line into structured objects for slides.

For each line:
1. "chinese": The primary lyric line text for the slide (Chinese, English, or any language). Remove slide numbers, timestamps like [00:12.30], chorus/verse tags like [Verse 1] or [Chorus], or extra noise unless requested.
2. "pinyin": Plain, tone-less Pinyin corresponding to any Chinese characters on that line WITHOUT ANY TONE MARKS, accents, or tone numbers (e.g., "ni wen wo ai ni you duo shen"). Standard lowercase latin letters only. If the line contains NO Chinese characters (e.g. English lyrics or non-Chinese text), set "pinyin" to an empty string "".
3. "translation": Optional short translation or notes if appropriate, or empty string "".

Guidelines:
- Each line of lyrics corresponds to exactly ONE slide object.
- Maintain original lyric line order.
- Do NOT combine multiple lines into 1 slide unless explicitly requested.
- Skip empty blank lines.
- Automatically detect Chinese vs English lines: generate tone-less Pinyin for Chinese words; leave "pinyin" as "" for English/non-Chinese lines.`;

      const userInstructionPrompt =
        customPrompt && customPrompt.trim().length > 0
          ? `Custom Formatting Instructions:\n${customPrompt}\n\nSong Lyrics:\n${lyrics}`
          : `Please process the following song lyrics into slide line objects (1 line per slide). Generate Pinyin only if Chinese characters are present:\n\n${lyrics}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userInstructionPrompt,
        config: {
          systemInstruction: defaultSystemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Song Title if recognized or found in lyrics, or empty string",
              },
              artist: {
                type: Type.STRING,
                description: "Artist or Composer if recognized, or empty string",
              },
              lines: {
                type: Type.ARRAY,
                description: "Array of lyric lines for PowerPoint slides",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "Unique string ID for line" },
                    chinese: { type: Type.STRING, description: "Chinese words for text box 1" },
                    pinyin: { type: Type.STRING, description: "Pinyin line for text box 2" },
                    translation: { type: Type.STRING, description: "Optional English translation" },
                  },
                  required: ["chinese", "pinyin"],
                },
              },
            },
            required: ["lines"],
          },
        },
      });

      const jsonText = response.text || "{}";
      const parsedData = JSON.parse(jsonText);

      // Add fallbacks for ids if missing
      if (Array.isArray(parsedData.lines)) {
        parsedData.lines = parsedData.lines.map((line: any, index: number) => ({
          id: line.id || `line-${index + 1}-${Date.now()}`,
          chinese: line.chinese || "",
          pinyin: line.pinyin || "",
          translation: line.translation || "",
        }));
      } else {
        parsedData.lines = [];
      }

      res.json(parsedData);
    } catch (err: any) {
      let message = err.message || "An error occurred while processing lyrics with AI.";
      if (isRateLimitError(err)) {
        message =
          "Gemini API rate limit or daily free tier quota reached (Free Tier limit: 20 requests/day per key for gemini-3.5-flash, or 15 RPM). Please retry in a few seconds or check your Gemini API key plan.";
        console.error("Gemini usage limit hit while processing lyrics:", message, err);
      } else {
        console.error("Error processing lyrics with Gemini:", err);
      }
      res.status(500).json({ error: message });
    }
  });

  // Process multiple songs in a single Gemini batch API request
  app.post("/api/process-lyrics-batch", async (req, res) => {
    try {
      const { songs, customPrompt } = req.body;

      if (!Array.isArray(songs) || songs.length === 0) {
        return res.status(400).json({ error: "An array of songs is required." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY environment variable is not set. Please set it in Settings > Secrets.",
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const defaultSystemInstruction = `You are a professional song lyrics parser and Pinyin annotator for presentation slides.
You will receive a list of songs with their IDs and raw lyrics.
Your objective is to clean and format each song's lyrics line by line into structured slide line objects.

For each line in each song:
1. "chinese": Primary lyric line text for the slide (Chinese, English, or any language). Clean off timestamps [00:12.30], verse tags [Chorus], etc.
2. "pinyin": Plain, tone-less Pinyin corresponding to Chinese characters WITHOUT ANY TONE MARKS, accents, or tone numbers (e.g. "ni wen wo ai ni you duo shen"). Standard lowercase latin letters. If no Chinese characters are present on the line, set "pinyin" to "".
3. "translation": Optional short translation or empty string "".

Guidelines:
- Each line of lyrics corresponds to exactly ONE slide object.
- Maintain original lyric line order.
- Skip empty blank lines.
- Return structured output containing all songs matching their original "id".`;

      const songsPayload = songs.map((s: any, idx: number) => ({
        id: s.id || `song-${idx + 1}`,
        title: s.title || "",
        artist: s.artist || "",
        rawLyrics: s.rawLyrics || "",
      }));

      const userInstructionPrompt =
        customPrompt && customPrompt.trim().length > 0
          ? `Custom Formatting Instructions:\n${customPrompt}\n\nBatch Songs to Process:\n${JSON.stringify(songsPayload, null, 2)}`
          : `Please process the following batch of songs into slide line objects for each song:\n\n${JSON.stringify(songsPayload, null, 2)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userInstructionPrompt,
        config: {
          systemInstruction: defaultSystemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              processedSongs: {
                type: Type.ARRAY,
                description: "Array of processed songs",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "Matching Song ID" },
                    title: { type: Type.STRING, description: "Song title" },
                    artist: { type: Type.STRING, description: "Artist name" },
                    lines: {
                      type: Type.ARRAY,
                      description: "Array of lyric lines",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          chinese: { type: Type.STRING },
                          pinyin: { type: Type.STRING },
                          translation: { type: Type.STRING },
                        },
                        required: ["chinese", "pinyin"],
                      },
                    },
                  },
                  required: ["id", "lines"],
                },
              },
            },
            required: ["processedSongs"],
          },
        },
      });

      const jsonText = response.text || "{}";
      const parsedData = JSON.parse(jsonText);

      res.json(parsedData);
    } catch (err: any) {
      let message = err.message || "An error occurred while processing batch lyrics with AI.";
      if (isRateLimitError(err)) {
        message =
          "Gemini API rate limit or daily free tier quota reached. Please retry in a few seconds or check your Gemini API key plan.";
        console.error("Gemini usage limit hit while processing batch lyrics:", message, err);
      } else {
        console.error("Error processing batch lyrics with Gemini:", err);
      }
      res.status(500).json({ error: message });
    }
  });

  // Vite development middleware or static production serve
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Lyrics to PPT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
