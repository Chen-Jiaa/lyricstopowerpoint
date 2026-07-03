import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { LyricsInputSection } from "./components/LyricsInputSection";
import { SlidePreviewer } from "./components/SlidePreviewer";
import { SlideEditorTable } from "./components/SlideEditorTable";
import { ExportSection } from "./components/ExportSection";
import { PromptConfigModal } from "./components/PromptConfigModal";
import { HelpModal } from "./components/HelpModal";
import { DEFAULT_AI_PROMPT } from "./data/sampleSongs";
import { LyricLine, PresentationConfig, SongItem } from "./types";
import { AlertTriangle } from "lucide-react";

export default function App() {
  const [songs, setSongs] = useState<SongItem[]>([
    {
      id: "song-1",
      title: "",
      artist: "",
      rawLyrics: "",
      lines: [],
      status: "draft",
    },
  ]);
  const [activeSongId, setActiveSongId] = useState<string>("song-1");

  const [customPrompt, setCustomPrompt] = useState(DEFAULT_AI_PROMPT);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Active song reference
  const activeSong = songs.find((s) => s.id === activeSongId) || songs[0];

  // Fixed Slide Presentation Configuration
  const [config, setConfig] = useState<PresentationConfig>({
    title: "",
    artist: "",
    aspectRatio: "16:9",
    backgroundColor: "#000000",

    chineseFont: "Microsoft YaHei",
    chineseFontSize: 38,
    chineseFontColor: "#FFFFFF",
    chineseBold: true,
    chineseYPos: 28,

    pinyinFont: "Arial",
    pinyinFontSize: 22,
    pinyinFontColor: "#FFFFFF",
    pinyinItalic: false,
    pinyinYPos: 56,

    textAlign: "center",
  });

  // Sync active song title & artist to presentation config
  useEffect(() => {
    if (activeSong) {
      setConfig((prev) => ({
        ...prev,
        title: activeSong.title,
        artist: activeSong.artist,
      }));
    }
  }, [activeSong?.title, activeSong?.artist]);

  // Handler: Add a single blank song
  const handleAddSong = () => {
    const newSong: SongItem = {
      id: `song-${Date.now()}`,
      title: "",
      artist: "",
      rawLyrics: "",
      lines: [],
      status: "draft",
    };
    setSongs((prev) => [...prev, newSong]);
    setActiveSongId(newSong.id);
  };

  // Handler: Remove a song
  const handleRemoveSong = (id: string) => {
    if (songs.length <= 1) return;
    const filtered = songs.filter((s) => s.id !== id);
    setSongs(filtered);
    if (activeSongId === id) {
      setActiveSongId(filtered[0].id);
    }
  };

  // Handler: Update active song fields
  const handleUpdateActiveSong = (fields: Partial<SongItem>) => {
    setSongs((prev) => prev.map((s) => (s.id === activeSongId ? { ...s, ...fields } : s)));
  };

  // Handler: Add multiple songs from files
  const handleAddMultipleSongsFromFiles = (newSongs: { title: string; rawLyrics: string }[]) => {
    const createdSongs: SongItem[] = newSongs.map((ns, idx) => ({
      id: `song-${Date.now()}-${idx}`,
      title: ns.title,
      artist: "",
      rawLyrics: ns.rawLyrics,
      lines: [],
      status: "draft",
    }));

    setSongs((prev) => {
      // If the only current song is blank, replace it; otherwise append
      if (prev.length === 1 && !prev[0].rawLyrics.trim() && !prev[0].title.trim()) {
        return createdSongs;
      }
      return [...prev, ...createdSongs];
    });

    if (createdSongs.length > 0) {
      setActiveSongId(createdSongs[0].id);
    }
  };

  // Process a single song
  const processSongItem = async (song: SongItem): Promise<SongItem> => {
    if (!song.rawLyrics.trim()) return song;

    const response = await fetch("/api/process-lyrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lyrics: song.rawLyrics,
        customPrompt: customPrompt !== DEFAULT_AI_PROMPT ? customPrompt : undefined,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${response.status}: Failed to process lyrics`);
    }

    const data = await response.json();

    if (data.lines && Array.isArray(data.lines) && data.lines.length > 0) {
      return {
        ...song,
        lines: data.lines,
        title: song.title || data.title || "",
        artist: song.artist || data.artist || "",
        status: "ready",
        errorMsg: undefined,
      };
    } else {
      throw new Error("No slide lines returned from AI processing.");
    }
  };

  // Process currently active song
  const handleProcessActiveSong = async () => {
    if (!activeSong || !activeSong.rawLyrics.trim()) return;

    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const updated = await processSongItem(activeSong);
      setSongs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setActiveSlideIndex(0);
    } catch (err: any) {
      console.error("Error processing song:", err);
      setErrorMsg(err.message || "Failed to process lyrics with AI.");
      setSongs((prev) =>
        prev.map((s) =>
          s.id === activeSong.id ? { ...s, status: "error", errorMsg: err.message } : s,
        ),
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Max songs sent to the AI in a single request. Larger queues are split into
  // several sequential batches so long outputs stay accurate and one failing
  // chunk doesn't take down the whole queue.
  const BATCH_SIZE = 4;

  // Process all songs in queue, split into chunks of BATCH_SIZE
  const handleProcessAllSongs = async () => {
    if (songs.length === 0) return;

    const songsToProcess = songs.filter((s) => s.rawLyrics.trim().length > 0);
    if (songsToProcess.length === 0) return;

    setIsProcessing(true);
    setErrorMsg(null);

    // Split into chunks of at most BATCH_SIZE songs
    const chunks: SongItem[][] = [];
    for (let i = 0; i < songsToProcess.length; i += BATCH_SIZE) {
      chunks.push(songsToProcess.slice(i, i + BATCH_SIZE));
    }

    // Accumulate results across all chunks before updating state
    const processedMap = new Map<string, any>();
    const chunkErrors: string[] = [];

    for (const chunk of chunks) {
      try {
        const response = await fetch("/api/process-lyrics-batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            songs: chunk,
            customPrompt: customPrompt,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(
            errData.error || `HTTP ${response.status}: Failed to process batch lyrics`,
          );
        }

        const data = await response.json();
        const processedList: any[] = data.processedSongs || [];
        processedList.forEach((ps) => {
          if (ps.id) processedMap.set(ps.id, ps);
        });
      } catch (err: any) {
        chunkErrors.push(err.message || "Failed to process batch songs.");
      }
    }

    setSongs((prev) =>
      prev.map((song) => {
        if (!song.rawLyrics.trim()) return song;
        const result = processedMap.get(song.id);
        if (result && Array.isArray(result.lines) && result.lines.length > 0) {
          return {
            ...song,
            title: song.title || result.title || "",
            artist: song.artist || result.artist || "",
            lines: result.lines.map((l: any, idx: number) => ({
              id: l.id || `line-${idx + 1}-${Date.now()}`,
              chinese: l.chinese || "",
              pinyin: l.pinyin || "",
            })),
            status: "ready",
            errorMsg: undefined,
          };
        } else {
          return {
            ...song,
            status: "error",
            errorMsg: "No slide lines generated for this song.",
          };
        }
      }),
    );
    setActiveSlideIndex(0);

    if (chunkErrors.length > 0) {
      // De-duplicate identical messages (e.g. the same quota error per chunk)
      setErrorMsg(Array.from(new Set(chunkErrors)).join(" "));
    }

    setIsProcessing(false);
  };

  // Handlers for Slide Line Editor on active song
  const handleUpdateLine = (id: string, field: "chinese" | "pinyin", value: string) => {
    setSongs((prev) =>
      prev.map((s) => {
        if (s.id !== activeSongId) return s;
        return {
          ...s,
          lines: s.lines.map((l) => (l.id === id ? { ...l, [field]: value } : l)),
        };
      }),
    );
  };

  const handleAddLine = (afterIndex?: number) => {
    if (!activeSong) return;
    const newLine: LyricLine = {
      id: `line-${Date.now()}`,
      chinese: "New Lyric Line",
      pinyin: "",
    };

    const currentLines = activeSong.lines || [];
    let updatedLines: LyricLine[] = [];

    if (typeof afterIndex === "number") {
      updatedLines = [...currentLines];
      updatedLines.splice(afterIndex + 1, 0, newLine);
      setActiveSlideIndex(afterIndex + 1);
    } else {
      updatedLines = [...currentLines, newLine];
      setActiveSlideIndex(currentLines.length);
    }

    setSongs((prev) =>
      prev.map((s) => (s.id === activeSongId ? { ...s, lines: updatedLines } : s)),
    );
  };

  const handleDeleteLine = (id: string) => {
    if (!activeSong || activeSong.lines.length <= 1) return;
    const updatedLines = activeSong.lines.filter((l) => l.id !== id);
    setSongs((prev) =>
      prev.map((s) => (s.id === activeSongId ? { ...s, lines: updatedLines } : s)),
    );
    setActiveSlideIndex((prev) => Math.max(0, prev - 1));
  };

  const handleMoveLine = (index: number, direction: "up" | "down") => {
    if (!activeSong) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= activeSong.lines.length) return;

    const updated = [...activeSong.lines];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    setSongs((prev) => prev.map((s) => (s.id === activeSongId ? { ...s, lines: updated } : s)));
    setActiveSlideIndex(targetIndex);
  };

  const handleClearActiveSong = () => {
    handleUpdateActiveSong({ rawLyrics: "", lines: [], status: "draft" });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-16 selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <Header
        onOpenPromptConfig={() => setIsPromptModalOpen(true)}
        onOpenHelp={() => setIsHelpModalOpen(true)}
        hasCustomPrompt={customPrompt !== DEFAULT_AI_PROMPT}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Error Notification */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-2xl p-4 flex items-start space-x-3 animate-shake">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <span className="font-semibold block text-red-200">Processing Error</span>
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-xs text-red-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Step 1: Multi-Song / Multi-File Lyrics Input Section */}
        <LyricsInputSection
          songs={songs}
          activeSongId={activeSongId}
          onSelectSong={(id) => {
            setActiveSongId(id);
            setActiveSlideIndex(0);
          }}
          onAddSong={handleAddSong}
          onRemoveSong={handleRemoveSong}
          onUpdateActiveSong={handleUpdateActiveSong}
          onAddMultipleSongsFromFiles={handleAddMultipleSongsFromFiles}
          isProcessing={isProcessing}
          onProcessActiveSong={handleProcessActiveSong}
          onProcessAllSongs={handleProcessAllSongs}
          onClearActiveSong={handleClearActiveSong}
          hasCustomPrompt={customPrompt !== DEFAULT_AI_PROMPT}
          onOpenPromptConfig={() => setIsPromptModalOpen(true)}
        />

        {/* Step 2: Live Slide Previewer for Active Song */}
        <SlidePreviewer
          lines={activeSong?.lines || []}
          config={config}
          currentIndex={activeSlideIndex}
          onSelectIndex={(idx) => setActiveSlideIndex(idx)}
        />

        {/* Step 3: Slide Line Editor for Active Song */}
        <SlideEditorTable
          lines={activeSong?.lines || []}
          onUpdateLine={handleUpdateLine}
          onAddLine={handleAddLine}
          onDeleteLine={handleDeleteLine}
          onMoveLine={handleMoveLine}
          activeSlideIndex={activeSlideIndex}
          onSelectSlide={(idx) => setActiveSlideIndex(idx)}
        />

        {/* Step 4: Export PowerPoint / Batch Zip Download */}
        <ExportSection
          lines={activeSong?.lines || []}
          config={config}
          songTitle={activeSong?.title || ""}
          songs={songs}
        />
      </main>

      {/* Modals */}
      <PromptConfigModal
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        customPrompt={customPrompt}
        onSavePrompt={(newPrompt) => setCustomPrompt(newPrompt)}
      />

      <HelpModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        onOpenPromptConfig={() => setIsPromptModalOpen(true)}
      />
    </div>
  );
}
