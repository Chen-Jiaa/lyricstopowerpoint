import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Tv, Layers, Eye } from "lucide-react";
import { LyricLine, PresentationConfig } from "../types";

interface SlidePreviewerProps {
  lines: LyricLine[];
  config: PresentationConfig;
  currentIndex: number;
  onSelectIndex: (idx: number) => void;
}

export const SlidePreviewer: React.FC<SlidePreviewerProps> = ({
  lines,
  config,
  currentIndex,
  onSelectIndex,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBoxOutlines, setShowBoxOutlines] = useState(false);

  if (lines.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 shadow-sm">
        <Tv className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-slate-800">No Slide Preview Yet</h3>
        <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
          Input your lyrics above and click "Generate PowerPoint Slides" to see a live preview of
          every slide.
        </p>
      </div>
    );
  }

  const safeIndex = Math.max(0, Math.min(currentIndex, lines.length - 1));
  const activeLine = lines[safeIndex];

  // Calculate scaling for display in browser
  const is169 = config.aspectRatio === "16:9";
  const aspectRatioClass = is169 ? "aspect-[16/9]" : "aspect-[4/3]";

  const hasPinyin = !!activeLine?.pinyin?.trim();

  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-slate-900 space-y-4 ${
        isFullscreen
          ? "fixed inset-0 z-50 rounded-none bg-slate-900 flex flex-col justify-between p-6 text-white"
          : ""
      }`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-orange-50 rounded-lg text-orange-600">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-base text-slate-900">2. Live Slide Preview</h2>
            <p className="text-xs text-slate-500">
              Slide {safeIndex + 1} of {lines.length} •{" "}
              {hasPinyin ? "2 Text Boxes (Lyric + Pinyin)" : "Single Text Box (Centered)"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowBoxOutlines(!showBoxOutlines)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${
              showBoxOutlines
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
            }`}
            title="Toggle Text Box Position Guides"
          >
            <Layers className="w-3.5 h-3.5 inline mr-1" />
            <span className="hidden sm:inline">Show Text Box Guides</span>
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md text-slate-700 transition"
            title={isFullscreen ? "Exit Presentation Mode" : "Full Screen Presentation Preview"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Slide Display Container */}
      <div className="flex-1 flex items-center justify-center py-2">
        <div
          className={`w-full max-w-4xl ${aspectRatioClass} rounded-xl shadow-md relative overflow-hidden transition-all border border-slate-300 flex flex-col justify-center select-none`}
          style={{ backgroundColor: config.backgroundColor }}
        >
          {/* Text Box 1: Chinese / English Lyric Line */}
          <div
            className={`absolute left-6 right-6 px-4 py-2 transition-all flex items-center justify-center ${
              showBoxOutlines
                ? "border-2 border-dashed border-orange-500 bg-orange-500/10 rounded-lg"
                : ""
            }`}
            style={{
              top: hasPinyin ? `${config.chineseYPos}%` : "45%",
              transform: "translateY(-50%)",
            }}
          >
            {showBoxOutlines && (
              <span className="absolute -top-3 left-2 px-1.5 py-0.5 bg-orange-600 text-white font-mono text-[0.53rem] rounded uppercase font-semibold">
                Text Box 1: Lyric Line
              </span>
            )}
            <p
              style={{
                fontFamily: config.chineseFont,
                color: config.chineseFontColor,
                fontSize: `${Math.max(16, config.chineseFontSize * 0.75)}px`,
                fontWeight: config.chineseBold ? "bold" : "normal",
                textAlign: config.textAlign,
              }}
              className="w-full leading-relaxed drop-shadow-md tracking-wide"
            >
              {activeLine.chinese || <span className="opacity-40 italic">[Blank Lyric Line]</span>}
            </p>
          </div>

          {/* Text Box 2: Pinyin Sub-caption (Only if Pinyin exists or guides shown) */}
          {(hasPinyin || showBoxOutlines) && (
            <div
              className={`absolute left-6 right-6 px-4 py-2 transition-all flex items-center justify-center ${
                showBoxOutlines
                  ? "border-2 border-dashed border-amber-500 bg-amber-500/10 rounded-lg"
                  : ""
              }`}
              style={{
                top: `${config.pinyinYPos}%`,
                transform: "translateY(-50%)",
              }}
            >
              {showBoxOutlines && (
                <span className="absolute -top-3 left-2 px-1.5 py-0.5 bg-amber-600 text-white font-mono text-[0.53rem] rounded uppercase font-semibold">
                  Text Box 2: Pinyin
                </span>
              )}
              <p
                style={{
                  fontFamily: config.pinyinFont,
                  color: config.pinyinFontColor,
                  fontSize: `${Math.max(12, config.pinyinFontSize * 0.75)}px`,
                  fontStyle: config.pinyinItalic ? "italic" : "normal",
                  textAlign: config.textAlign,
                }}
                className="w-full leading-relaxed drop-shadow-sm tracking-wide"
              >
                {activeLine.pinyin ||
                  (showBoxOutlines ? <span className="opacity-40 italic">[No Pinyin]</span> : "")}
              </p>
            </div>
          )}

          {/* Slide watermark / badge */}
          <div className="absolute bottom-3 right-4 text-[0.59rem] opacity-40 font-mono tracking-wider text-slate-400 pointer-events-none">
            Slide {safeIndex + 1} / {lines.length}
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => onSelectIndex(Math.max(0, safeIndex - 1))}
          disabled={safeIndex === 0}
          className="px-3.5 py-2 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center space-x-1 transition border border-slate-200"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Slide</span>
        </button>

        {/* Thumbnail Selector */}
        <div className="flex items-center space-x-1.5 overflow-x-auto max-w-md px-2 py-1 scrollbar-thin">
          {lines.map((line, idx) => (
            <button
              key={line.id || idx}
              onClick={() => onSelectIndex(idx)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition shrink-0 border ${
                idx === safeIndex
                  ? "bg-orange-600 text-white border-orange-600 font-bold shadow-xs"
                  : "bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-200"
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          onClick={() => onSelectIndex(Math.min(lines.length - 1, safeIndex + 1))}
          disabled={safeIndex === lines.length - 1}
          className="px-3.5 py-2 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center space-x-1 transition border border-slate-200"
        >
          <span>Next Slide</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
