import { GoogleGenAI, Type } from "@google/genai";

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

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { lyrics, customPrompt } = req.body || {};

    if (!lyrics || typeof lyrics !== "string" || !lyrics.trim()) {
      return res.status(400).json({ error: "Lyrics input text is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error:
          "GEMINI_API_KEY environment variable is not set. Please add it in your Vercel Environment Variables.",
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

    return res.status(200).json(parsedData);
  } catch (err: any) {
    let message = err.message || "An error occurred while processing lyrics with AI.";
    if (isRateLimitError(err)) {
      message =
        "Gemini API rate limit or daily free tier quota reached (Free Tier limit: 20 requests/day per key for gemini-3.5-flash, or 15 RPM). Please retry in a few seconds or check your Gemini API key plan.";
      console.error("Gemini usage limit hit while processing lyrics:", message, err);
    } else {
      console.error("Error processing lyrics with Gemini:", err);
    }
    return res.status(500).json({ error: message });
  }
}
