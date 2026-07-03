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

// Process multiple songs in a single Gemini batch API request.
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { songs, customPrompt } = req.body || {};

    if (!Array.isArray(songs) || songs.length === 0) {
      return res.status(400).json({ error: "An array of songs is required." });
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

    return res.status(200).json(parsedData);
  } catch (err: any) {
    let message = err.message || "An error occurred while processing batch lyrics with AI.";
    if (isRateLimitError(err)) {
      message =
        "Gemini API rate limit or daily free tier quota reached. Please retry in a few seconds or check your Gemini API key plan.";
      console.error("Gemini usage limit hit while processing batch lyrics:", message, err);
    } else {
      console.error("Error processing batch lyrics with Gemini:", err);
    }
    return res.status(500).json({ error: message });
  }
}
