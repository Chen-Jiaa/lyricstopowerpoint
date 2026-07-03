import React from "react";
import { ListChecks, Plus, Trash2, ArrowUp, ArrowDown, Sparkles } from "lucide-react";
import { LyricLine } from "../types";

interface SlideEditorTableProps {
  lines: LyricLine[];
  onUpdateLine: (id: string, field: "chinese" | "pinyin", value: string) => void;
  onAddLine: (afterIndex?: number) => void;
  onDeleteLine: (id: string) => void;
  onMoveLine: (index: number, direction: "up" | "down") => void;
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
}

export const SlideEditorTable: React.FC<SlideEditorTableProps> = ({
  lines,
  onUpdateLine,
  onAddLine,
  onDeleteLine,
  onMoveLine,
  activeSlideIndex,
  onSelectSlide,
}) => {
  if (lines.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm text-slate-900 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-orange-50 rounded-lg text-orange-600">
            <ListChecks className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-base text-slate-900">
              3. Slide Line Editor ({lines.length} Slides)
            </h2>
            <p className="text-xs text-slate-500">
              Edit lyric text or Pinyin for any slide before exporting
            </p>
          </div>
        </div>

        <button
          onClick={() => onAddLine()}
          className="px-3.5 py-2 rounded-md bg-orange-600 hover:bg-orange-700 text-xs font-medium text-white transition flex items-center space-x-1 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Slide Line</span>
        </button>
      </div>

      {/* Slide Lines List */}
      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
        {lines.map((line, idx) => {
          const isActive = idx === activeSlideIndex;
          return (
            <div
              key={line.id || idx}
              onClick={() => onSelectSlide(idx)}
              className={`p-3.5 rounded-lg border transition-all ${
                isActive
                  ? "bg-slate-50 border-orange-600 ring-1 ring-orange-500/10 shadow-xs"
                  : "bg-white border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[0.59rem] font-mono font-bold ${
                      isActive
                        ? "bg-orange-600 text-white"
                        : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}
                  >
                    Slide #{idx + 1}
                  </span>
                  {isActive && (
                    <span className="text-[0.59rem] font-medium text-orange-600 flex items-center">
                      <Sparkles className="w-3 h-3 mr-1 text-orange-500" /> Previewing
                    </span>
                  )}
                </div>

                {/* Line Actions */}
                <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => onMoveLine(idx, "up")}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                    title="Move slide up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onMoveLine(idx, "down")}
                    disabled={idx === lines.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                    title="Move slide down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onAddLine(idx)}
                    className="p-1 text-slate-400 hover:text-orange-600 rounded hover:bg-slate-100"
                    title="Insert slide after this"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteLine(line.id)}
                    className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-slate-100"
                    title="Delete slide line"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Text Inputs for Lyric Line & Pinyin */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* Lyric Line Box */}
                <div>
                  <label className="text-[0.59rem] uppercase font-mono text-orange-700 block mb-1">
                    Text Box 1: Lyric Line
                  </label>
                  <input
                    type="text"
                    value={line.chinese}
                    onChange={(e) => onUpdateLine(line.id, "chinese", e.target.value)}
                    placeholder="Enter lyric line..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:bg-white rounded-md px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                {/* Pinyin Box */}
                <div>
                  <label className="text-[0.59rem] uppercase font-mono text-amber-700 block mb-1">
                    Text Box 2: Pinyin (Optional)
                  </label>
                  <input
                    type="text"
                    value={line.pinyin}
                    onChange={(e) => onUpdateLine(line.id, "pinyin", e.target.value)}
                    placeholder="Pinyin (leave empty if English)..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-amber-500 focus:bg-white rounded-md px-3 py-1.5 text-xs text-slate-900 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
