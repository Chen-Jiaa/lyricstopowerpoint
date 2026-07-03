import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { lyrics, customPrompt, lyricsMode } = req.body || {};

    if (!lyrics || typeof lyrics !== "string" || !lyrics.trim()) {
      return res.status(400).json({ error: "Lyrics input text is required." });
    }

    const isEnglish = lyricsMode === "english";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY environment variable is not set. Please add it in your Vercel Environment Variables."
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

    const userInstructionPrompt = customPrompt && customPrompt.trim().length > 0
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
            title: { type: Type.STRING, description: "Song Title if recognized or found in lyrics, or empty string" },
            artist: { type: Type.STRING, description: "Artist or Composer if recognized, or empty string" },
            lines: {
              type: Type.ARRAY,
              description: "Array of lyric lines for PowerPoint slides",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Unique string ID for line" },
                  chinese: { type: Type.STRING, description: "Chinese words for text box 1" },
                  pinyin: { type: Type.STRING, description: "Pinyin line for text box 2" },
                  translation: { type: Type.STRING, description: "Optional English translation" }
                },
                required: ["chinese", "pinyin"]
              }
            }
          },
          required: ["lines"]
        }
      }
    });

    const jsonText = response.text || "{}";
    const parsedData = JSON.parse(jsonText);

    if (Array.isArray(parsedData.lines)) {
      parsedData.lines = parsedData.lines.map((line: any, index: number) => ({
        id: line.id || `line-${index + 1}-${Date.now()}`,
        chinese: line.chinese || "",
        pinyin: line.pinyin || "",
        translation: line.translation || ""
      }));
    } else {
      parsedData.lines = [];
    }

    return res.status(200).json(parsedData);
  } catch (err: any) {
    console.error("Error processing lyrics with Gemini:", err);
    return res.status(500).json({ error: err.message || "An error occurred while processing lyrics with AI." });
  }
}
