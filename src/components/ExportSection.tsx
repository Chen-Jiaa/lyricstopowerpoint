import React, { useState } from "react";
import { Download, Copy, Check, Presentation, ShieldCheck, Archive, Loader2 } from "lucide-react";
import { LyricLine, PresentationConfig, SongItem } from "../types";
import { generatePowerPoint, downloadBatchAsZip } from "../utils/pptGenerator";

interface ExportSectionProps {
  lines: LyricLine[];
  config: PresentationConfig;
  songTitle: string;
  songs?: SongItem[];
}

export const ExportSection: React.FC<ExportSectionProps> = ({
  lines,
  config,
  songTitle,
  songs = [],
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [copied, setCopied] = useState(false);

  const validLineCount = lines.filter((l) => l.chinese.trim() || l.pinyin.trim()).length;
  // 1 blank slide at start + lyric slides + 1 blank slide at end
  const totalSlides = validLineCount + 2;

  const readySongs = songs.filter((s) => s.lines && s.lines.length > 0);

  const handleDownloadPPTX = async () => {
    if (validLineCount === 0) return;
    setIsExporting(true);
    try {
      await generatePowerPoint(lines, {
        ...config,
        title: songTitle || config.title,
      });
    } catch (err) {
      console.error("Failed to generate PPTX:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadZip = async () => {
    if (readySongs.length === 0) return;
    setIsExportingZip(true);
    try {
      await downloadBatchAsZip(readySongs, config);
    } catch (err) {
      console.error("Failed to generate batch zip:", err);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopyText = () => {
    const textFormatted = lines
      .map((l) => (l.pinyin ? `${l.chinese}\n${l.pinyin}` : l.chinese))
      .join("\n\n");
    navigator.clipboard.writeText(textFormatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (lines.length === 0 && readySongs.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-slate-900 relative overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Info & Stats */}
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-orange-50 text-orange-600 rounded-lg">
              <Presentation className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-lg text-slate-900">4. Export PowerPoint Presentation</h2>
          </div>
          <p className="text-xs text-slate-600">
            Generates{" "}
            <span className="font-semibold text-orange-600">{totalSlides} PowerPoint slides</span>{" "}
            for active song (1 blank start slide + {validLineCount} lyric slides + 1 blank end
            slide)
          </p>
          <div className="flex items-center space-x-3 text-[0.65rem] text-slate-500 pt-1">
            <span className="flex items-center">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              100% Native `.pptx` Format
            </span>
            <span>•</span>
            <span>1 Line = 1 Slide</span>
            <span>•</span>
            <span>{config.aspectRatio} Widescreen</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopyText}
            className="px-3.5 py-2.5 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-medium text-slate-700 transition flex items-center space-x-1.5"
            title="Copy formatted lyric text to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Copied Text!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Copy Lyrics</span>
              </>
            )}
          </button>

          {/* Batch Download ZIP Button if multiple songs ready */}
          {readySongs.length > 1 && (
            <button
              onClick={handleDownloadZip}
              disabled={isExportingZip}
              className="px-4 py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 font-medium text-xs text-white shadow-xs transition-all flex items-center space-x-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
              title={`Download all ${readySongs.length} songs as a ZIP file`}
            >
              {isExportingZip ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Zipping Presentations...</span>
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4 text-orange-400" />
                  <span>Download All Songs (.ZIP)</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={handleDownloadPPTX}
            disabled={isExporting || validLineCount === 0}
            className="px-5 py-2.5 rounded-md bg-orange-600 hover:bg-orange-700 font-medium text-xs text-white shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center space-x-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-white" />
            <span>Export .PPTX</span>
          </button>
        </div>
      </div>
    </div>
  );
};
