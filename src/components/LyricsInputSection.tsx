import React, { useRef, useState } from "react";
import {
  Upload,
  FileText,
  Trash2,
  Loader2,
  Info,
  Plus,
  Music,
  CheckCircle2,
  AlertCircle,
  Layers,
} from "lucide-react";
import mammoth from "mammoth";
import { SongItem } from "../types";

interface LyricsInputSectionProps {
  songs: SongItem[];
  activeSongId: string;
  onSelectSong: (id: string) => void;
  onAddSong: () => void;
  onRemoveSong: (id: string) => void;
  onUpdateActiveSong: (fields: Partial<SongItem>) => void;
  onAddMultipleSongsFromFiles: (newSongs: { title: string; rawLyrics: string }[]) => void;
  isProcessing: boolean;
  onProcessActiveSong: () => void;
  onProcessAllSongs: () => void;
  onClearActiveSong: () => void;
  hasCustomPrompt: boolean;
  onOpenPromptConfig: () => void;
}

export const LyricsInputSection: React.FC<LyricsInputSectionProps> = ({
  songs,
  activeSongId,
  onSelectSong,
  onAddSong,
  onRemoveSong,
  onUpdateActiveSong,
  onAddMultipleSongsFromFiles,
  isProcessing,
  onProcessActiveSong,
  onProcessAllSongs,
  onClearActiveSong,
  hasCustomPrompt,
  onOpenPromptConfig,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeSong = songs.find((s) => s.id === activeSongId) || songs[0];

  const lineCount = activeSong?.rawLyrics.trim()
    ? activeSong.rawLyrics
        .trim()
        .split("\n")
        .filter((l) => l.trim()).length
    : 0;

  const processFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    const parsedSongs: { title: string; rawLyrics: string }[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
      let extractedText = "";

      try {
        if (file.name.toLowerCase().endsWith(".docx")) {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          extractedText = result.value || "";
        } else {
          extractedText = await file.text();
        }
      } catch (err) {
        console.error(`Failed to parse file ${file.name}:`, err);
        extractedText = "";
      }

      if (extractedText.trim()) {
        parsedSongs.push({
          title: fileNameWithoutExt,
          rawLyrics: extractedText,
        });
      }
    }

    if (parsedSongs.length > 0) {
      onAddMultipleSongsFromFiles(parsedSongs);
    }
  };

  const handleMultipleFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await processFiles(e.target.files);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-white border rounded-xl p-6 shadow-sm text-slate-900 space-y-4 relative transition-all ${
        isDragging
          ? "border-orange-500 ring-2 ring-orange-500/30 bg-orange-50/30"
          : "border-slate-200"
      }`}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-20 bg-orange-500/10 backdrop-blur-[1px] border-2 border-dashed border-orange-500 rounded-xl flex flex-col items-center justify-center pointer-events-none text-orange-700 font-medium space-y-2">
          <Upload className="w-8 h-8 text-orange-600 animate-bounce" />
          <p className="text-sm font-semibold">Drop files here to upload (.txt, .docx)</p>
          <p className="text-xs text-orange-600/80">Multiple files will be added as batch songs</p>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-orange-50 rounded-lg text-orange-600">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="font-semibold text-base text-slate-900">1. Input Song Lyrics</h2>
            <span className="px-2 py-0.5 text-[0.65rem] font-medium bg-slate-100 text-slate-700 rounded-md border border-slate-200">
              {songs.length} {songs.length === 1 ? "Song" : "Songs"} in Batch
            </span>
          </div>
        </div>

        {/* Upload Button */}
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleMultipleFilesUpload}
            multiple
            accept=".txt,.doc,.docx,.lyric"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-medium text-slate-800 transition flex items-center space-x-1.5 shadow-xs"
            title="Upload or drag & drop multiple .txt or .docx files"
          >
            <Upload className="w-3.5 h-3.5 text-orange-600" />
            <span>Upload Multiple Files (.txt, .docx)</span>
          </button>

          <button
            onClick={onAddSong}
            className="px-3 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-medium text-orange-700 transition flex items-center space-x-1 shadow-xs"
            title="Add another blank song to batch"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Song</span>
          </button>
        </div>
      </div>

      {/* Multiple Songs Tabs Bar */}
      {songs.length > 0 && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
          {songs.map((song, idx) => {
            const isSelected = song.id === activeSongId;
            return (
              <div
                key={song.id}
                onClick={() => onSelectSong(song.id)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition shrink-0 ${
                  isSelected
                    ? "bg-orange-600 text-white border-orange-600 shadow-xs"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                <Music className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-slate-400"}`} />
                <span className="max-w-[140px] truncate">{song.title || `Song #${idx + 1}`}</span>

                {song.status === "ready" && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${isSelected ? "text-emerald-200" : "text-emerald-600"}`}
                  />
                )}
                {song.status === "error" && (
                  <AlertCircle
                    className={`w-3.5 h-3.5 ${isSelected ? "text-red-200" : "text-red-500"}`}
                  />
                )}

                {songs.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveSong(song.id);
                    }}
                    className={`p-0.5 rounded hover:bg-black/10 transition ${
                      isSelected
                        ? "text-white/80 hover:text-white"
                        : "text-slate-400 hover:text-red-600"
                    }`}
                    title="Remove song"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Active Song Settings & Inputs */}
      {activeSong && (
        <div className="space-y-3 pt-1">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Song Title */}
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Song Title (Optional)
              </label>
              <input
                type="text"
                value={activeSong.title}
                onChange={(e) => onUpdateActiveSong({ title: e.target.value })}
                placeholder="Enter song title..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition"
              />
            </div>

            {/* Artist / Choir */}
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Artist / Choir / Church (Optional)
              </label>
              <input
                type="text"
                value={activeSong.artist}
                onChange={(e) => onUpdateActiveSong({ artist: e.target.value })}
                placeholder="Enter artist or choir..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition"
              />
            </div>
          </div>

          {/* Lyrics Textarea */}
          <div className="relative">
            <textarea
              value={activeSong.rawLyrics}
              onChange={(e) => onUpdateActiveSong({ rawLyrics: e.target.value })}
              rows={7}
              placeholder="Paste song lyrics here or drag & drop .txt / .docx files...\nLine 1\nLine 2\nLine 3"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 leading-relaxed resize-y"
            />

            {/* Textarea Floating Bar */}
            <div className="absolute bottom-3 right-3 flex items-center space-x-2">
              {lineCount > 0 && (
                <span className="px-2 py-1 rounded-md bg-white/90 border border-slate-200 text-[0.59rem] text-orange-700 font-medium shadow-xs">
                  {lineCount} {lineCount === 1 ? "line" : "lines"} ({lineCount} slides)
                </span>
              )}

              {activeSong.rawLyrics && (
                <button
                  onClick={onClearActiveSong}
                  className="p-1.5 rounded-md bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 transition shadow-xs"
                  title="Clear lyrics text"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer Controls & Process Buttons */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
        <div>
          {hasCustomPrompt && (
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              <Info className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              <button
                onClick={onOpenPromptConfig}
                className="text-orange-700 hover:underline font-medium"
              >
                Using Custom AI Prompt Instructions
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onProcessActiveSong}
            disabled={isProcessing || !activeSong?.rawLyrics.trim()}
            className={`px-5 py-2.5 rounded-md font-medium text-xs text-white transition-all shadow-sm flex items-center justify-center space-x-2 ${
              isProcessing || !activeSong?.rawLyrics.trim()
                ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-200"
                : "bg-orange-600 hover:bg-orange-700 text-white shadow-orange-600/10 active:scale-[0.99]"
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Generating lyrics</span>
              </>
            ) : (
              <span>Generate</span>
            )}
          </button>

          {songs.length > 1 && (
            <button
              onClick={onProcessAllSongs}
              disabled={isProcessing || songs.every((s) => !s.rawLyrics.trim())}
              className="px-4 py-2.5 rounded-md font-medium text-xs bg-slate-900 hover:bg-slate-800 text-white transition-all shadow-xs flex items-center space-x-1.5 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Generating all songs...</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5 text-orange-400" />
                  <span>Generate All Songs ({songs.length})</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
